import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url),mutation=process.argv[2];
assert([undefined,'--constant-clear-mutant','--accounting-mutant','--fixed-order-mutant',
 '--goal-only-mutant','--starve-mutant'].includes(mutation),'unknown or obsolete mutation mode');
let source=readFileSync(new URL('../src/world/subject-camera.js',import.meta.url),'utf8');
if(mutation==='--constant-clear-mutant')source=source.replace('if (!unobstructed(view.position, point, .02))','if (false)');
if(mutation==='--accounting-mutant')source=source.replace('state.queries = index.stats.queries - queriesBefore','state.queries = 0');
source=source.replace('return !index.blocked(ray);','globalThis.__queries87++; return !index.blocked(ray);')
 .replace("'three'",JSON.stringify(pathToFileURL(require.resolve('three').replace(/three\.cjs$/,'three.module.js')).href))
 .replace("'./scene-ray-index.js'",JSON.stringify(new URL('../src/world/scene-ray-index.js',import.meta.url).href));
const {createSubjectCamera}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const group=new T.Group(),target=new T.Vector3(),dt=1/120;
for(const[name,count]of[['membrane-budget',124*23],['crest',284*20]]){
 const a=new Float32Array(count*3);for(let i=0;i<count;i++)a.set([-1,0,0],i*3);
 if(name==='crest')a.set([0,0,0],(count-20)*3);
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(a,3));
 const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial());mesh.name=name;group.add(mesh);
}
const walls=[[.26,2,.17,4,0],[.04,.5,3,6,0],[.12,.5,3.03,6,1.72]].map(([w,h,x,z,y])=>{
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({side:T.DoubleSide}));
 mesh.position.set(x,y,z);mesh.updateMatrixWorld(true);return mesh;
});
const camera=new T.PerspectiveCamera(35,16/9,.5,12000);camera.position.set(0,0,8);camera.lookAt(target);
const owner=createSubjectCamera({camera,sources:walls}),bounds=new T.Box3().setFromObject(group,true);
const rawVisibility=position=>{
 const ray=new T.Raycaster();let checked=0,blocked=0;
 group.updateMatrixWorld(true);
 group.traverseVisible(o=>{
  if(!o.isMesh)return;const a=o.geometry.attributes.position;
  for(let i=0;i<a.count;i+=o.name.startsWith('membrane')?23:20){
   const endpoint=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);
   ray.set(position,endpoint.clone().sub(position).normalize());ray.far=position.distanceTo(endpoint)-.02;
   checked++;if(ray.intersectObjects(walls,true).length)blocked++;
  }
 });return {checked,blocked};
};
try{
 globalThis.__queries87=0;assert(owner.update({group,bounds,target,dt}).complete);
 assert.deepEqual(rawVisibility(camera.position),{checked:408,blocked:0});
 const start=camera.clone();
 assert(rawVisibility(start.position.clone().add(new T.Vector3(.5,0,0))).blocked>0,
  'the full bounded step really has a late blocked endpoint');
 camera.position.set(4,0,8);camera.lookAt(target);
 globalThis.__queries87=0;
 const state=owner.update({group,bounds,target,dt}),queries=globalThis.__queries87;
 assert(state.complete);assert.equal(state.checked,408);assert.equal(state.queryLimit,2048);
 assert.equal(state.queries,queries,'reported work equals independently counted exact ray queries');
 assert(queries<=2048);
 assert.deepEqual(rawVisibility(camera.position),{checked:408,blocked:0});
 for(const x of[bounds.min.x,bounds.max.x])for(const y of[bounds.min.y,bounds.max.y])for(const z of[bounds.min.z,bounds.max.z]){
  const p=new T.Vector3(x,y,z).project(camera);
  assert(Math.abs(p.x)<=.9&&Math.abs(p.y)<=.9&&p.z>-1&&p.z<1,'full unchanged bounds');
 }
 const travel=start.position.distanceTo(camera.position);
 assert(travel<=60*dt+1e-6);assert(start.quaternion.angleTo(camera.quaternion)<=Math.PI*dt+1e-6);
 if(travel>1e-7){
  const ray=new T.Raycaster(start.position,camera.position.clone().sub(start.position).normalize(),1e-5,travel);
  assert.equal(ray.intersectObjects(walls,true).length,0);
 }
 assert(state.clearPath);
 assert.equal(state.pending,!!state.destination&&camera.position.distanceToSquared(new T.Vector3().fromArray(state.destination))>1e-8);
 // Distant proposals no longer own query work. This known feasible view
 // needs neither arbitrary goal attempts nor artificial budget exhaustion.
 assert(!state.deferred,'the fully checked bounded view did not exhaust its exact-query budget');
 console.log(JSON.stringify({status:'PASS',case:'late blocked bounded step',queries,raw:rawVisibility(camera.position),
  attempts:state.attempts,deferred:state.deferred,pending:state.pending}));
} catch(error){
 console.error(String(error.stack??error).replace(/data:text\/javascript;base64,[A-Za-z0-9+/=]+/g,'<subject-camera>'));
 process.exitCode=1;
} finally{
 owner.dispose();assert.equal(owner.state.index.geometries,0);assert.equal(owner.state.index.instances,0);
 delete globalThis.__queries87;
 for(const mesh of[...group.children,...walls]){mesh.geometry.dispose();mesh.material.dispose();}
}
// Independently require progress from a real occluded incoming pose, not
// just a valid hold. Fixed-order/starved/goal-only mutants must fail this case.
if(!process.exitCode)await import('./subjectcamera90-regression.mjs');
