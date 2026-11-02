import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url),mutation=process.argv[2];
let source=readFileSync(new URL('../src/world/subject-camera.js',import.meta.url),'utf8');
if(mutation==='angular-veto')source=source.replace(
 'view.quaternion.copy(startQuaternion.clone().rotateTowards(view.quaternion, Math.PI * Math.max(0, dt)));',
 'if (startQuaternion.angleTo(view.quaternion) > Math.PI * Math.max(0, dt)) view.quaternion.copy(startQuaternion);');
if(mutation==='ignore-path')source=source.replace('const pathClear = position => unobstructed(start, position);','const pathClear = () => true;');
if(mutation==='constant-clear')source=source.replace('if (!unobstructed(view.position, point, .02))','if (false)');
source=source.replace("'three'",JSON.stringify(pathToFileURL(require.resolve('three').replace(/three\.cjs$/,'three.module.js')).href))
 .replace("'./scene-ray-index.js'",JSON.stringify(new URL('../src/world/scene-ray-index.js',import.meta.url).href));
const {createSubjectCamera}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const group=new T.Group(),target=new T.Vector3();
for(const[name,count]of[['membrane-test',124*23],['crest',284*20]]){
 const a=new Float32Array(count*3);
 for(let i=0;i<count;i++)a.set([i%2?2:-2,i%3?1:-1,i%5?1:-1],i*3);
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(a,3));
 const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial());mesh.name=name;group.add(mesh);
}
const bounds=new T.Box3().setFromObject(group,true),camera=new T.PerspectiveCamera(35,16/9,.5,12000);
camera.position.set(0,0,3);camera.lookAt(0,0,10);
const run=(sources,steps,check)=>{
 const owner=createSubjectCamera({camera,sources});let state;
 try{
  for(let i=0;i<steps;i++){
   const p=camera.position.clone(),q=camera.quaternion.clone(),dt=1/60;
   state=owner.update({group,bounds,target,dt});
   assert(camera.position.distanceTo(p)<=60*dt+1e-6,'no initial or subsequent teleport');
   assert(q.angleTo(camera.quaternion)<=Math.PI*dt+1e-6,'actual angular bound');
   assert.equal(state.samples,408);assert(state.queries<=state.queryLimit);check?.(state);
  }
  return {...state};
 }finally{owner.dispose();assert.equal(owner.state.index.geometries,0);assert.equal(owner.state.index.instances,0);}
};
const recovered=run([],600);
assert(recovered.complete,'invalid initial framing/large angle must converge');
assert.equal(recovered.checked,408);assert(recovered.framed);
camera.position.set(0,0,8);camera.lookAt(0,0,15);
const wall=new T.Mesh(new T.PlaneGeometry(2000,2000),new T.MeshBasicMaterial({side:T.DoubleSide}));
wall.position.z=4;
const blocked=run([wall],180,()=>assert(camera.position.z>4,'never cross actual scenery to reach a clear subject goal'));
assert(!blocked.complete,'obstructed subject must not be declared clear');
assert.equal(blocked.travel,0);
assert(blocked.clearPath,'the published zero-length lens segment is clear');
assert.equal(blocked.held,'scenery-contact','the rejected goal path, not the published segment, contacts scenery');
assert(blocked.recovering,'an occluded incoming view remains explicitly in recovery');
for(const o of[...group.children,wall]){o.geometry.dispose();o.material.dispose();}
console.log(JSON.stringify({status:'PASS',cases:['invalid-frame/angular recovery','initial and per-tick motion bounds','all408 endpoints','scenery separates clear goals','obstruction remains failure','disposal'],mutation:mutation??null}));
