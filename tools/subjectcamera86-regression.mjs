import assert from 'node:assert/strict';
import * as T from 'three';
import {createSubjectCamera} from '../src/world/subject-camera.js';
const group=new T.Group(),target=new T.Vector3(),dt=1/120;
for(const[name,count]of[['membrane-transition',124*23],['crest',284*20]]){
 const a=new Float32Array(count*3);
 for(let i=0;i<count;i++)a.set([i%2?.05:-.05,i%3?.05:-.05,0],i*3);
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(a,3));
 const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial());mesh.name=name;group.add(mesh);
}
const wall=new T.Mesh(new T.PlaneGeometry(.16,2),new T.MeshBasicMaterial({side:T.DoubleSide}));
wall.position.set(.25,0,4);wall.updateMatrixWorld(true);
const camera=new T.PerspectiveCamera(35,16/9,.5,12000);
camera.position.set(0,0,8);camera.lookAt(target);
const owner=createSubjectCamera({camera,sources:[wall]}),bounds=new T.Box3().setFromObject(group,true);
const rawVisibility=()=>{
 const ray=new T.Raycaster();let checked=0,blocked=0;
 group.traverseVisible(o=>{
  if(!o.isMesh)return;const a=o.geometry.attributes.position;
  for(let i=0;i<a.count;i+=o.name.startsWith('membrane')?23:20){
   const point=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);
   ray.set(camera.position,point.clone().sub(camera.position).normalize());ray.far=point.distanceTo(camera.position)-.02;
   checked++;if(ray.intersectObject(wall,true).length)blocked++;
  }
 });return {checked,blocked};
};
try{
 const initial=owner.update({group,bounds,target,dt});assert(initial.complete);
 assert.deepEqual(rawVisibility(),{checked:408,blocked:0});
 const start=camera.clone();
 // Both the starting view and requested endpoint are clear and framed. Their
 // lens segment is clear, but a full bounded step enters the subject's shadow.
 camera.position.set(4,0,8);camera.lookAt(target);camera.updateMatrixWorld(true);
 assert.deepEqual(rawVisibility(),{checked:408,blocked:0});
 const state=owner.update({group,bounds,target,dt}),raw=rawVisibility();
 console.log(JSON.stringify({raw,state:{framed:state.framed,visible:state.visible,queries:state.queries},position:camera.position.toArray()}));
 assert.equal(raw.blocked,0,'do not abandon an existing feasible view for a shadowed intermediate step');
 assert(state.complete);assert.equal(state.checked,408);
 assert(camera.position.distanceTo(start.position)>0,'shorten a feasible step rather than freezing the whole transition');
 assert(camera.position.distanceTo(start.position)<=60*dt+1e-6);
 assert(start.quaternion.angleTo(camera.quaternion)<=Math.PI*dt+1e-6);
 assert(state.queries<=2048);
 assert(!state.pending,'adopt the feasible view instead of retaining a blocked route');
 const ray=new T.Raycaster(start.position,camera.position.clone().sub(start.position).normalize(),1e-5,start.position.distanceTo(camera.position));
 assert.equal(ray.intersectObject(wall,true).length,0,'actual raw lens segment contact');
 for(let i=0;i<5;i++){
  camera.position.set(4,0,8);
  const settled=owner.update({group,bounds,target,dt});
  assert(settled.complete);assert(!settled.pending);assert.equal(settled.held,null);
  assert.deepEqual(rawVisibility(),{checked:408,blocked:0});
 }
 wall.scale.set(100,100,1);wall.position.x=0;wall.updateMatrixWorld(true);
 const obstructed=owner.update({group,bounds,target,dt});
 assert(!obstructed.complete);assert(!obstructed.visible);assert(obstructed.recovering);
 assert.equal(rawVisibility().blocked,408,'do not reuse clear visibility across scene updates');
}finally{
 owner.dispose();assert.equal(owner.state.index.geometries,0);assert.equal(owner.state.index.instances,0);
 for(const mesh of[...group.children,wall]){mesh.geometry.dispose();mesh.material.dispose();}
}
