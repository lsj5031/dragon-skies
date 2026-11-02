import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {withRawRayBounds} from './raw-ray-bounds83.mjs';
const require=createRequire(import.meta.url),args=process.argv.slice(2);
const option=name=>args.includes(name)?args[args.indexOf(name)+1]:undefined;
const input=JSON.parse(readFileSync(option('--input')??new URL('./fixtures/subject-camera-row64.json',import.meta.url),'utf8'));
const follow=option('--followup')?JSON.parse(readFileSync(option('--followup'),'utf8')):input.followup;
const mutant=args.includes('--legacy-goal-mutant'),expectUnframed=args.includes('--expect-unframed'),rays=[];
let source=readFileSync(new URL('../src/world/subject-camera.js',import.meta.url),'utf8');
if(mutant)source=source.replace('    Object.assign(state, { complete:',"    // The goal is only a means to a feasible view. Adopt a feasible shortened\n    // pose instead of retaining a rejected direct route as pending forever.\n    if (fraction < 1 && framed() && visibility.clear) {\n      goal = view.position.clone().sub(target); destination.copy(view.position);\n    }\n"+'    Object.assign(state, { complete:');
if(mutant)source=source.replace("      view.position.add(new THREE.Vector3(0, 0, retreatToFit()).applyQuaternion(view.quaternion));\n      view.position.sub(start).clampLength(0, maxStep).add(start);\n      view.updateMatrixWorld(true);",'').replace('    candidates.sort((a, b) => Number(b.framed) - Number(a.framed));','');
source=source.replace("'three'",JSON.stringify(pathToFileURL(require.resolve('three').replace(/three\.cjs$/,'three.module.js')).href))
 .replace("'./scene-ray-index.js'",JSON.stringify(new URL('../src/world/scene-ray-index.js',import.meta.url).href));
source=source.replace('return !index.blocked(ray);','return !globalThis.__row88Ray(ray, index.blocked(ray));');
source=source.replace('return { update, reset, state, dispose()',`return { restore(s) {
 previous=s.previous?{position:new THREE.Vector3().fromArray(s.previous.position),quaternion:new THREE.Quaternion().fromArray(s.previous.quaternion)}:null;
 goal=s.goal?new THREE.Vector3().fromArray(s.goal):null;generation=s.generation;searchOffset=s.searchOffset;
 Object.assign(state,s.state);
 }, update, reset, state, dispose()`);
const cover=input.queryBounds?new T.Box3(new T.Vector3().fromArray(input.queryBounds.min),new T.Vector3().fromArray(input.queryBounds.max)):null;
globalThis.__row88Ray=(ray,blocked)=>{
 const end=ray.ray.at(ray.far,new T.Vector3());
 if(cover){assert(cover.containsPoint(ray.ray.origin),'query origin left faithful fixture coverage');assert(cover.containsPoint(end),'query endpoint left faithful fixture coverage');}
 rays.push({origin:ray.ray.origin.toArray(),direction:ray.ray.direction.toArray(),near:ray.near,far:ray.far,blocked});
 return blocked;
};
const {createSubjectCamera}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const geometries=input.scene.geometries.map(s=>{
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float64Array(s.position),3));
 if(s.index)g.setIndex(s.index);for(const group of s.groups)g.addGroup(group.start,group.count,group.materialIndex);
 g.setDrawRange(s.drawRange.start,s.drawRange.count??Infinity);return g;
});
const world=new T.Group(),materials=[];
for(const s of input.scene.objects){
 const material=Array.isArray(s.sides)?s.sides.map(side=>side===null?undefined:new T.MeshBasicMaterial({side})):new T.MeshBasicMaterial({side:s.sides});
 materials.push(...(Array.isArray(material)?material.filter(Boolean):[material]));
 const mesh=s.instances?new T.InstancedMesh(geometries[s.geometry],material,s.instances.length/16):new T.Mesh(geometries[s.geometry],material);
 if(s.instances){mesh.instanceMatrix.array.set(s.instances);mesh.count=s.count;}
 mesh.name=s.name;mesh.layers.mask=s.layers;mesh.matrixAutoUpdate=false;mesh.matrix.fromArray(s.matrix);world.add(mesh);
}
world.updateMatrixWorld(true);
const group=new T.Group(),points=[];
for(const s of input.samples){
 const a=new Float64Array(s.count*3);
 s.points.forEach((p,i)=>{a.set(p,i*s.stride*3);points.push(new T.Vector3().fromArray(p));});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial());mesh.name=s.name;group.add(mesh);
}
assert.equal(points.length,408);
const c=input.camera,camera=new T.PerspectiveCamera(c.fov,c.aspect,c.near,c.far);
camera.position.fromArray(c.position);camera.quaternion.fromArray(c.quaternion);camera.up.fromArray(c.up);
const bounds=new T.Box3(new T.Vector3().fromArray(input.bounds.min),new T.Vector3().fromArray(input.bounds.max));
const owner=createSubjectCamera({camera,sources:[world]});owner.restore(input.controller);
try{
 owner.update({group,bounds,target:new T.Vector3().fromArray(input.target),dt:input.dt,roll:input.roll});
 for(const [i,sample] of follow.samples.entries()){
  const a=group.children[i].geometry.attributes.position;
  sample.points.forEach((p,k)=>{a.setXYZ(k*sample.stride,...p);});a.needsUpdate=true;
 }
 points.length=0;for(const sample of follow.samples)for(const p of sample.points)points.push(new T.Vector3().fromArray(p));
 bounds.min.fromArray(follow.bounds.min);bounds.max.fromArray(follow.bounds.max);
 camera.position.fromArray(follow.camera.position);camera.quaternion.fromArray(follow.camera.quaternion);
 const state=owner.update({group,bounds,target:new T.Vector3().fromArray(follow.target),dt:follow.dt,roll:follow.roll});
 const projected=[];
 for(const x of[bounds.min.x,bounds.max.x])for(const y of[bounds.min.y,bounds.max.y])for(const z of[bounds.min.z,bounds.max.z])
  projected.push(new T.Vector3(x,y,z).project(camera).toArray());
 const framed=projected.every(p=>Math.abs(p[0])<=.9&&Math.abs(p[1])<=.9&&p[2]>-1&&p[2]<1);
 const ray=new T.Raycaster();let blocked=0;
 withRawRayBounds([world],()=>{for(const point of points){
  ray.set(camera.position,point.clone().sub(camera.position).normalize());ray.far=camera.position.distanceTo(point)-.02;
  if(globalThis.__row88Ray(ray,ray.intersectObjects([world],true).length>0))blocked++;
 }});
 const report={time:input.time,restoredPrevious:input.controller.previous,position:camera.position.toArray(),
  quaternion:camera.quaternion.toArray(),projected,minY:Math.min(...projected.map(p=>p[1])),framed,raw:{checked:408,blocked},state:{...state}};
 if(option('--report'))writeFileSync(option('--report'),JSON.stringify(report,null,2));
 if(option('--record-rays'))writeFileSync(option('--record-rays'),JSON.stringify(rays));
 assert.equal(blocked,0);
 if(expectUnframed){
  assert(mutant);assert(!framed);assert(Math.abs(report.minY-(-.917458824462168))<1e-12);

 }else{
  assert(framed,'a feasible bounded pose must frame the actual full bounds');
  assert(state.complete);
 }
 assert(state.travel<=60*input.dt+1e-6);assert(state.rotation<=Math.PI*input.dt+1e-6);assert(state.queries<=2048);
 console.log(JSON.stringify({mode:mutant?'legacy-goal-mutant':'bounded-pose',minY:report.minY,framed,blocked,travel:state.travel,rotation:state.rotation,queries:state.queries}));
}catch(error){
 console.error(String(error.stack??error).replace(/data:text\/javascript;base64,[A-Za-z0-9+/=]+/g,'<subject-camera>'));
 process.exitCode=1;
}finally{
 owner.dispose();assert.equal(owner.state.index.geometries,0);assert.equal(owner.state.index.instances,0);
 delete globalThis.__row88Ray;
 for(const g of geometries)g.dispose();for(const m of materials)m.dispose();
 for(const mesh of group.children){mesh.geometry.dispose();mesh.material.dispose();}
}
