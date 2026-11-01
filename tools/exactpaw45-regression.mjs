import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three';
import { Dragon } from '../src/dragon/dragon.js';
import { createCollision } from '../src/world/collision.js';
import { installStanceFeedbackWithExactSupport } from '../src/assettrial/exactpaw45-pose.js';
const root=new URL('../',import.meta.url).pathname;
const preserved=['src/dragon/dragon.js','src/dragon/anatomy.js','src/dragon/flight.js',
  'src/main.js','src/assettrial/stancefeedback44.js','src/assettrial/stancefeedback44-pose.js',
  'src/assettrial/stancefeedback44.html','tools/stancefeedback44-trial.mjs',
  'tools/stancefeedback44-geometry.mjs'];
for(const p of preserved)assert.deepEqual(readFileSync(root+p),
  execFileSync('git',['-C',root,'show','362343cbfa3ebc268e3809d64960a4a275fed939:'+p]),p);
const results=[];
for(const slope of [-.3,.3]) {
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(100,100).rotateX(-Math.PI/2).rotateZ(slope));
  const c=createCollision({sources:[floor]});
  const d=new Dragon({lod:'near',start:new THREE.Vector3(0,8,0),collision:c}),f=d.flight;
  d.repose(0);c.beginStep(f);c.protectObject(d.group,f);
  assert.throws(()=>c.useExactLimbSupport(f),/Contact-aware/);
  c.usePosedBodyEnvelope(f);c.protectObject(d.group,f);
  c.useAcceptedPoseTransaction(f);c.useContactAwareAdvancement(f);
  const stop=c.useExactLimbSupport(f);c.protectObject(d.group,f);
  assert.throws(()=>c.useExactLimbSupport(f),/already has an owner/);
  const before=f.position.clone();c.beginStep(f);f.position.set(4,-20,3);c.resolve(f,1/120);
  c.beginPose(d);d.repose(0);const e=c.protectObject(d.group,f);
  const normal=new THREE.Vector3(-Math.sin(slope),Math.cos(slope),0),v=new THREE.Vector3();
  let minimum=Infinity,triangles=0;
  d.group.updateMatrixWorld(true);
  d.group.traverseVisible(o=>{
    if(!o.isMesh)return;
    const p=o.geometry.attributes.position;
    triangles+=(o.geometry.index?.count??p.count)/3;
    for(let k=0;k<p.count;k++)minimum=Math.min(minimum,normal.dot(
      v.fromBufferAttribute(p,k).applyMatrix4(o.matrixWorld)));
  });
  assert(minimum>=0);assert.equal(triangles,79088);assert(e.accepted&&!e.recovering);
  assert(e.exactLimbSupport,'sloped registered plane was actually active');
  results.push({slope,before:before.toArray(),root:f.position.toArray(),minimum,triangles,envelope:e});
  stop();stop();
  const off=c.protectObject(d.group,f);assert(!off.exactLimbSupport);
}
const floor=new THREE.Mesh(new THREE.PlaneGeometry(100,100).rotateX(-Math.PI/2));
const c=createCollision({sources:[floor]});
const d=new Dragon({lod:'near',start:new THREE.Vector3(0,8,0),collision:c}),f=d.flight;
d.repose(0);c.beginStep(f);c.protectObject(d.group,f);c.usePosedBodyEnvelope(f);c.protectObject(d.group,f);
c.useAcceptedPoseTransaction(f);c.useContactAwareAdvancement(f);
const canvas=new EventTarget(),support=d._supportPose,apply=d._applyPose;
const digest=()=>{
  const rows=[];d.group.traverseVisible(o=>{if(o.isMesh)rows.push([o.name,
    Array.from(o.geometry.attributes.position.array),o.position.toArray(),o.quaternion.toArray()]);});
  return JSON.stringify(rows);
};
const api=installStanceFeedbackWithExactSupport(d,canvas);
assert.equal(d._supportPose,support);assert.equal(d._applyPose,apply);
d.repose(0);const original=digest();
api.setEnabled(true);d.repose(0);assert.equal(digest(),original,'exact airborne/takeoff pose');
c.protectObject(d.group,f);
canvas.dispatchEvent(new Event('webglcontextlost'));
assert(!api.state.enabled&&!api.state.exact);assert.equal(d._supportPose,support);
canvas.dispatchEvent(new Event('webglcontextrestored'));assert(api.state.enabled&&api.state.exact);
canvas.dispatchEvent(new Event('webglcontextlost'));
const registered=c.useExactLimbSupport;c.useExactLimbSupport=()=>{throw Error('must not call replaced registry');};
canvas.dispatchEvent(new Event('webglcontextrestored'));
assert(!api.state.enabled&&!api.state.exact);
assert.equal(api.state.unavailable,'collision registration changed');
assert.equal(d._supportPose,support);assert.equal(d._applyPose,apply);
c.useExactLimbSupport=registered;api.setEnabled(true);
f.arrive(new THREE.Vector3(3,20,8),.7);c.beginStep(f);d.repose(0);
assert(!c.protectObject(d.group,f).exactLimbSupport,'arrival invalidates old support plane');
const arrived=digest();api.setEnabled(false);d.repose(0);assert.equal(digest(),arrived);
api.dispose();api.dispose();api.setEnabled(true);
assert(api.state.disposed&&!api.state.enabled);assert.equal(d._supportPose,support);assert.equal(d._applyPose,apply);
const report={status:'PASS',preserved,slopedFloor:results,lifecycle:[
  'default-off method identity','airborne exact mesh','context loss and restoration',
  'changed collision registry fails closed','arrival invalidation','disable retains original methods','idempotent disposal']};
writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
