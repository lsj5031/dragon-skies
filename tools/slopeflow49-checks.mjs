import assert from 'node:assert/strict';
import * as T from 'three';
import {createSlopeFixture} from './slopeflow49-fixture.mjs';
import {createCollision} from '../src/world/collision.js';
import {witness} from './contactaccept48-witness.mjs';
const f=createSlopeFixture(),s=f.surface,p=f.mesh.geometry.attributes.position;
assert.deepEqual(Array.from(f.mesh.geometry.index.array),[0,1,2,0,2,3]);
const residuals=Array.from({length:p.count},(_,i)=>
  new T.Vector3().fromBufferAttribute(p,i).sub(s.center).dot(s.normal));
assert(residuals.every(v=>Math.abs(v)<1e-9),'oracle plane must derive from actual rendered Float32 corners');
const c=createCollision({sources:[f.mesh]});
const h=[450,500,550].map(z=>c.contactHeight(-650,z,150));
assert(h.every(Number.isFinite)&&h[2]-h[0]>11.99&&h[2]-h[0]<12.01);
assert.equal(c.contactHeight(-650,621,150),-Infinity,'finite boundary must not extend as flat infinite floor');
// A triangle whose vertices all miss the footprint still crosses its interior.
const g=new T.BufferGeometry().setFromPoints([
  new T.Vector3(-950,90,350),new T.Vector3(-350,110,350),new T.Vector3(-650,100,800)]);
const probe=new T.Mesh(g);probe.name='finite-interior-negative';
const negative=witness(probe,[s]);
assert(!negative.clear&&negative.crossings>0);
// A lifted source triangle proves safe is not synonymous with contact.
probe.position.y=100;
assert(witness(probe,[s]).clear);
console.log(JSON.stringify({status:'PASS',checks:6,residuals,measuredHeights:h,negative},null,2));
