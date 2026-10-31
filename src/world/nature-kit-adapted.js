import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createCollision } from './collision.js';
import { disposeBoulders } from './coastal-boulders.js';

// A separate opt-in study: kit23's rejected native-scale study stays intact.
export function createNatureKitAdapted({ heightAt }) {
  const group = new THREE.Group();
  group.name = 'nature-kit-adapted';
  group.visible = false;
  const scale = 12, x = -420, z = 420;
  const state = { status: 'loading', source: 'Kenney Nature Kit 2.1', scale,
    adaptation: 'uniform scale; terrain-buried stepped cliff supports', origin: [x, heightAt(x, z), z] };
  const sources = new Map(), controller = new AbortController();
  let disposed = false, restore, canvas;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    controller.abort();
    restore?.();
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
      while (!window.__world && !disposed) await new Promise(r => setTimeout(r, 10));
      if (disposed) return state;
      await window.__world.collision.assetsReady;
      if (disposed) return state;
      timer = setTimeout(() => controller.abort(), 5000);
      const names = ['ground_grass', 'cliff_block_rock', 'cliff_blockSlope_rock',
        'tree_oak', 'tree_pineRoundA', 'rock_largeA', 'rock_largeD'];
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
      const add = (name, dx, y, dz, yaw = 0) => {
        const object = sources.get(name).clone(true);
        object.name = name;
        object.scale.setScalar(scale);
        object.position.set(x + dx, y, z + dz);
        object.rotation.y = yaw;
        group.add(object);
        return object;
      };
      const terraces = [];
      // Three small grass crowns on a naturally gentle inland shoulder.
      // Cliff volumes are mostly buried; rounded matching talus breaks their
      // outside silhouette. No continuous pad crosses the steep shoreline.
      for (const [dx, dz] of [[-12, -6], [0, -6], [12, -6]]) {
        const samples = [-6, 0, 6].flatMap(a => [-6, 0, 6].map(b => heightAt(x + dx + a, z + dz + b)));
        const low = Math.min(...samples), high = Math.max(...samples);
        const top = high + .2;
        const layers = Math.max(1, Math.ceil((top - low + .5) / scale));
        for (let layer = 0; layer < layers; layer++)
          add(dx === 0 ? 'cliff_block_rock' : 'cliff_blockSlope_rock',
            dx, top - .95 * scale - layer * scale, dz);
        add('ground_grass', dx, top + .05 * scale + .025, dz);
        terraces.push({ dx, dz, top, low, high, layers, bottom: top - layers * scale });
      }
      // Mature trees flank a dragon-width open approach. Only two use the
      // small raised crowns; the remaining roots are buried in native ground.
      const root = (dx, dz) => terraces.find(t => t.dx === dx && t.dz === dz).top + .05 * scale + .025;
      add('tree_oak', -12, root(-12, -6), -6, .2);
      add('tree_pineRoundA', 12, root(12, -6), -6, 1.2);
      for (const [dx, dz, yaw] of [[-23, -20, 1.4], [22, -22, .6], [-27, 5, .8], [27, 4, 2.5]])
        add(dx < 0 ? 'tree_oak' : 'tree_pineRoundA', dx,
          heightAt(x + dx, z + dz) + .05 * scale - .4, dz, yaw);
      for (const [dx, dz, yaw] of [[-19, -7, .2], [18, -8, 1.2], [-12, 2, .7],
        [12, 2, 2.1], [-4, -15, .4], [7, -16, 1.6], [-29, -7, 2.3], [29, -9, .9]])
        add('rock_largeD', dx, heightAt(x + dx, z + dz) + .05 * scale - 1.4, dz, yaw);
      for (const [dx, dz] of [[-21, 10], [23, 10], [-32, -17], [30, -23], [-7, 5], [8, 6]])
        add('rock_largeA', dx, heightAt(x + dx, z + dz) + .05 * scale - .3, dz, .5);
      state.instances = group.children.length;
      state.models = names;
      state.terraces = terraces;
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
