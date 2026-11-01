import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import * as T from 'three';
import {createCollision} from '../src/world/collision.js';
const fixture=JSON.parse(readFileSync(new URL('./rootslide59-jaw.json',import.meta.url)));
const vector=a=>new T.Vector3(...a);
function setup(refined,create=createCollision,extra=[],sample=fixture) {
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(sample.position,3));
  geometry.setIndex(sample.index);
  const jaw=new T.Mesh(geometry);jaw.name=sample.name??'jaw';jaw.matrixAutoUpdate=false;
  jaw.matrix.fromArray(sample.matrix).premultiply(new T.Matrix4().makeTranslation(...sample.root.map(v=>-v)));
  const group=new T.Group();group.position.copy(vector(sample.root));group.add(jaw);
  const solid=new T.Mesh(new T.BufferGeometry());
  solid.geometry.setAttribute('position',new T.Float32BufferAttribute(sample.triangle.flat(),3));
  const c=create({sources:[solid,...extra],jawCoverRefinement:refined});
  const f={position:vector(sample.root),state:{},arrivalRevision:0,
    finiteSupportLanding:true,perched:false,speed:13,verticalSpeed:1,pitch:.1,targetAlt:128};
  c.beginStep(f);c.protectObject(group,f);c.usePosedBodyEnvelope(f);
  f.position.copy(vector(sample.root));group.position.copy(f.position);
  c.beginStep(f);c.protectObject(group,f);
  c.useAcceptedPoseTransaction(f);c.useContactAwareAdvancement(f);
  return {c,f,group,jaw};
}
const original=setup(false),refined=setup(true);
const proposed=vector(fixture.root).add(vector(fixture.move));
const before=original.c.inspectRootSweep(original.f,proposed);
const after=refined.c.inspectRootSweep(refined.f,proposed);
assert.equal(before.blockers.length,1,'exact original jaw obstruction');
assert(Math.abs(before.blockers[0].radius-fixture.radius)<1e-10);
console.log(JSON.stringify({stage:'original-exact-failure',before,after}));
assert.equal(after.blockers.length,0,'finer complete padded covers clear exact original jaw/lip step');
assert(after.covers>before.covers,'partition rather than shrink original cover');
const covers=refined.c.inspectTriangleCovers(refined.f);
const ranges=covers.toSorted((a,b)=>a.start-b.start);
let end=0,maxExcess=-Infinity;
for(const s of ranges) {
  assert.equal(s.start,end,'no omitted or duplicated original triangle indices');
  assert.equal((s.end-s.start)%3,0);
  end=s.end;
  for(let i=s.start;i<s.end;i++) {
    const v=fixture.index[i],p=vector(fixture.position.slice(v*3,v*3+3)).applyMatrix4(refined.jaw.matrixWorld);
    const excess=p.distanceTo(vector(s.center))+.03*refined.jaw.matrixWorld.getMaxScaleOnAxis()-s.radius;
    assert(excess<1e-9,'whole source triangle and original padding contained');
    maxExcess=Math.max(maxExcess,excess);
  }
}
assert.equal(end,fixture.index.length);
const plane=(axis,at)=>{
  const mesh=new T.Mesh(new T.PlaneGeometry(20,20));mesh.position.copy(vector(fixture.center));
  if(axis==='x')mesh.rotation.y=Math.PI/2;
  if(axis==='y')mesh.rotation.x=Math.PI/2;
  mesh.position[axis]=at;return mesh;
};
const negatives={};
for(const [name,extra,move] of [
  ['lowered',[plane('y',fixture.center[1]-1.2)],[0,-2,0]],
  ['wall',[plane('z',fixture.center[2]+1.2)],[0,0,2]],
  ['ceiling',[plane('y',fixture.center[1]+1.2)],[0,2,0]],
  ['corner',[plane('x',fixture.center[0]+1.2),plane('z',fixture.center[2]+1.2)],[2,0,2]],
]) {
  const s=setup(true,createCollision,extra);
  const check=s.c.inspectRootSweep(s.f,s.f.position.clone().add(vector(move)));
  assert(check.blockers.length>0,name+' remains blocked');
  negatives[name]=check.blockers.length;
}
for(const factor of [1,12]) {
  const s=setup(true,createCollision,[plane('z',fixture.center[2]+1.2)]),
    requested=vector(fixture.move).multiplyScalar(factor),old=s.f.position.clone();
  s.c.beginStep(s.f);s.f.position.add(requested);s.c.resolve(s.f,factor/120);
  assert(s.f.position.distanceTo(old)<=requested.length()+1e-9);
  const root=s.f.position.clone(),saved=s.jaw.geometry.attributes.position.array.slice();
  s.c.beginPose({flight:s.f,group:s.group});
  const p=s.jaw.geometry.attributes.position;
  const inverse=s.jaw.matrixWorld.clone().invert();
  const delta=new T.Vector3(0,0,3).applyMatrix4(inverse).sub(new T.Vector3().applyMatrix4(inverse));
  for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)+delta.x,p.getY(i)+delta.y,p.getZ(i)+delta.z);
  p.needsUpdate=true;s.group.position.copy(s.f.position);
  const result=s.c.protectObject(s.group,s.f);
  assert(result.poseRejected,'unsafe animated pose rollback');
  assert.deepEqual(p.array,saved,'all animated jaw coordinates restored');
  assert.deepEqual(s.f.position.toArray(),root.toArray(),'safely resolved root retained');
}
const base='2a1b72ef60cdba5b15056f108d0dceec31a9c01e';
const source=execFileSync('git',['-C',new URL('../',import.meta.url).pathname,'show',`${base}:src/world/collision.js`],{encoding:'utf8'})
  .replace("from 'three'",`from ${JSON.stringify(import.meta.resolve('three'))}`);
const old=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const control=setup(false,old.createCollision);
assert.deepEqual(control.c.inspectRootSweep(control.f,proposed),before,'original default exact differential');
const removed=setup(true,old.createCollision);
assert(removed.c.inspectRootSweep(removed.f,proposed).blockers.length,'trusted-base removal negative');
for(let i=0;i<30;i++) {
  for(const s of [original,control]) {
    s.c.beginStep(s.f);s.f.position.add(vector(fixture.move));s.c.resolve(s.f,1/120);
    s.group.position.copy(s.f.position);s.c.protectObject(s.group,s.f);
  }
  assert.deepEqual(original.f.position.toArray(),control.f.position.toArray(),'original default step differential');
}
console.log(JSON.stringify({passed:true,base,triangles:end/3,covers:ranges.length,maxExcess,negatives,
 defaultDifferentialSteps:30,removalNegativeKilled:true}));
for(const path of process.argv.slice(2)) {
  const clip=JSON.parse(readFileSync(path)),blocker=clip.sweep.blockers[0];
  const mesh=clip.meshes.find(m=>m.name===blocker.mesh),t=blocker.hit.triangle;
  const sample={...mesh,index:mesh.index.slice(blocker.start,blocker.end),root:clip.sweep.root,
    triangle:[0,3,6].map(i=>[t[i],t[i+1],t[i+2]])};
  const off=setup(false,createCollision,[],sample),on=setup(true,createCollision,[],sample);
  const proposed=vector(clip.sweep.proposed);
  const before=off.c.inspectRootSweep(off.f,proposed),after=on.c.inspectRootSweep(on.f,proposed);
  assert(before.blockers.length,'exact adjacent coarse obstruction');
  assert.equal(after.blockers.length,0,'exact adjacent refined complete cover clears');
  console.log(JSON.stringify({path,mesh:sample.name,before,after,passed:true}));
}
