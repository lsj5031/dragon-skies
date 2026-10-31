import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createAtriumLighting } from '../src/assettrial/atriumlight37.js';

// CPU ownership checks supplement, never replace, real browser/context evidence.
for (const event of ['explicit', 'removed', 'webglcontextlost']) {
  const scene = new THREE.Scene(), courtyard = new THREE.Group(), dragon = new THREE.Group();
  const map = { group: new THREE.Group() }, canvas = new EventTarget();
  courtyard.userData.state = { origin: [-425, 16.59, 400] };
  const sun = new THREE.DirectionalLight('#ffe2b4', 2.85);
  sun.position.set(-312, 120, 168); sun.visible = false;
  const hemi = new THREE.HemisphereLight('#f7d8e4', '#b3a894', .73);
  scene.add(sun, sun.target, hemi, courtyard, dragon, map.group);
  const material = new THREE.MeshStandardMaterial({ color: '#d39475', roughness: .71,
    transparent: true, opacity: .63, alphaTest: .2, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(), material);
  courtyard.add(mesh); mesh.receiveShadow = true;
  const legacy = new THREE.Object3D(); legacy.name = 'dragonShadow'; legacy.visible = false; map.group.add(legacy);
  const render = function () { return this; };
  const renderer = { render, domElement: canvas, toneMapping: THREE.ReinhardToneMapping, toneMappingExposure: .61,
    shadowMap: { enabled: true, type: THREE.BasicShadowMap, autoUpdate: false, needsUpdate: false } };
  const shadow = { ...renderer.shadowMap }, oldMaterial = material.toJSON(), geometry = mesh.geometry, sunShadow = sun.shadow;
  const ground = hemi.groundColor.clone();
  let materialDisposals = 0, geometryDisposals = 0, priorDisposals = 0;
  material.addEventListener('dispose', () => materialDisposals++);
  geometry.addEventListener('dispose', () => geometryDisposals++);
  sun.shadow.map = new THREE.WebGLRenderTarget(8, 8);
  sun.shadow.map.addEventListener('dispose', () => priorDisposals++);
  const trial = createAtriumLighting({ renderer, scene, courtyard, dragon, map });
  const target = new THREE.WebGLRenderTarget(8, 8); let ownedDisposals = 0;
  target.addEventListener('dispose', () => ownedDisposals++);
  trial.state.light.shadow.map = target;
  assert.equal(renderer.render(scene, new THREE.Camera()), renderer, 'preserve render receiver and return');
  assert.equal(mesh.castShadow, true);
  if (event === 'explicit') trial.dispose();
  if (event === 'removed') courtyard.removeFromParent();
  if (event === 'webglcontextlost') canvas.dispatchEvent(new Event(event));
  trial.dispose();
  assert.equal(renderer.render, render); assert.equal(renderer.toneMapping, THREE.ReinhardToneMapping);
  assert.equal(renderer.toneMappingExposure, .61); assert.deepEqual(renderer.shadowMap, shadow);
  assert.equal(hemi.intensity, .73); assert(hemi.groundColor.equals(ground)); assert.equal(sun.visible, false);
  assert.equal(sun.shadow, sunShadow); assert.equal(priorDisposals, 0);
  assert.equal(mesh.castShadow, false); assert.equal(mesh.receiveShadow, true); assert.equal(legacy.visible, false);
  assert.equal(mesh.geometry, geometry); assert.deepEqual(material.toJSON(), oldMaterial);
  assert.equal(materialDisposals, 0); assert.equal(geometryDisposals, 0);
  assert.equal(ownedDisposals, 1); assert.equal(trial.state.disposals, 1);
  sun.shadow.dispose(); geometry.dispose(); material.dispose();
  console.log('PASS nondefault exact restore, ownership and double dispose:', event);
}
