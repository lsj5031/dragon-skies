import * as THREE from 'three';

// Development-only experiment. Fixed light-space coverage avoids camera-follow
// texel swimming; only the existing sun, coast scans and hero participate.
export function createCoastShadows({ renderer, sun, sunDir, map, dragon }) {
  const region = new THREE.Box3(
    new THREE.Vector3(-35, -12, 505), new THREE.Vector3(165, 78, 670));
  const center = region.getCenter(new THREE.Vector3());
  const old = {
    enabled: renderer.shadowMap.enabled, type: renderer.shadowMap.type,
    position: sun.position.clone(), target: sun.target.position.clone(),
    castShadow: sun.castShadow,
  };
  const changed = new Map();
  const legacy = map.group.getObjectByName('dragonShadow');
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
  sun.position.copy(center).addScaledVector(sunDir, 400);
  sun.target.position.copy(center);
  sun.updateMatrixWorld(true);
  sun.target.updateMatrixWorld(true);
  const shadow = sun.shadow;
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
  configure(map.terrain, false, true);
  hero?.traverse(o => { if (o.isMesh) configure(o, false, true); });
  // The asynchronous loader may settle on the original procedural fallback.
  // Discover either result once visible; never duplicate or replace its geometry.
  function update(camera) {
    if (disposed) return;
    const active = camera.position.distanceTo(center) < 450;
    sun.castShadow = active;
    map.coast?.group.traverse(o => {
      if (o.isMesh && !changed.has(o)) configure(o, true, true);
    });
    const p = dragon?.state.position;
    const localHero = !!p && region.containsPoint(p);
    hero?.traverse(o => { if (o.isMesh) o.castShadow = localHero; });
    if (legacy && active && localHero) legacy.visible = false;
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const [object, flags] of changed) Object.assign(object, flags);
    renderer.shadowMap.enabled = old.enabled;
    renderer.shadowMap.type = old.type;
    sun.castShadow = old.castShadow;
    sun.position.copy(old.position);
    sun.target.position.copy(old.target);
    shadow.dispose();
    shadow.map = null;
    map.updateShadow?.(dragon);
  }
  return { update, dispose, region, shadow };
}
