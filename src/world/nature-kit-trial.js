import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createCollision } from './collision.js';
import { disposeBoulders } from './coastal-boulders.js';

// Native-scale, original-color modular kit study. Release objects stay intact.
export function createNatureKitTrial({ heightAt }) {
  const group = new THREE.Group();
  group.name = 'nature-kit-trial';
  group.visible = false;
  const state = { status: 'loading', source: 'Kenney Nature Kit', scale: 1 };
  const controller = new AbortController();
  let disposed = false, restore, canvas;
  const sources = new Map();
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    controller.abort();
    restore?.();
    // Clones share source resources; dispose each resource only once.
    const owned = new THREE.Group();
    for (const source of sources.values()) owned.add(source);
    disposeBoulders(owned);
    group.clear();
    group.visible = false;
    state.status = 'disposed';
    canvas?.removeEventListener('webglcontextlost', dispose);
    group.removeEventListener('removed', dispose);
  };
  group.addEventListener('removed', dispose);
  const ready = (async () => {
    let timer;
    try {
      // Optional work must not compete with the release coast's timed load.
      while (!window.__world && !disposed) await new Promise(r => setTimeout(r, 10));
      if (disposed) return state;
      await window.__world.collision.assetsReady;
      if (disposed) return state;
      timer = setTimeout(() => controller.abort(), 5000);
      const names = ['ground_grass', 'ground_pathStraight', 'cliff_block_rock',
        'tree_oak_fall', 'tree_pineRoundA', 'rock_largeA', 'rock_largeD'];
      const downloads = names.map(async name => {
        const response = await fetch(`/asset-trial-kit23/models/${name}.glb`, { signal: controller.signal });
        if (!response.ok) throw Error(`Nature kit HTTP ${response.status}`);
        const source = (await new GLTFLoader().parseAsync(await response.arrayBuffer(), '')).scene;
        if (disposed || controller.signal.aborted) {
          disposeBoulders(source);
          throw Error('Nature kit load expired');
        }
        sources.set(name, source);
      });
      try { await Promise.all(downloads); }
      catch (error) {
        controller.abort();
        await Promise.allSettled(downloads);
        throw error;
      }
      clearTimeout(timer);
      const x = -380, z = 480, floor = heightAt(x, z) + 1;
      const add = (name, dx, dy, dz, yaw = 0) => {
        const object = sources.get(name).clone(true);
        object.name = name;
        object.position.set(x + dx, floor + dy, z + dz);
        object.rotation.y = yaw;
        group.add(object);
      };
      // Matching ground and solid cliff modules, not a texture/terrain rewrite.
      for (let ix = -12; ix <= 12; ix++) for (let iz = -9; iz <= 9; iz++) {
        if ((ix / 13) ** 2 + (iz / 10) ** 2 > 1) continue;
        // Path meshes descend 0.05m. Keep the support's top below their
        // lowest face instead of stacking coplanar grass/rock surfaces.
        add('cliff_block_rock', ix, -1.06, iz);
        add(Math.abs(ix) <= 1 ? 'ground_pathStraight' : 'ground_grass', ix, 0, iz);
      }
      for (const [dx, dz, yaw] of [[-8, -4, .2], [-7, 2, 1.4], [-5, -7, 2.2],
        [7, -5, .6], [9, 1, 2.5], [6, 6, 1.2], [-9, 5, .8]]) {
        add('tree_oak_fall', dx, 0, dz, yaw);
        add('tree_pineRoundA', dx + 1, 0, dz + 1, yaw);
        add('rock_largeA', dx - 1, 0, dz, yaw);
      }
      for (const [dx, dz] of [[-10, -2], [10, -2], [-4, 8], [4, -8]])
        add('rock_largeD', dx, 0, dz);
      state.instances = group.children.length;
      state.models = names;
      state.origin = [x, floor, z];
      const { collision, map, marks, rocks } = window.__world;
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
      rebuild([group]);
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
    } finally { clearTimeout(timer); }
    return state;
  })();
  group.userData = { state, ready, dispose };
  return group;
}
