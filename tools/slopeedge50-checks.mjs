import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {createBlockedPerchRecovery} from '../src/assettrial/blockedperch50.js';
import {createSlopeFixture as original} from './slopeflow49-fixture.mjs';
import {createSlopeFixture,translation} from './slopeedge50-fixture.mjs';
import {witness} from './contactaccept48-witness.mjs';

let checks=0;
const test=(name,fn)=>{fn();checks++;console.log('PASS',name);};
test('edge fixture is byte-identical original finite mesh',()=>{
  const a=original(),b=createSlopeFixture();
  assert.deepEqual(b.mesh.geometry.attributes.position.array,a.mesh.geometry.attributes.position.array);
  assert.deepEqual(b.mesh.geometry.index.array,a.mesh.geometry.index.array);
});
test('finite oracle refuses infinite-plane substitution',()=>{
  const f=createSlopeFixture(),m=new T.Mesh(new T.BufferGeometry().setFromPoints([
    new T.Vector3(-500,-100,450),new T.Vector3(-499,-100,450),new T.Vector3(-500,-100,451)]));
  const w=f.witness(m);assert.equal(w.covered,0);assert(w.clear);assert.equal(w.minimum,Infinity);
});
test('full triangle interior crossing remains red',()=>{
  const f=createSlopeFixture(),s=f.surface;
  const m=new T.Mesh(new T.BufferGeometry().setFromPoints([
    new T.Vector3(-900,90,500),new T.Vector3(-400,110,500),new T.Vector3(-650,90,900)]));
  const w=witness(m,[s]);assert(w.covered>0);assert(!w.clear);
});
test('z surfaces retain exact original source dimensions and translation',()=>{
  const prior=JSON.parse(readFileSync('/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/contactaccept48/physical-hierarchy/physical.json'));
  assert.deepEqual(prior.fixtures[1].start,[0,28,3]);
  globalThis.location=new URL('http://127.0.0.1:5300/?scenario=z');
  try {
    const f=createSlopeFixture();
    assert.equal(f.surfaces.length,2);
    for(let i=0;i<2;i++){
      const p=prior.fixtures[1].surfaces[i],s=f.surfaces[i];
      assert.equal(s.name,p.name);
      assert(s.center.distanceTo(new T.Vector3(...p.center).add(new T.Vector3(...translation)))<1e-6);
      assert(Math.abs(s.width-p.width)<2e-5);assert(Math.abs(s.depth-p.depth)<2e-5);
    }
  } finally {delete globalThis.location;}
});
const fake=()=>({flight:{perched:true,position:new T.Vector3(1,2,3),
  takeOff(){this.perched=false;this.calls=(this.calls??0)+1;}}});
test('default-off recovery is inert',()=>{
  const d=fake(),r=createBlockedPerchRecovery(d);
  for(let i=0;i<120;i++)r.observe({poseRejected:true},1/120);
  assert(d.flight.perched);assert.equal(r.state.recoveries.length,0);
});
test('only sustained rejection aborts, using existing takeOff',()=>{
  const d=fake(),r=createBlockedPerchRecovery(d);r.setEnabled(true);
  for(let i=0;i<59;i++)r.observe({poseRejected:true},1/120);
  assert(d.flight.perched);r.observe({poseRejected:true},1/120);
  assert(!d.flight.perched);assert.equal(d.flight.calls,1);
  assert.deepEqual(d.flight.position.toArray(),[1,2,3]);
  assert.equal(r.state.recoveries.length,1);
});
test('accepted pose resets rejection streak',()=>{
  const d=fake(),r=createBlockedPerchRecovery(d);r.setEnabled(true);
  for(let i=0;i<50;i++)r.observe({poseRejected:true},1/120);
  r.observe({poseRejected:false},1/120);
  for(let i=0;i<50;i++)r.observe({poseRejected:true},1/120);
  assert(d.flight.perched);
});
test('invalid deltas, airborne, disabled and disposed stay inert',()=>{
  const d=fake(),r=createBlockedPerchRecovery(d);r.setEnabled(true);
  for(const dt of [NaN,Infinity,-1,0])r.observe({poseRejected:true},dt);
  assert.equal(r.state.rejectedSeconds,0);
  d.flight.perched=false;r.observe({poseRejected:true},1);assert.equal(d.flight.calls,undefined);
  d.flight.perched=true;r.setEnabled(false);r.observe({poseRejected:true},1);
  r.setEnabled(true);r.dispose();r.setEnabled(true);r.observe({poseRejected:true},1);
  assert(d.flight.perched);assert.equal(r.state.enabled,false);
});
function paws(d,y) {
  d.group=new T.Group();d.flight.collision={contactHeight:()=>20};
  for(let i=0;i<4;i++){
    const m=new T.Mesh(new T.BufferGeometry().setFromPoints([new T.Vector3(i,y,0)]));
    m.name='toe'+i+'-0';d.group.add(m);
  }
}
test('stationary floating perch aborts after two seconds, not immediately',()=>{
  const d=fake();paws(d,22);const r=createBlockedPerchRecovery(d);r.setEnabled(true);
  for(let i=0;i<239;i++)r.observe({poseRejected:false},1/120);
  assert(d.flight.perched);r.observe({poseRejected:false},1/120);
  assert(!d.flight.perched);assert.equal(r.state.recoveries.length,1);
});
test('settled paws and continuing descent do not abort',()=>{
  const d=fake();paws(d,20.002);const r=createBlockedPerchRecovery(d);r.setEnabled(true);
  for(let i=0;i<360;i++)r.observe({poseRejected:false},1/120);
  assert(d.flight.perched);
  paws(d,22);
  for(let i=0;i<360;i++){d.flight.position.y-=.01;r.observe({poseRejected:false},1/120);}
  assert(d.flight.perched);assert.equal(r.state.recoveries.length,0);
});
console.log(`${checks}/${checks} focused checks PASS`);
