import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createCollision } from './collision.js';
import { disposeBoulders } from './coastal-boulders.js';

// Acquired complete authored landform, not a generated ground/material patch.
export function createLandformTrial({ heightAt }) {
  const group = new THREE.Group();
  group.name = 'authored-landform-trial';
  group.visible = false;
  const state = { status: 'loading', source: 'coast_rocks_02', scale: 1 };
  const controller = new AbortController(), blobs = [];
  let disposed = false, source, restore, canvas;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    controller.abort();
    restore?.();
    if (source) disposeBoulders(source);
    group.clear();
    group.visible = false;
    state.status = 'disposed';
    canvas?.removeEventListener('webglcontextlost', dispose);
    group.removeEventListener('removed', dispose);
  };
  group.addEventListener('removed', dispose);
  const ready = (async () => {
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const base = '/asset-trial-env1/coast_rocks_02/';
      const json = await fetch(base + 'coast_rocks_02_2k.gltf', { signal: controller.signal })
        .then(r => { if (!r.ok) throw Error(`Landform HTTP ${r.status}`); return r.json(); });
      const entries = [...json.buffers, ...json.images];
      const downloads = entries.map(async entry => {
        const response = await fetch(base + entry.uri, { signal: controller.signal });
        if (!response.ok) throw Error(`Landform HTTP ${response.status}`);
        const blob = URL.createObjectURL(await response.blob());
        blobs.push(blob);
        entry.uri = blob;
      });
      try {
        await Promise.all(downloads);
      } catch (error) {
        controller.abort();
        await Promise.allSettled(downloads);
        throw error;
      }
      source = (await new GLTFLoader().parseAsync(JSON.stringify(json), '')).scene;
      if (disposed || controller.signal.aborted) {
        disposeBoulders(source);
        source = null;
        throw Error('Landform load expired');
      }
      clearTimeout(timer);
      // Preserve the source mesh, UVs, materials and its matching texture set.
      source.position.set(-380, heightAt(-380, 480), 480);
      group.add(source);
      while (!window.__world && !disposed) await new Promise(r => setTimeout(r, 10));
      if (disposed) return state;
      const { collision, map, marks, rocks } = window.__world;
      await collision.assetsReady;
      if (disposed) return state;
      const terrain = map.terrain.clone(false);
      terrain.userData = {};
      terrain.matrixWorld.copy(map.terrain.matrixWorld);
      const release = [marks.group, rocks.mesh, ...(map.coast ? [map.coast.group] : [])];
      const rebuild = owned => {
        const index = createCollision({ terrain, sources: [...release, ...owned] });
        Object.defineProperties(collision, Object.getOwnPropertyDescriptors(index));
      };
      group.updateWorldMatrix(true, true);
      const before = collision.triCount;
      rebuild([source]);
      restore = () => rebuild([]);
      state.collisionTriangles = collision.triCount - before;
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
    } finally {
      clearTimeout(timer);
      blobs.forEach(url => URL.revokeObjectURL(url));
    }
    return state;
  })();
  group.userData = { state, ready, dispose };
  return group;
}
