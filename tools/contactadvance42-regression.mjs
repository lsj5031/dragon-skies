import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCollision } from '../src/world/collision.js';
import { writeFileSync } from 'node:fs';

const results = [];
for (const enabled of [false, true]) {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(100,100).rotateX(-Math.PI/2));
  const c = createCollision({sources:[floor]}), group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(.4,.4,.4));
  body.name='body';group.add(body);
  const f={position:new THREE.Vector3(0,2,0),state:{},speed:10,verticalSpeed:0,pitch:0,targetAlt:2};
  const d={group,flight:f};
  group.position.copy(f.position);c.beginStep(f);c.protectObject(group,f);
  c.usePosedBodyEnvelope(f);c.protectObject(group,f);c.useAcceptedPoseTransaction(f);
  if(enabled)c.useContactAwareAdvancement?.(f);
  c.beginStep(f);f.position.y=-2;c.resolve(f,1/120);
  group.position.copy(f.position);c.protectObject(group,f);
  const before=f.position.clone();
  c.beginStep(f);f.position.z+=.1;c.resolve(f,1/120);
  c.beginPose(d);group.position.copy(f.position);
  body.position.y+=.01; // an independently separating pose channel
  const envelope=c.protectObject(group,f);
  const bounds=new THREE.Box3().setFromObject(group);
  results.push({enabled,before:before.toArray(),after:f.position.toArray(),
    tangent:f.position.z-before.z,pose:body.position.y,minRenderedY:bounds.min.y,envelope});
}
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(results,null,2)+'\n');
assert.equal(results[1].tangent,.1,'near-contact tangent translation must advance');
assert.equal(results[1].pose,.01,'separating authored pose must advance');
assert.equal(results[0].tangent,0,'retain the unmodified rollback stall as a negative control');
assert.equal(results[0].pose,0);
assert(results.every(r=>r.minRenderedY>0));
// A departing floor must not mask an entering second physical plane.
const floor=new THREE.Mesh(new THREE.PlaneGeometry(100,100).rotateX(-Math.PI/2));
const wall=new THREE.Mesh(new THREE.BoxGeometry(.08,100,100));
const c=createCollision({sources:[floor,wall]}),group=new THREE.Group();
const body=new THREE.Mesh(new THREE.BoxGeometry(.4,.4,.4));body.name='body';group.add(body);
const f={position:new THREE.Vector3(-6,2,0),state:{},speed:10,verticalSpeed:0,pitch:0,targetAlt:2};
assert.throws(()=>c.useContactAwareAdvancement(f),/transactions/);
group.position.copy(f.position);c.beginStep(f);c.protectObject(group,f);
const stopBody=c.usePosedBodyEnvelope(f);c.protectObject(group,f);
c.useAcceptedPoseTransaction(f);c.useContactAwareAdvancement(f);
c.beginStep(f);f.position.y=-2;c.resolve(f,1/120);
group.position.copy(f.position);c.protectObject(group,f);
c.beginStep(f);f.position.x=6;f.position.y+=.01;c.resolve(f,1/120);
c.beginPose({group,flight:f});group.position.copy(f.position);
const envelope=c.protectObject(group,f),box=new THREE.Box3().setFromObject(group);
assert(box.max.x<-.04&&box.min.y>0,'independent physical wall and floor witnesses');
assert(envelope.accepted&&!envelope.recovering);
stopBody();assert.throws(()=>c.useContactAwareAdvancement(f),/transactions/);
const secondPlane={root:f.position.toArray(),min:box.min.toArray(),max:box.max.toArray(),envelope};
console.log(JSON.stringify({passed:true,results,secondPlane}));
