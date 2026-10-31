import * as THREE from 'three';
import { createCoastalVegetation } from './coastal-vegetation.js';
import { createCoastalBoulders } from './coastal-boulders.js';
import { createGroundMaterialBlend } from './ground-material-blend.js';

// One naturally bare coast patch. Never compact or edit release objects.
export function createOpenCoastHabitat({ heightAt, terrain }) {
  const group = new THREE.Group();
  group.name = 'open-coast-habitat';
  group.visible = false;
  const state = { status: 'loading', center: [-380, 480] };
  const tree = createCoastalVegetation({ heightAt, mature: true, vignette: true,
    vignettePlacement: [-380, 480, 1, 0.3] });
  const rocks = createCoastalBoulders({ heightAt,
    placements: [[-371, 466, 8, 0.8], [-393, 473, 5, -0.6]] });
  group.add(tree, rocks.group);
  let ground, disposed = false, rocksDisposed = false, canvas;
  const releaseRocks = () => {
    if (!rocksDisposed && rocks.state.status !== 'loading') {
      rocksDisposed = true;
      rocks.dispose();
    }
  };
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    tree.userData.dispose();
    ground?.dispose();
    releaseRocks();
    group.visible = false;
    state.status = 'disposed';
    group.removeEventListener('removed', dispose);
    canvas?.removeEventListener('webglcontextlost', dispose);
  };
  group.addEventListener('removed', dispose);
  const ready = (async () => {
    try {
      await Promise.all([tree.userData.ready, rocks.ready]);
      if (disposed) { releaseRocks(); return state; }
      if (tree.userData.state.status !== 'loaded' || rocks.state.status !== 'loaded')
        throw Error('Complete habitat asset unavailable');
      while (!window.__world && !disposed) await new Promise(r => setTimeout(r, 10));
      if (disposed) return state;
      ground = createGroundMaterialBlend(terrain, 'grass001',
        [[-380, 480], [-371, 466], [-393, 473], [-380, 480]]);
      await ground.ready;
      if (disposed) return state;
      if (ground.state.status !== 'loaded') throw Error('Habitat ground unavailable');
      await tree.userData.register({ ...window.__world, extraSolids: [rocks.group] });
      if (disposed) return state;
      rocks.group.visible = true;
      canvas = window.__three.renderer.domElement;
      canvas.addEventListener('webglcontextlost', dispose);
      state.status = 'loaded';
      group.visible = true;
    } catch (error) {
      if (!disposed) {
        dispose();
        state.status = 'fallback';
        state.error = error.message;
      }
    }
    return state;
  })();
  group.userData = { state, ready, dispose, tree, rocks, get ground() { return ground; } };
  return group;
}
