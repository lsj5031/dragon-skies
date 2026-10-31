import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCoastalMaterial } from '../src/world/coastal-material.js';
import { disposeBoulders } from '../src/world/coastal-boulders.js';

const map = new THREE.Texture(), normalMap = new THREE.Texture(), arm = new THREE.Texture();
const material = new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap: arm });
const vertexShader = '#include <begin_vertex>';
const fragmentShader = '#include <roughnessmap_fragment>';
const contact = createCoastalMaterial();
const version = material.version;
contact.rockMaterial(material);
assert(material.version > version, 'grading invalidates the material program');
assert.equal(material.aoMap, arm, 'AO reuses the acquired packed texture');
assert.equal(material.aoMapIntensity, 0.65);
assert.equal(material.color.getHexString(), 'ffffff');
assert.equal(material.map, map);
assert.equal(material.normalMap, normalMap);
assert.equal(material.roughnessMap, arm);
const shader = { vertexShader, fragmentShader, uniforms: {} };
material.onBeforeCompile(shader);
assert.equal(shader.vertexShader, vertexShader, 'no world projection or vertex change');
assert.deepEqual(shader.uniforms, {}, 'no height sampler, PBR sampler or mask allocation');
assert.match(shader.fragmentShader, /vec3\(stoneValue\) \* vec3\(0.94, 1.0, 1.04\), 0.68/);
assert.match(shader.fragmentShader, /vec3\(0.018, 0.020, 0.021\)/);
assert(!/basal|coastSediment|texture2D/.test(shader.fragmentShader), 'no basal or apron projection');
assert.equal(shader.fragmentShader.split(fragmentShader).length - 1, 1, 'standard roughness remains');
const second = { vertexShader, fragmentShader, uniforms: {} };
contact.rockMaterial(material);
material.onBeforeCompile(second);
assert.deepEqual(second, shader, 'reapplying grading is idempotent');
const root = new THREE.Group(), geometry = new THREE.BoxGeometry();
root.add(new THREE.Mesh(geometry, material), new THREE.Mesh(geometry, material));
const resources = [geometry, material, map, normalMap, arm], events = new Map();
for (const r of resources) r.addEventListener('dispose', () => events.set(r, (events.get(r) ?? 0) + 1));
disposeBoulders(root);
assert.deepEqual(resources.map(r => events.get(r)), [1, 1, 1, 1, 1], 'shared resources dispose exactly once');
console.log(JSON.stringify({ passed: true, checks: [
  'program-invalidated', 'acquired-maps-and-neutral-grading-retained', 'packed-ao-wired',
  'no-world-projection', 'no-mask-or-height-uniforms', 'no-basal-or-apron',
  'standard-roughness-retained', 'idempotent-grading', 'shared-resource-disposal',
], maskBytes: 0 }));
