import * as THREE from 'three';

// One finite, asset-backed scene, not a replacement world shadow system.
export function createAtriumLighting({ renderer, scene, courtyard, dragon, map }) {
  const sun = scene.children.find(o => o.isDirectionalLight);
  const hemi = scene.children.find(o => o.isHemisphereLight);
  const oldRender = renderer.render;
  const oldRenderer = { toneMapping: renderer.toneMapping, toneMappingExposure: renderer.toneMappingExposure };
  const oldShadow = Object.fromEntries(['enabled', 'type', 'autoUpdate', 'needsUpdate']
    .map(k => [k, renderer.shadowMap[k]]));
  const oldHemi = { intensity: hemi.intensity, groundColor: hemi.groundColor.clone() };
  const sunVisible = sun.visible, flags = new Map();
  const legacy = map.group.getObjectByName('dragonShadow');
  const legacyVisible = legacy?.visible;
  const light = new THREE.DirectionalLight(sun.color, sun.intensity);
  light.name = 'atriumlight37-sun';
  const [x, floor, z] = courtyard.userData.state.origin;
  light.target.position.set(x, floor + 24, z);
  // Preserve solar azimuth, deliberately raise elevation for the deep atrium.
  // The original ~19 degree sun is blocked by the retained upper architecture.
  const direction = sun.position.clone().sub(sun.target.position);
  direction.y = Math.hypot(direction.x, direction.z) * Math.tan(75 * Math.PI / 180);
  light.position.copy(direction.normalize().multiplyScalar(300)).add(light.target.position);
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  Object.assign(light.shadow.camera, { left: -115, right: 115, top: 115, bottom: -115, near: 1, far: 550 });
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.bias = -.00008;
  light.shadow.normalBias = .035;
  scene.add(light, light.target);
  sun.visible = false;
  // A lower-hemisphere fill reaches downward-facing arches. Gentle highlight
  // compression keeps that indirect lift from clipping pale wing membranes.
  hemi.intensity = 1.9;
  hemi.groundColor.set('#e3d4bd');
  renderer.toneMapping = THREE.ReinhardToneMapping;
  renderer.toneMappingExposure = 1.3;
  Object.assign(renderer.shadowMap, { enabled: true, type: THREE.PCFSoftShadowMap, autoUpdate: true, needsUpdate: true });
  let disposed = false;
  const state = { status: 'active', disposals: 0, light };
  const configure = o => {
    if (!o.isMesh || flags.has(o)) return;
    flags.set(o, [o.castShadow, o.receiveShadow]);
    o.castShadow = true;
    o.receiveShadow = true;
  };
  function update() {
    courtyard.traverse(configure);
    dragon.traverse(configure);
    if (legacy) legacy.visible = false;
  }
  renderer.render = function (...args) {
    update();
    return oldRender.apply(this, args);
  };
  function dispose() {
    if (disposed) return;
    disposed = true;
    renderer.render = oldRender;
    Object.assign(renderer, oldRenderer);
    Object.assign(renderer.shadowMap, oldShadow);
    hemi.intensity = oldHemi.intensity;
    hemi.groundColor.copy(oldHemi.groundColor);
    sun.visible = sunVisible;
    for (const [o, values] of flags) [o.castShadow, o.receiveShadow] = values;
    flags.clear();
    if (legacy) legacy.visible = legacyVisible;
    light.removeFromParent();
    light.target.removeFromParent();
    light.shadow.dispose();
    light.shadow.map = null;
    light.shadow.mapPass = null;
    renderer.domElement.removeEventListener('webglcontextlost', dispose);
    courtyard.removeEventListener('removed', dispose);
    state.status = 'disposed';
    state.disposals++;
  }
  courtyard.addEventListener('removed', dispose);
  renderer.domElement.addEventListener('webglcontextlost', dispose);
  update();
  return { state, dispose };
}
