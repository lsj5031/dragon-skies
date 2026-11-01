import * as THREE from 'three';
import { createLandformTrial } from '../world/landform-trial.js';
import { createAtriumLighting } from './atriumlight37.js';
import { createCollision } from '../world/collision.js';

// One complete CC0 coastal scan. No authored geometry/material or hero edits.
export function createWarmCoast53({ scene, renderer, dragon, map, collision, ocean, marks, rocks }) {
  const originalIndex = Object.getOwnPropertyDescriptors(collision);
  const group = createLandformTrial({ heightAt: map.heightAt });
  group.name = 'warmcoast53';
  map.group.add(group);
  const originalFlags = [map.terrain.castShadow, map.terrain.receiveShadow];
  const water = ocean.mesh.material.uniforms;
  const oldWater = Object.fromEntries(['uDeep', 'uMid', 'uShallow'].map(k => [k, water[k].value.clone()]));
  let lighting, activeIndex, disposed = false, enabled = false;
  const state = { status: 'loading', enabled: false, center: [-380, 460],
    assets: 'Poly Haven coast_rocks_02, CC0, Rob Tuytel / Rico Cilliers',
    hero: 'Original warm dragon, unchanged', disposals: 0 };
  function show(on) {
    if (disposed || !activeIndex) return;
    enabled = !!on;
    group.visible = enabled;
    Object.defineProperties(collision, enabled ? activeIndex : originalIndex);
    if (enabled && !lighting) {
      group.userData.state.origin = [-380, map.heightAt(-380, 460), 460];
      lighting = createAtriumLighting({ scene, renderer, courtyard: group,
        dragon: dragon.instance.group, map });
      // Open coast uses a gentler sun elevation than the enclosed atrium.
      const light = lighting.state.light;
      light.position.copy(light.target.position).add(new THREE.Vector3(-95, 150, 65));
      Object.assign(light.shadow.camera, { left: -65, right: 65, top: 65, bottom: -65 });
      light.shadow.camera.updateProjectionMatrix();
      map.terrain.receiveShadow = true;
      map.terrain.castShadow = true;
      for (const [key, color] of Object.entries({uDeep:'#619b9e',uMid:'#83b9b4',uShallow:'#b3d8c9'})) {
        const c = new THREE.Color(color);
        water[key].value.set(c.r, c.g, c.b);
      }
    } else if (!enabled) {
      lighting?.dispose(); lighting = null;
      [map.terrain.castShadow, map.terrain.receiveShadow] = originalFlags;
      for (const [key, value] of Object.entries(oldWater)) water[key].value.copy(value);
    }
    state.enabled = enabled;
  }
  function dispose() {
    if (disposed) return;
    show(false);
    disposed = true;
    lighting?.dispose(); lighting = null;
    group.userData.dispose();
    Object.defineProperties(collision, originalIndex);
    group.removeFromParent();
    button.remove();
    renderer.domElement.removeEventListener('webglcontextlost', dispose);
    group.removeEventListener('removed', dispose);
    state.status = 'disposed'; state.disposals++;
  }
  const button = document.createElement('button');
  button.dataset.warmcoast53 = '';
  button.textContent = 'Warm coast study: enter clearing';
  button.style.cssText = 'position:fixed;top:74px;left:18px;z-index:6;padding:9px;background:#284c50;color:#f4e5cc;border:1px solid #9ab9ae';
  button.onclick = () => {
    if (!enabled) show(true);
    if (state.status !== 'loaded') return;
    window.__world.input.reset({ holdCourse: true });
    window.__world.actions.reset();
    window.__teleport(-380, map.heightAt(-380,460) + 12, 465, Math.PI);
    window.__resume();
  };
  document.body.append(button);
  group.addEventListener('removed', dispose);
  renderer.domElement.addEventListener('webglcontextlost', dispose);
  const ready = group.userData.ready.then(s => {
    if (disposed) return state;
    if (s.status !== 'loaded') { dispose(); state.status = 'fallback'; state.error = s.error; return state; }
    // Move the entire native-scale source inland, not its vertices. Its thin
    // acquired scan boundary must meet land rather than hang above the ocean.
    group.position.z = -20;
    group.updateWorldMatrix(true, true);
    const terrain = map.terrain.clone(false);
    terrain.userData = {};
    terrain.matrixWorld.copy(map.terrain.matrixWorld);
    const index = createCollision({ terrain, sources: [marks.group, rocks.mesh,
      ...(map.coast ? [map.coast.group] : []), group] });
    state.registeredTriangles = index.triCount - originalIndex.triCount.get();
    if (state.registeredTriangles !== 1260423) {
      dispose(); state.status = 'fallback'; state.error = 'Complete scan collision registration required'; return state;
    }
    activeIndex = Object.getOwnPropertyDescriptors(index);
    state.source = s;
    state.status = 'loaded';
    show(true);
    return state;
  });
  return { group, state, ready, show, dispose };
}
