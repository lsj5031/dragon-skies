import assert from 'node:assert/strict';
import * as T from 'three';
import {createCollision} from '../src/world/collision.js';
import {sweptTriangleHit} from './departurecover58-oracle.mjs';
const floor=[[-2,0,-2],[2,0,-2],[0,0,2]];
const actor=[[-.1,1,-.1],[.1,1,-.1],[0,1,.1]];
const rotate=p=>[p[1],p[2],p[0]];
let a=actor,s=floor,v=[0,-2,0];
for(const name of ['floor','wall','ceiling-axis']){
  assert(sweptTriangleHit(a,v,s),name+' swept crossing');
  assert(!sweptTriangleHit(a,v.map(x=>-x),s),name+' separating');
  assert(!sweptTriangleHit(a.map(p=>p.map((x,i)=>x+(i===0?10:0))),v,s),name+' finite miss');
  a=a.map(rotate);s=s.map(rotate);v=rotate(v);
}
assert(!sweptTriangleHit(actor,[1,0,0],floor),'parallel above');
assert(sweptTriangleHit(actor,[0,-1,0],floor),'endpoint contact');
assert(!sweptTriangleHit([[4,0,4],[5,0,4],[4,0,5]],[0,0,0],floor),'coplanar disjoint');
assert(sweptTriangleHit([[-3,0,0],[3,0,0],[0,0,3]],[0,0,0],floor),'coplanar overlap');
assert(sweptTriangleHit([[-3,-1,0],[3,-1,0],[0,3,0]],[0,0,0],floor),'interior crossing without vertex inclusion');
const below=actor.map(p=>[p[0],-p[1],p[2]]);
assert(sweptTriangleHit(below,[0,2,0],floor),'ceiling from below');
assert(!sweptTriangleHit(below,[0,-2,0],floor),'ceiling separating');
console.log('PASS independent finite floor/wall/ceiling sweep, finite misses, parallel and coplanar cases');
function inspectRun(inspect) {
  const wall=new T.Mesh(new T.PlaneGeometry(10,10));wall.position.z=2;
  const c=createCollision({sources:[wall]}),group=new T.Group();
  const actor=new T.Mesh(new T.BoxGeometry(.2,.2,.2));actor.name='diagnostic-actor';group.add(actor);
  const f={position:new T.Vector3(),state:{},arrivalRevision:0,speed:10,verticalSpeed:0,pitch:0,targetAlt:0};
  c.beginStep(f);c.protectObject(group,f);c.usePosedBodyEnvelope(f);
  c.protectObject(group,f);c.useAcceptedPoseTransaction(f);c.useContactAwareAdvancement(f);
  const proposed=new T.Vector3(0,0,3);
  if(inspect){
    const before=f.position.toArray(),a=c.inspectRootSweep(f,proposed),b=c.inspectRootSweep(f,proposed);
    assert.deepEqual(a,b,'repeatable observation');assert.deepEqual(f.position.toArray(),before,'no root side effect');
    assert(a.blockers.length>0);assert(a.blockers.every(b=>b.mesh==='diagnostic-actor'&&b.hit?.triangle));
    assert.equal(c.inspectRootSweep({...f,position:f.position.clone()},proposed),null,'unowned history absent');
  }
  c.beginStep(f);f.position.copy(proposed);c.resolve(f,1/120);
  group.position.copy(f.position);const result=c.protectObject(group,f);
  return {root:f.position.toArray(),accepted:result.accepted,blocked:result.solidSweepBlocked};
}
assert.deepEqual(inspectRun(true),inspectRun(false),'inspection cannot alter collision response');
console.log('PASS repeated sweep inspection is observational, owned and response-equivalent');
