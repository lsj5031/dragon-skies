import * as THREE from 'three';

const owners = new WeakMap();
const keys = ['left', 'right', 'top', 'bottom'];

// Bounded fixture only: keep one fixed light-space grid for the complete real
// caster/receiver set. Leave depth, light transforms and the existing pass alone.
export function createShadowFootprintTrial({ renderer, scene, courtyard, lighting }) {
  const light = lighting?.state.light, camera = light?.shadow.camera;
  const available = courtyard?.userData.state.status === 'loaded' &&
    lighting?.state.status === 'active' && light?.castShadow &&
    renderer.shadowMap.enabled && camera?.isOrthographicCamera;
  const state = { enabled: false, disposed: false, coverage: null,
    unavailable: available ? null : 'loaded atrium shadow pass required' };
  let saved = null, bounds = null;
  let originalRender = renderer.render;
  const box = new THREE.Box3(), world = new THREE.Box3();
  function measure() {
    scene.updateMatrixWorld(true);
    light.target.updateMatrixWorld(true);
    light.shadow.updateMatrices(light);
    box.makeEmpty();
    let casters = 0, receivers = 0;
    scene.traverseVisible(o => {
      if (!o.isMesh || !(o.castShadow || o.receiveShadow)) return;
      // Three's precise Box3 path reads current posed vertices and handles
      // instancing. Transforming its world AABB is conservative, not cropped.
      world.setFromObject(o, true).applyMatrix4(camera.matrixWorldInverse);
      box.union(world);
      if (o.castShadow) casters++;
      if (o.receiveShadow) receivers++;
    });
    return { min: box.min.toArray(), max: box.max.toArray(), casters, receivers };
  }
  function restore() {
    if (owners.get(light) === api) {
      Object.assign(camera, saved);
      camera.updateProjectionMatrix();
      owners.delete(light);
    }
    if (renderer.render === wrappedRender) renderer.render = originalRender;
    saved = null;
    state.enabled = false;
  }
  function update() {
    if (!state.enabled) return false;
    const measured = measure();
    const inside = box.min.x >= bounds.left && box.max.x <= bounds.right &&
      box.min.y >= bounds.bottom && box.max.y <= bounds.top &&
      -box.max.z >= camera.near && -box.min.z <= camera.far;
    state.coverage = { ...measured, inside };
    if (!inside || lighting.state.status !== 'active') {
      restore();
      state.unavailable = 'bounded footprint exceeded; original frustum restored';
      return false;
    }
    return true;
  }
  function setEnabled(value) {
    if (state.disposed || state.unavailable || Boolean(value) === state.enabled) return;
    if (!value) { restore(); return; }
    if (owners.has(light)) throw Error('shadowfootprint47 light already owned');
    measure();
    if (box.isEmpty()) { state.unavailable = 'no actual shadow geometry'; return; }
    saved = Object.fromEntries(keys.map(k => [k, camera[k]]));
    if (!bounds) {
      const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
      // Ten percent guard per side, derived from actual geometry, not a view
      // chosen to conceal missing occluders. Fixed extent avoids motion pumping.
      const width = size.x * 1.2, height = size.y * 1.2;
      const tx = width / light.shadow.mapSize.x, ty = height / light.shadow.mapSize.y;
      // Same light-space texel snapping as maintained Three CSM.update(), without
      // its extra lights, cascades, shader changes or eye-frustum assignment.
      center.x = Math.floor(center.x / tx) * tx;
      center.y = Math.floor(center.y / ty) * ty;
      bounds = { left: center.x - width / 2, right: center.x + width / 2,
        bottom: center.y - height / 2, top: center.y + height / 2 };
    }
    owners.set(light, api);
    Object.assign(camera, bounds);
    camera.updateProjectionMatrix();
    state.enabled = true;
    originalRender = renderer.render;
    renderer.render = wrappedRender;
    update();
  }
  const wrappedRender = function (...args) {
    update();
    return originalRender.apply(this, args);
  };
  function dispose() {
    if (state.disposed) return;
    restore();
    state.disposed = true;
    if (renderer.render === wrappedRender) renderer.render = originalRender;
    renderer.domElement.removeEventListener('webglcontextlost', dispose);
    courtyard?.removeEventListener('removed', dispose);
  }
  const api = { state, setEnabled, update, dispose };
  // Default off leaves even the renderer function identity untouched.
  renderer.domElement.addEventListener('webglcontextlost', dispose);
  courtyard?.addEventListener('removed', dispose);
  return api;
}
