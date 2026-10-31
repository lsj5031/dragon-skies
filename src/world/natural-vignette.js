import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createCoastalVegetation } from './coastal-vegetation.js';
import { disposeBoulders } from './coastal-boulders.js';
import { createCollision } from './collision.js';

// Local study only. Authored geometry and texture bytes are never rewritten.
export function createNaturalVignette({ heightAt, terrain }) {
  const group = new THREE.Group();
  group.name = 'natural-vignette';
  group.visible = false;
  const state = { status: 'loading', solidPolicy: 'complete trunks, branches and rocks; alpha foliage passable',
    groundPolicy: 'unchanged original continuous terrain', placements: [] };
  let tree, plants;
  const controller = new AbortController(), owned = new THREE.Group();
  let disposed = false, restore, canvas, timer;
  const dispose = () => {
    if (disposed) { state.status = 'disposed'; return; }
    disposed = true;
    clearTimeout(timer);
    controller.abort();
    restore?.();
    tree?.userData.dispose();
    plants?.userData.dispose();
    disposeBoulders(owned);
    owned.clear();
    group.clear();
    group.visible = false;
    state.status = 'disposed';
    group.removeEventListener('removed', dispose);
    canvas?.removeEventListener('webglcontextlost', dispose);
  };
  group.addEventListener('removed', dispose);
  const loadRock = async () => {
    const files = [
      new URL('./assets/namaqualand_boulder_02/namaqualand_boulder_02_2k.gltf', import.meta.url).href,
      new URL('./assets/namaqualand_boulder_02/namaqualand_boulder_02.bin', import.meta.url).href,
      new URL('./assets/namaqualand_boulder_02/textures/namaqualand_boulder_02_nor_gl_2k.jpg', import.meta.url).href,
      new URL('./assets/namaqualand_boulder_02/textures/namaqualand_boulder_02_diff_2k.jpg', import.meta.url).href,
      new URL('./assets/namaqualand_boulder_02/textures/namaqualand_boulder_02_arm_2k.jpg', import.meta.url).href,
    ];
    const response = await fetch(files[0], { signal: controller.signal });
    if (!response.ok) throw Error(`Boulder HTTP ${response.status}`);
    const json = await response.json(), urls = [];
    try {
      for (const [i, entry] of [...json.buffers, ...json.images].entries()) {
        const r = await fetch(files[i + 1], { signal: controller.signal });
        if (!r.ok) throw Error(`Boulder dependency HTTP ${r.status}`);
        const url = URL.createObjectURL(await r.blob());
        urls.push(url); entry.uri = url;
      }
      const source = (await new GLTFLoader().parseAsync(JSON.stringify(json), '')).scene;
      if (disposed || controller.signal.aborted) { disposeBoulders(source); throw Error('Boulder decode cancelled'); }
      owned.add(source);
      return source;
    } finally { urls.forEach(url => URL.revokeObjectURL(url)); }
  };
  const ready = (async () => {
    try {
      // Do not race the source loaders' unchanged five-second deadline against
      // the base world's initial asset bake and shader compilation.
      while (!window.__world && !disposed) await new Promise(r => setTimeout(r, 10));
      if (disposed) return state;
      const world = window.__world;
      await world.collision.assetsReady;
      if (disposed) return state;
      tree = createCoastalVegetation({ heightAt, mature: true, vignette: true });
      plants = createCoastalVegetation({ heightAt, useOriginal: true });
      group.add(tree, plants);
      timer = setTimeout(() => controller.abort(), 15000);
      const loads = [tree.userData.ready, plants.userData.ready, loadRock()];
      const results = await Promise.allSettled(loads);
      if (disposed) return state;
      const failure = results.find(r => r.status === 'rejected');
      if (failure) throw failure.reason;
      const [treeState, plantState, source] = results.map(r => r.value);
      if (treeState.status !== 'loaded' || plantState.status !== 'loaded')
        throw Error(`Authored vegetation unavailable: ${JSON.stringify({ treeState, plantState })}`);
      const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
      terrain.updateWorldMatrix(true, false);
      const floor = (x, z) => {
        ray.set(new THREE.Vector3(x, 1000, z), down);
        const hit = ray.intersectObject(terrain, false)[0];
        if (!hit) throw Error('Missing original terrain support');
        return hit.point.y;
      };
      // Ground every original scan rim over its full transformed footprint.
      for (const [x, z, scale, yaw] of [[13, 590, 7, .3], [38, 578, 9, 1.7], [40, 601, 4, 2.4]]) {
        const rock = source.clone(true);
        rock.scale.setScalar(scale); rock.rotation.y = yaw; rock.position.set(x, 0, z);
        const bounds = new THREE.Box3().setFromObject(rock);
        let low = Infinity;
        for (let sx = bounds.min.x; sx <= bounds.max.x + .5; sx += .5)
          for (let sz = bounds.min.z; sz <= bounds.max.z + .5; sz += .5)
            low = Math.min(low, floor(sx, sz));
        rock.position.y = low - .046 * scale - .15;
        group.add(rock);
        state.placements.push({ x, z, scale, yaw, baseY: rock.position.y, floor: low, rimBurial: .15 });
      }
      // Root support uses actual rendered terrain, not the analytic approximation.
      for (const vegetation of [tree, plants]) for (const wrapper of vegetation.children) {
        wrapper.position.y = floor(wrapper.position.x, wrapper.position.z) - .02;
      }
      const solids = [];
      group.updateWorldMatrix(true, true);
      group.traverse(o => {
        if (o.isMesh && !/leaves|twig/.test(o.material?.name ?? '')) solids.push(o);
      });
      const originalIndex = Object.getOwnPropertyDescriptors(world.collision);
      // Collision accepts ordinary meshes, not instance matrices. Reuse the
      // original geometry through non-rendered nodes; never edit release buffers.
      const contextSolids = [];
      world.map.group.updateWorldMatrix(true, true);
      world.map.group.traverseVisible(o => {
        if (!o.isInstancedMesh || !['forest', 'outcrops', 'csmForestBatch'].includes(o.name)) return;
        for (let i = 0; i < o.count; i++) {
          const proxy = new THREE.Mesh(o.geometry, o.material);
          o.getMatrixAt(i, proxy.matrix);
          proxy.matrix.premultiply(o.matrixWorld);
          proxy.matrixAutoUpdate = false;
          contextSolids.push(proxy);
        }
      });
      const proxyTerrain = terrain.clone(false);
      proxyTerrain.userData = {};
      proxyTerrain.matrixWorld.copy(terrain.matrixWorld);
      const retained = [world.marks.group, world.rocks.mesh,
        ...(world.map.coast ? [world.map.coast.group] : []), ...contextSolids];
      const base = createCollision({ terrain: proxyTerrain, sources: retained });
      const index = createCollision({ terrain: proxyTerrain, sources: [...retained, ...solids] });
      restore = () => {
        Object.defineProperties(world.collision, originalIndex);
      };
      Object.defineProperties(world.collision, Object.getOwnPropertyDescriptors(index));
      tree.visible = plants.visible = true;
      state.solidMeshes = solids.length;
      state.totalCollisionTriangles = index.triCount;
      state.registeredSolidTriangles = index.triCount - base.triCount;
      state.contextInstances = contextSolids.length;
      state.contextCollisionTriangles = base.triCount;
      state.hidden = [];
      state.treeInstances = tree.children.length + plants.children.length;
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
