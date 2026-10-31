import * as THREE from 'three';
import { CSM } from 'three/addons/csm/CSM.js';
import { CSMShader } from 'three/addons/csm/CSMShader.js';

// Official fitting/splits/fade, but shader changes belong to these materials,
// not Three's process-wide ShaderChunk. Independent scenes remain untouched.
class LocalCSM extends CSM {
  _injectInclude() {}
}
const owners = new WeakMap();
// Reuse uniform records when Three reuses a compiled program after re-entry.
// Weak keys retain neither materials nor renderers and own no GPU resources.
const uniformBridges = new WeakMap();
const lit = m => m && (m.isMeshStandardMaterial || m.isMeshPhongMaterial ||
  m.isMeshLambertMaterial || m.isMeshToonMaterial);

export function createCoastShadows({ renderer, scene, camera, sun, sunDir, map }) {
  if (owners.has(scene)) throw new Error('CSM trial already owns this scene');
  scene.traverse(o => {
    if (o.isLight && o !== sun && o.castShadow)
      throw new Error('CSM trial requires exclusive directional shadow ordering');
  });
  const oldRenderer = Object.fromEntries(
    ['enabled', 'type', 'autoUpdate', 'needsUpdate'].map(k => [k, renderer.shadowMap[k]]));
  const sunState = { visible: sun.visible, castShadow: sun.castShadow };
  const changed = new Map(), materials = new Map(), batches = [];
  const legacy = map.group.getObjectByName('dragonShadow');
  const legacyState = legacy && [legacy.visible, legacy.material.uniforms.uOpacity.value];
  const forest = map.group.getObjectByName('forest');
  const forestVisible = forest?.visible;
  let disposed = false, projection = '';
  const csm = new LocalCSM({
    camera, parent: scene, cascades: 2, shadowMapSize: 2048,
    maxFar: 500, mode: 'practical', lightDirection: sunDir.clone().negate(),
    lightIntensity: sun.intensity, lightNear: 1, lightFar: 2200,
    // Upstream depth, not just the eye frustum: low-sun terrain/tree casters.
    lightMargin: 650, shadowBias: -0.00008,
  });
  owners.set(scene, csm);
  csm.fade = true;
  csm.updateFrustums();
  for (const light of csm.lights) {
    light.color.copy(sun.color);
    light.intensity = sun.intensity;
    light.shadow.normalBias = 0.035;
  }
  // CSM selects one solar contribution in its shader. Do not add the old sun.
  sun.visible = false;
  sun.castShadow = false;
  Object.assign(renderer.shadowMap, {
    enabled: true, type: THREE.PCFSoftShadowMap, autoUpdate: true, needsUpdate: true,
  });

  function register(material) {
    if (!lit(material) || materials.has(material)) return;
    const descriptors = Object.fromEntries(['onBeforeCompile', 'customProgramCacheKey', 'defines']
      .map(k => [k, Object.getOwnPropertyDescriptor(material, k)]));
    const before = material.onBeforeCompile;
    const cacheKey = material.customProgramCacheKey;
    material.defines = { ...material.defines };
    csm.setupMaterial(material);
    const setup = material.onBeforeCompile;
    if (!uniformBridges.has(renderer)) uniformBridges.set(renderer, new WeakMap());
    const bridges = uniformBridges.get(renderer);
    const initial = { uniforms: {} };
    setup(initial);
    const uniforms = bridges.get(material) ?? initial.uniforms;
    for (const name of Object.keys(initial.uniforms))
      uniforms[name].value = initial.uniforms[name].value;
    bridges.set(material, uniforms);
    csm.shaders.set(material, { uniforms });
    material.onBeforeCompile = function (shader, renderer) {
      before.call(this, shader, renderer);
      setup.call(this, shader, renderer);
      Object.assign(shader.uniforms, uniforms);
      for (const name of ['lights_pars_begin', 'lights_fragment_begin']) {
        shader.fragmentShader = shader.fragmentShader.replace(
          `#include <${name}>`, CSMShader[name]);
      }
    };
    // Preserve original custom keys and separate compiled CSM/non-CSM programs.
    material.customProgramCacheKey = function () {
      // Three's default key reads this.onBeforeCompile. Evaluating it against
      // our common wrapper would alias otherwise different original shaders.
      const composed = this.onBeforeCompile;
      this.onBeforeCompile = before;
      try {
        return `${cacheKey.call(this)}|local-official-csm-2-fade`;
      } finally {
        this.onBeforeCompile = composed;
      }
    };
    materials.set(material, descriptors);
    material.needsUpdate = true;
  }
  function configure(o) {
    const list = Array.isArray(o.material) ? o.material : [o.material];
    list.forEach(register);
    if (!o.isMesh || !list.some(lit) || o === forest) return;
    if (!changed.has(o)) changed.set(o, [o.castShadow, o.receiveShadow]);
    o.castShadow = true;
    o.receiveShadow = true;
  }
  // Keep the original forest buffers/count untouched. Spatial batches share its
  // geometry/material and preserve every matrix and colour, once, for both draws.
  if (forest?.isInstancedMesh) {
    const cells = new Map(), matrix = new THREE.Matrix4(), color = new THREE.Color();
    for (let i = 0; i < forest.count; i++) {
      forest.getMatrixAt(i, matrix);
      const key = `${Math.floor(matrix.elements[12] / 120)},${Math.floor(matrix.elements[14] / 120)}`;
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(i);
    }
    for (const indices of cells.values()) {
      const batch = new THREE.InstancedMesh(forest.geometry, forest.material, indices.length);
      batch.name = 'csmForestBatch';
      batch.matrix.copy(forest.matrix);
      batch.matrixAutoUpdate = false;
      indices.forEach((index, i) => {
        forest.getMatrixAt(index, matrix); batch.setMatrixAt(i, matrix);
        if (forest.instanceColor) {
          forest.getColorAt(index, color); batch.setColorAt(i, color);
        }
      });
      batch.computeBoundingSphere();
      forest.parent.add(batch);
      batches.push(batch);
    }
    forest.visible = false;
  }
  const frustums = csm.lights.map(() => new THREE.Frustum());
  const matrix = new THREE.Matrix4(), sphere = new THREE.Sphere();
  function update() {
    if (disposed) return false;
    // Register asynchronously attached scan/head/fallback materials before draw.
    scene.traverse(configure);
    camera.updateMatrixWorld(true);
    const next = camera.projectionMatrix.elements.join(',');
    if (next !== projection) {
      csm.updateFrustums();
      projection = camera.projectionMatrix.elements.join(',');
    }
    csm.update();
    csm.lights.forEach((light, i) => {
      light.updateMatrixWorld(true); light.target.updateMatrixWorld(true);
      light.shadow.updateMatrices(light);
      matrix.multiplyMatrices(light.shadow.camera.projectionMatrix, light.shadow.camera.matrixWorldInverse);
      frustums[i].setFromProjectionMatrix(matrix);
    });
    for (const batch of batches) {
      batch.updateWorldMatrix(true, false);
      sphere.copy(batch.boundingSphere).applyMatrix4(batch.matrixWorld);
      batch.castShadow = frustums.some(f => f.intersectsSphere(sphere));
    }
    // Only the hero blob is retired. Static sunlight never reads dragon state.
    if (legacy) { legacy.visible = false; legacy.material.uniforms.uOpacity.value = 0; }
    return true;
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    csm.remove();
    // Three retains compiled parameter/uniform objects in its program cache.
    // Upstream dispose deletes their uniforms and poisons a later cached draw.
    // Leave dormant shader parameters intact; only unregister our ownership.
    csm.shaders.clear();
    csm.dispose();
    for (const [material, descriptors] of materials) {
      for (const [key, descriptor] of Object.entries(descriptors)) {
        if (descriptor) Object.defineProperty(material, key, descriptor);
        else delete material[key];
      }
      material.needsUpdate = true;
    }
    for (const [object, flags] of changed)
      [object.castShadow, object.receiveShadow] = flags;
    for (const batch of batches) { batch.removeFromParent(); batch.dispose(); }
    if (forest) forest.visible = forestVisible;
    for (const light of csm.lights) {
      light.shadow.dispose();
      light.shadow.map = null; light.shadow.mapPass = null;
    }
    Object.assign(renderer.shadowMap, oldRenderer);
    Object.assign(sun, sunState);
    if (legacy) {
      legacy.visible = legacyState[0];
      legacy.material.uniforms.uOpacity.value = legacyState[1];
    }
    materials.clear();
    changed.clear();
    owners.delete(scene);
  }
  update();
  return { update, dispose, csm, batches, materials };
}
