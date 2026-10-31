import * as THREE from 'three';

// Development-only experiment. Fixed light-space coverage avoids camera-follow
// texel swimming. Nothing here owns the sun's previous shadow or shared assets.
export function createCoastShadows({ renderer, sun, sunDir, map, dragon }) {
  const region = new THREE.Box3(
    new THREE.Vector3(-35, -12, 505), new THREE.Vector3(165, 78, 670));
  const center = region.getCenter(new THREE.Vector3());
  const old = {
    enabled: renderer.shadowMap.enabled, type: renderer.shadowMap.type,
    autoUpdate: renderer.shadowMap.autoUpdate, needsUpdate: renderer.shadowMap.needsUpdate,
    shadow: sun.shadow, castShadow: sun.castShadow,
  };
  const transforms = [sun, sun.target].map(object => ({
    object, position: object.position.clone(), matrix: object.matrix.clone(),
    matrixWorld: object.matrixWorld.clone(), needsUpdate: object.matrixWorldNeedsUpdate,
  }));
  const changed = new Map();
  const legacy = map.group.getObjectByName('dragonShadow');
  const legacyState = legacy && {
    visible: legacy.visible, opacity: legacy.material.uniforms.uOpacity.value,
  };
  const hero = dragon?.instance.group;
  let disposed = false;
  function configure(object, cast, receive) {
    if (!changed.has(object)) changed.set(object, {
      castShadow: object.castShadow, receiveShadow: object.receiveShadow,
    });
    object.castShadow = cast;
    object.receiveShadow = receive;
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = true;
  renderer.shadowMap.needsUpdate = true;
  sun.position.copy(center).addScaledVector(sunDir, 400);
  sun.target.position.copy(center);
  sun.updateMatrixWorld(true);
  sun.target.updateMatrixWorld(true);
  // Swap ownership, not settings. The old camera, matrices and both targets stay
  // untouched, even when the caller already has a nondefault live shadow map.
  const shadow = new THREE.DirectionalLight().shadow;
  sun.shadow = shadow;
  shadow.mapSize.set(2048, 2048);
  shadow.bias = -0.00008;
  shadow.normalBias = 0.035;
  shadow.camera.near = 100;
  shadow.camera.far = 650;
  shadow.updateMatrices(sun);
  const bounds = region.clone().applyMatrix4(shadow.camera.matrixWorldInverse);
  Object.assign(shadow.camera, {
    left: bounds.min.x - 3, right: bounds.max.x + 3,
    bottom: bounds.min.y - 3, top: bounds.max.y + 3,
    near: -bounds.max.z - 3, far: -bounds.min.z + 3,
  });
  shadow.camera.updateProjectionMatrix();
  shadow.updateMatrices(sun);
  configure(map.terrain, false, true);
  hero?.traverse(o => { if (o.isMesh) configure(o, false, true); });
  // Partition existing instances into one bounded caster batch. No added trees,
  // changed transforms, geometry or materials, and no whole-map shadow draw.
  const forest = map.group.getObjectByName('forest');
  let localForest = null;
  let forestState = null;
  if (forest?.isInstancedMesh) {
    configure(forest, false, true);
    const geometryBounds = new THREE.Box3().setFromBufferAttribute(forest.geometry.attributes.position);
    const matrix = new THREE.Matrix4();
    const treeBounds = new THREE.Box3();
    const selected = [];
    const remaining = [];
    for (let i = 0; i < forest.count; i++) {
      forest.getMatrixAt(i, matrix);
      treeBounds.copy(geometryBounds).applyMatrix4(matrix);
      (selected.length < 96 && region.containsBox(treeBounds) ? selected : remaining).push(i);
    }
    if (selected.length) {
      forestState = {
        count: forest.count, matrices: forest.instanceMatrix.array.slice(),
        colors: forest.instanceColor?.array.slice(),
      };
      localForest = new THREE.InstancedMesh(forest.geometry, forest.material, selected.length);
      localForest.name = 'coastShadowForest';
      const color = new THREE.Color();
      selected.forEach((index, i) => {
        forest.getMatrixAt(index, matrix);
        localForest.setMatrixAt(i, matrix);
        if (forest.instanceColor) {
          forest.getColorAt(index, color);
          localForest.setColorAt(i, color);
        }
      });
      remaining.forEach((index, i) => {
        matrix.fromArray(forestState.matrices, index * 16);
        forest.setMatrixAt(i, matrix);
        if (forestState.colors) {
          color.fromArray(forestState.colors, index * 3);
          forest.setColorAt(i, color);
        }
      });
      forest.count = remaining.length;
      forest.instanceMatrix.needsUpdate = true;
      if (forest.instanceColor) forest.instanceColor.needsUpdate = true;
      localForest.castShadow = true;
      localForest.receiveShadow = true;
      localForest.frustumCulled = false;
      forest.add(localForest);
    }
  }
  const smooth = THREE.MathUtils.smoothstep;
  // The asynchronous loader may settle on the original procedural fallback.
  // Discover either result once visible; never duplicate or replace its geometry.
  function update(camera) {
    if (disposed) return false;
    const cameraWeight = 1 - smooth(camera.position.distanceTo(center), 350, 450);
    map.coast?.group.traverse(o => {
      if (o.isMesh && !changed.has(o)) configure(o, true, true);
    });
    const p = dragon?.state.position;
    // Fade to zero with a full hero-envelope margin before the fixed frustum.
    // Existing shadow intensity and legacy opacity give a deterministic crossfade,
    // not a new receiver mesh or a camera-following projection.
    const heroWeight = p ? Math.min(
      smooth(p.x, -23, -3), 1 - smooth(p.x, 133, 153),
      smooth(p.z, 517, 537), 1 - smooth(p.z, 638, 658),
      smooth(p.y, -3, 7), 1 - smooth(p.y, 48, 66)) : 1;
    shadow.intensity = cameraWeight * heroWeight;
    const localHero = !!p && shadow.intensity > 0;
    sun.castShadow = shadow.intensity > 0;
    hero?.traverse(o => { if (o.isMesh) o.castShadow = localHero; });
    // Refresh first so repeated update() calls cannot compound the opacity.
    map.updateShadow?.(dragon);
    if (legacy) {
      legacy.material.uniforms.uOpacity.value *= 1 - shadow.intensity;
      legacy.visible &&= shadow.intensity < 1;
    }
    return true;
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const [object, flags] of changed) Object.assign(object, flags);
    renderer.shadowMap.enabled = old.enabled;
    renderer.shadowMap.type = old.type;
    renderer.shadowMap.autoUpdate = old.autoUpdate;
    renderer.shadowMap.needsUpdate = old.needsUpdate;
    sun.castShadow = old.castShadow;
    sun.shadow = old.shadow;
    for (const state of transforms) {
      state.object.position.copy(state.position);
      state.object.matrix.copy(state.matrix);
      state.object.matrixWorld.copy(state.matrixWorld);
      state.object.matrixWorldNeedsUpdate = state.needsUpdate;
    }
    shadow.dispose();
    shadow.map = null;
    shadow.mapPass = null;
    if (localForest) { localForest.removeFromParent(); localForest.dispose(); }
    if (forestState) {
      forest.count = forestState.count;
      forest.instanceMatrix.array.set(forestState.matrices);
      forest.instanceMatrix.needsUpdate = true;
      if (forestState.colors) {
        forest.instanceColor.array.set(forestState.colors);
        forest.instanceColor.needsUpdate = true;
      }
    }
    if (legacy) {
      legacy.visible = legacyState.visible;
      legacy.material.uniforms.uOpacity.value = legacyState.opacity;
    }
  }
  return { update, dispose, region, shadow, localForest };
}
