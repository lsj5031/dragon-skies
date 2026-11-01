import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCgSkinMaterial, createCgSkinHeadMaterial, createCgMembraneMaterial } from '../src/dragon/cg-materials.js';
import { installCharacterLook } from '../src/assettrial/characterlook41-materials.js';

const originals = [createCgSkinMaterial(), createCgSkinHeadMaterial(),
  createCgMembraneMaterial({ value: new THREE.Vector3(0, 1, 0) }),
  createCgMembraneMaterial({ value: new THREE.Vector3(0, 1, 0) }, true)];
const group = new THREE.Group(), geometry = new THREE.BufferGeometry();
for (const material of [...originals, originals[0]]) group.add(new THREE.Mesh(geometry, material));
const untouched = new THREE.MeshStandardMaterial();
group.add(new THREE.Mesh(geometry, untouched));
let originalDisposals = 0, candidateDisposals = 0;
for (const m of [...originals, untouched]) m.addEventListener('dispose', () => originalDisposals++);
const canvas = new EventTarget(), api = installCharacterLook(group, canvas);
assert.equal(api.state.enabled, false); assert.equal(api.state.created, 0);
assert.equal(api.state.bindings, 5); assert.equal(api.state.originals, 4);
api.setEnabled(true); api.setEnabled(true);
assert.equal(api.state.created, 4);
assert.equal(group.children[0].material, group.children[4].material, 'shared material remains shared');
assert.equal(group.children[5].material, untouched);
for (let i = 0; i < originals.length; i++) {
  const m = group.children[i].material;
  assert.notEqual(m, originals[i]);
  m.addEventListener('dispose', () => candidateDisposals++);
  const shader = { vertexShader: THREE.ShaderLib.physical.vertexShader,
    fragmentShader: THREE.ShaderLib.physical.fragmentShader, uniforms: {} };
  m.onBeforeCompile(shader);
  assert(!shader.fragmentShader.includes('LOOK_COORD'));
  assert(!shader.fragmentShader.includes('LOOK_FADE'));
  if (i < 2) {
    assert(shader.fragmentShader.includes('float nearest = 10.0'));
    assert(shader.fragmentShader.includes('dFdx(hideHeight)'));
    assert(shader.fragmentShader.includes('roughnessFactor +'));
  } else {
    assert(shader.fragmentShader.includes('exp(-3.6 * thickness41)'));
    assert(!shader.fragmentShader.includes('gl_FrontFacing ? vec3(0.085'));
    assert(shader.fragmentShader.includes('vVeinMask * 0.00085'));
    assert.equal(m.clearcoat, 0); assert.equal(m.emissiveIntensity, 0);
  }
}
api.setEnabled(false);
assert.equal(candidateDisposals, 4); assert.equal(originalDisposals, 0);
for (let i = 0; i < originals.length; i++) assert.equal(group.children[i].material, originals[i]);
api.setEnabled(true);
canvas.dispatchEvent(new Event('webglcontextlost'));
assert(api.state.lost); assert(!api.state.enabled);
canvas.dispatchEvent(new Event('webglcontextrestored'));
assert(api.state.enabled); assert(!api.state.lost);
api.dispose(); api.dispose(); api.setEnabled(true);
canvas.dispatchEvent(new Event('webglcontextrestored'));
assert(!api.state.enabled); assert(api.state.disposed);
assert.equal(api.state.created, api.state.released);
assert.equal(originalDisposals, 0);
geometry.dispose();
for (const m of [...originals, untouched]) m.dispose();
console.log(JSON.stringify({ status: 'PASS', cases: ['default-off', 'shared-material identity',
  'untouched materials', 'real shader composition', 'nonconstant wing backlight', 'grain normal/roughness',
  'toggle disposal', 'loss/restore lifecycle', 'idempotent terminal disposal'], state: api.state }));
