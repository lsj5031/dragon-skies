import * as THREE from 'three';
import { createCoastalVegetation } from './coastal-vegetation.js';
import { createGroundMaterialBlend } from './ground-material-blend.js';

// One existing coast cluster, with its release rocks and forest left intact.
// A failed component restores the entire optional composition, not a carpet.
export function createCoastalVignette({ heightAt, terrain }) {
  const group = new THREE.Group();
  group.name = 'coastal-vignette-trial';
  group.visible = false;
  const tree = createCoastalVegetation({ heightAt, mature: true, vignette: true });
  group.add(tree);
  const state = { status: 'loading' };
  let ground, disposed = false, canvas;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    ground?.dispose();
    tree.userData.dispose();
    group.visible = false;
    state.status = 'disposed';
    group.removeEventListener('removed', dispose);
    canvas?.removeEventListener('webglcontextlost', dispose);
  };
  group.addEventListener('removed', dispose);
  const ready = (async () => {
    try {
      await tree.userData.ready;
      if (disposed) return state;
      if (tree.userData.state.status !== 'loaded') throw new Error('Vignette tree unavailable');
      while (!window.__world && !disposed) await new Promise(resolve => setTimeout(resolve, 10));
      if (disposed) return state;
      ground = createGroundMaterialBlend(terrain, 'grass001');
      await ground.ready;
      if (disposed) return state;
      if (ground.state.status !== 'loaded') throw new Error('Vignette grass unavailable');
      await tree.userData.register(window.__world);
      if (disposed) return state;
      canvas = window.__three.renderer.domElement;
      canvas.addEventListener('webglcontextlost', dispose);
      state.status = 'loaded';
      group.visible = true;
    } catch (error) {
      if (!disposed) {
        ground?.dispose();
        tree.userData.dispose();
        state.status = 'fallback';
        state.error = error.message;
      }
    }
    return state;
  })();
  group.userData = { state, ready, dispose, tree, get ground() { return ground; } };
  return group;
}
