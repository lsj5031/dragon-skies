import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createGroundShadowTrial } from '../src/assettrial/groundshadow46.js';

function fixture() {
  const renderer = { domElement: new THREE.EventDispatcher(), shadowMap: { enabled: true } };
  const courtyard = new THREE.Group();
  courtyard.userData.state = { status: 'loaded' };
  const light = new THREE.DirectionalLight();
  light.castShadow = true;
  light.shadow.camera.near = 1; light.shadow.camera.far = 550;
  light.shadow.bias = -.00008; light.shadow.normalBias = .035;
  const lighting = { state: { status: 'active', light } };
  return { renderer, courtyard, lighting };
}
const a = fixture(), b = fixture();
const original = f => [f.lighting.state.light.shadow.bias,f.lighting.state.light.shadow.normalBias];
const before = original(a), other = original(b);
const api = createGroundShadowTrial(a), independent = createGroundShadowTrial(b);
assert.deepEqual(original(a),before); assert(!api.state.enabled);
api.setEnabled(true); api.setEnabled(true);
assert.equal(a.lighting.state.light.shadow.normalBias,.001);
assert.equal(a.lighting.state.light.shadow.bias*549,-.001);
assert.deepEqual(original(b),other);
const conflict = createGroundShadowTrial(a);
assert.throws(()=>conflict.setEnabled(true),/already owned/);
conflict.dispose();
assert(api.state.enabled);
api.setEnabled(false); api.setEnabled(false);
assert.deepEqual(original(a),before);
api.setEnabled(true); independent.setEnabled(true);
a.renderer.domElement.dispatchEvent({type:'webglcontextlost'});
assert.deepEqual(original(a),before); assert(api.state.disposed&&!api.state.enabled);
assert(independent.state.enabled); api.setEnabled(true); assert(!api.state.enabled);
api.dispose(); api.dispose();
b.courtyard.dispatchEvent({type:'removed'});
assert.deepEqual(original(b),other); assert(independent.state.disposed);
for(const mutate of [
  f=>{f.courtyard.userData.state.status='loading';},
  f=>{f.lighting.state.status='disposed';},
  f=>{f.renderer.shadowMap.enabled=false;},
  f=>{f.lighting=null;},
  f=>{f.courtyard=null;},
]) {
  const f=fixture();mutate(f);const trial=createGroundShadowTrial(f);
  trial.setEnabled(true);assert(!trial.state.enabled);assert(trial.state.unavailable);
  trial.dispose();trial.dispose();
}
console.log('PASS: default-off, idempotence, exact restore, independent instance, exclusive owner, context-loss fail-closed, removal, five unavailable fallbacks');
