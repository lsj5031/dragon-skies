const owners = new WeakMap();

// Only the already-loaded atrium shadow pass is eligible. No light, caster,
// receiver, pose, material, map size or camera changes belong to this owner.
export function createGroundShadowTrial({ renderer, courtyard, lighting }) {
  const light = lighting?.state.light;
  const available = courtyard?.userData.state.status === 'loaded' &&
    lighting?.state.status === 'active' && light?.castShadow &&
    renderer.shadowMap.enabled;
  const state = { enabled: false, disposed: false,
    unavailable: available ? null : 'loaded atrium shadow pass required' };
  let saved = null;
  function setEnabled(value) {
    if (state.disposed || state.unavailable || Boolean(value) === state.enabled) return;
    if (value) {
      if (owners.has(light)) throw Error('groundshadow46 light already owned');
      saved = { bias: light.shadow.bias, normalBias: light.shadow.normalBias };
      owners.set(light, api);
      // One millimetre depth offset plus one millimetre normal offset, rather
      // than the old ~44mm depth + 35mm normal offsets. Keep the depth range.
      light.shadow.bias = -.001 / (light.shadow.camera.far - light.shadow.camera.near);
      light.shadow.normalBias = .001;
      state.enabled = true;
    } else {
      if (owners.get(light) === api) {
        Object.assign(light.shadow, saved);
        owners.delete(light);
      }
      saved = null;
      state.enabled = false;
    }
  }
  function dispose() {
    if (state.disposed) return;
    setEnabled(false);
    state.disposed = true;
    renderer.domElement.removeEventListener('webglcontextlost', dispose);
    courtyard?.removeEventListener('removed', dispose);
  }
  const api = { state, setEnabled, dispose };
  renderer.domElement.addEventListener('webglcontextlost', dispose);
  courtyard?.addEventListener('removed', dispose);
  return api;
}
