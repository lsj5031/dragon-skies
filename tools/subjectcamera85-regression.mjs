import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url),mutation=process.argv[2];
let source=readFileSync(new URL('../src/world/subject-camera.js',import.meta.url),'utf8');
if(mutation==='old-soft-cap')source=source.replace('const maxStep = Math.max(0, dt) * 60;',
 'const maxStep = Math.max(0, dt) * Math.min(60, start.distanceTo(target) * 1.5);');
source=source.replace("'three'",JSON.stringify(pathToFileURL(require.resolve('three').replace(/three\.cjs$/,'three.module.js')).href))
 .replace("'./scene-ray-index.js'",JSON.stringify(new URL('../src/world/scene-ray-index.js',import.meta.url).href));
const {createSubjectCamera}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const group=new T.Group();
for(const[name,count]of[['membrane-moving',124*23],['crest',284*20]]){
 const a=new Float32Array(count*3);
 for(let i=0;i<count;i++)a.set([i%2?1:-1,i%3?1:-1,i%5?1:-1],i*3);
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(a,3));
 const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial());mesh.name=name;group.add(mesh);
}
group.scale.x=3;
const camera=new T.PerspectiveCamera(35,16/9,.5,12000),target=new T.Vector3(),dt=1/120;
camera.position.set(0,0,8);camera.lookAt(target);
const owner=createSubjectCamera({camera,sources:[]}),failures=[];
let maxTravel=0,minY=Infinity;
try{
 for(let i=0;i<=36;i++){
  const t=i*dt;group.scale.x=3+20*t;group.position.z=5*t;target.copy(group.position);
  const bounds=new T.Box3().setFromObject(group,true),previous=camera.clone();
  const state=owner.update({group,bounds,target,dt});
  const projected=[];
  for(const x of[bounds.min.x,bounds.max.x])for(const y of[bounds.min.y,bounds.max.y])
   for(const z of[bounds.min.z,bounds.max.z])projected.push(new T.Vector3(x,y,z).project(camera));
  const framed=projected.every(p=>Math.abs(p.x)<=.9&&Math.abs(p.y)<=.9&&p.z>-1&&p.z<1);
  if(!framed)failures.push(i);
  maxTravel=Math.max(maxTravel,camera.position.distanceTo(previous.position));
  minY=Math.min(minY,...projected.map(p=>p.y));
  assert(camera.position.distanceTo(previous.position)<=60*dt+1e-6);
  assert(previous.quaternion.angleTo(camera.quaternion)<=Math.PI*dt+1e-6);
  assert.equal(state.samples,408);assert.equal(state.checked,408);assert(state.visible);
  assert(state.queries<=state.queryLimit);
 }
 console.log(JSON.stringify({mutation:mutation??null,measured:37,framingFailures:failures,maxTravel,minY}));
 assert.equal(failures.length,0,'feasible moving full bounds must remain framed, not just eventually recover');
 group.scale.x=1000;
 const impossibleBounds=new T.Box3().setFromObject(group,true),beforeImpossible=camera.clone();
 const impossible=owner.update({group,bounds:impossibleBounds,target,dt});
 assert(!impossible.complete&&!impossible.framed,'infeasible expansion remains an explicit framing failure');
 assert(camera.position.distanceTo(beforeImpossible.position)<=60*dt+1e-6);
 assert(beforeImpossible.quaternion.angleTo(camera.quaternion)<=Math.PI*dt+1e-6);
 const stopped=camera.clone();owner.update({group,bounds:impossibleBounds,target,dt:0});
 assert.deepEqual(camera.position.toArray(),stopped.position.toArray());
 assert.deepEqual(camera.quaternion.toArray(),stopped.quaternion.toArray());
 console.log(JSON.stringify({infeasibleExpansion:'honest failure',zeroDt:'no motion'}));
}finally{
 owner.dispose();assert.equal(owner.state.index.geometries,0);assert.equal(owner.state.index.instances,0);
 for(const mesh of group.children){mesh.geometry.dispose();mesh.material.dispose();}
}
