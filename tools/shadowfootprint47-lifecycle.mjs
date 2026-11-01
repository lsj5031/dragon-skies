import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createShadowFootprintTrial } from '../src/assettrial/shadowfootprint47.js';

function fixture() {
  const scene = new THREE.Scene(), courtyard = new THREE.Group();
  courtyard.userData.state = { status: 'loaded' };
  const floor = new THREE.Mesh(new THREE.BoxGeometry(20, .1, 30));
  floor.receiveShadow = true;
  const blocker = new THREE.Mesh(new THREE.BoxGeometry(3, 10, 3));
  blocker.position.set(7, 5, 0); blocker.castShadow = true;
  courtyard.add(floor, blocker); scene.add(courtyard);
  const light = new THREE.DirectionalLight();
  light.position.set(0, 100, 40); light.target.position.set(0, 0, 0);
  light.castShadow = true; light.shadow.mapSize.set(2048, 2048);
  Object.assign(light.shadow.camera, { left: -115, right: 115, top: 115,
    bottom: -115, near: 1, far: 550 });
  scene.add(light, light.target);
  const renderer = { render() {}, domElement: new THREE.EventDispatcher(),
    shadowMap: { enabled: true } };
  return { scene, courtyard, renderer, lighting: { state: { status: 'active', light } }, blocker };
}
const values = f => {
  const s = f.lighting.state.light.shadow, c = s.camera;
  return [c.left,c.right,c.top,c.bottom,c.near,c.far,s.bias,s.normalBias,...s.mapSize];
};
const a=fixture(), b=fixture(), before=values(a), render=a.renderer.render;
const api=createShadowFootprintTrial(a), other=createShadowFootprintTrial(b);
assert.deepEqual(values(a),before); assert.equal(a.renderer.render,render);
api.setEnabled(true); api.setEnabled(true);
assert(api.state.enabled && api.state.coverage.inside);
assert.equal(api.state.coverage.casters,1); assert.equal(api.state.coverage.receivers,1);
const fit=values(a);
assert(fit[1]-fit[0]<230); assert.deepEqual(fit.slice(4),before.slice(4));
const conflict=createShadowFootprintTrial(a);
assert.throws(()=>conflict.setEnabled(true),/already owned/); conflict.dispose();
assert(api.state.enabled);
api.setEnabled(false); api.setEnabled(false);
assert.deepEqual(values(a),before); assert.equal(a.renderer.render,render);
api.setEnabled(true); assert.deepEqual(values(a),fit);
a.blocker.position.x+=.1; api.update(); assert.deepEqual(values(a),fit);
other.setEnabled(true);
a.renderer.domElement.dispatchEvent({type:'webglcontextlost'});
assert.deepEqual(values(a),before); assert(api.state.disposed&&!api.state.enabled);
assert(other.state.enabled); api.setEnabled(true); assert(!api.state.enabled);
api.dispose(); api.dispose();
b.courtyard.dispatchEvent({type:'removed'});
assert(other.state.disposed); assert.deepEqual(values(b),before);
const escape=fixture(), bounded=createShadowFootprintTrial(escape);
bounded.setEnabled(true);
escape.blocker.position.x=500;
assert.equal(bounded.update(),false); assert(!bounded.state.enabled);
assert.deepEqual(values(escape),before); bounded.dispose();
for(const mutate of [
  f=>{f.courtyard.userData.state.status='loading';},
  f=>{f.lighting.state.status='disposed';},
  f=>{f.renderer.shadowMap.enabled=false;},
  f=>{f.lighting=null;}, f=>{f.courtyard=null;},
]) {
  const f=fixture(); mutate(f); const t=createShadowFootprintTrial(f);
  t.setEnabled(true); assert(!t.state.enabled); assert(t.state.unavailable); t.dispose();
}
console.log('PASS: geometry fit including blocker, stable grid, unchanged depth/bias/map, default-off renderer identity, exact restore, duplicate owner, independent instance, loss/removal/dispose, escaped-coverage rejection, five fallbacks');
