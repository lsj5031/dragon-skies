import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createCollision } from './collision.js';
import { disposeBoulders } from './coastal-boulders.js';

// Dev-only local substitution, not a visibility or camera clearance solver.
export function createCoherentFamily({ terrain }) {
  const group = new THREE.Group();
  group.name = 'coherent-family';
  group.visible = false;
  const state = { status: 'loading', family: 'Kenney Nature Kit 2.1 CC0',
    context: { x: 22, z: 594, radius: 48 }, placements: [], selected: [] };
  const sources = new THREE.Group(), controller = new AbortController();
  const undo = [];
  let disposed = false, canvas, timer;
  const dispose = () => {
    if (disposed) { state.status = 'disposed'; return; }
    disposed = true;
    controller.abort();
    clearTimeout(timer);
    for (const restore of undo.reverse()) restore();
    disposeBoulders(sources);
    sources.clear();
    group.clear();
    group.visible = false;
    state.status = 'disposed';
    canvas?.removeEventListener('webglcontextlost', dispose);
    group.removeEventListener('removed', dispose);
  };
  group.addEventListener('removed', dispose);
  const inside = (x, z) => Math.hypot(x - 22, z - 594) <= 48;
  const ready = (async () => {
    try {
      while (!window.__world && !disposed) await new Promise(r => setTimeout(r, 10));
      if (disposed) return state;
      const world = window.__world;
      await world.collision.assetsReady;
      if (disposed) return state;
      timer = setTimeout(() => controller.abort(), 15000);
      const names = ['tree_oak', 'tree_pineRoundA', 'rock_largeA', 'rock_largeD'];
      const models = new Map();
      const loads = names.map(async name => {
        const r = await fetch(`/asset-trial-kit23/models/${name}.glb`, { signal: controller.signal });
        if (!r.ok) throw Error(`Nature Kit HTTP ${r.status}`);
        const model = (await new GLTFLoader().parseAsync(await r.arrayBuffer(), '')).scene;
        if (disposed || controller.signal.aborted) { disposeBoulders(model); throw Error('Cancelled'); }
        sources.add(model);
        models.set(name, model);
      });
      const results = await Promise.allSettled(loads);
      const failure = results.find(r => r.status === 'rejected');
      if (failure) throw failure.reason;
      if (disposed) return state;
      terrain.updateWorldMatrix(true, false);
      const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
      const floor = (x, z) => {
        ray.set(new THREE.Vector3(x, 1000, z), down);
        const hit = ray.intersectObject(terrain)[0];
        if (!hit) throw Error('Missing original terrain');
        return hit.point.y;
      };
      // Irregular flank groups leave the original central approach intact.
      for (const [name, x, z, scale, yaw] of [
        ['tree_oak', 2, 583, 12, .3], ['tree_oak', 39, 575, 14, 1.7],
        ['tree_pineRoundA', 51, 592, 11, 2.2], ['tree_oak', -9, 603, 10, .8],
        ['tree_pineRoundA', 8, 566, 13, 1.1], ['tree_oak', 43, 615, 9, 2.7],
        ['rock_largeA', 12, 590, 7, .3], ['rock_largeD', 35, 582, 9, 1.7],
        ['rock_largeA', 41, 603, 4, 2.4], ['rock_largeD', -1, 587, 5, 2.1],
        ['rock_largeA', 48, 580, 6, .6],
      ]) {
        const object = models.get(name).clone(true);
        object.name = name;
        object.scale.setScalar(scale);
        object.rotation.y = yaw;
        object.position.set(x, 0, z);
        const bounds = new THREE.Box3().setFromObject(object);
        let low = Infinity;
        for (let sx = bounds.min.x; sx <= bounds.max.x + .5; sx += .5)
          for (let sz = bounds.min.z; sz <= bounds.max.z + .5; sz += .5)
            low = Math.min(low, floor(sx, sz));
        object.position.y = low - bounds.min.y - .12;
        group.add(object);
        state.placements.push({ name, x, z, scale, yaw, y: object.position.y });
      }
      const context = [], matrix = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
      world.map.group.updateWorldMatrix(true, true);
      world.map.group.traverse(o => {
        if (!o.isInstancedMesh || !['forest', 'outcrops', 'csmForestBatch'].includes(o.name)) return;
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, matrix);
          const original = matrix.clone(), position = new THREE.Vector3().setFromMatrixPosition(matrix).applyMatrix4(o.matrixWorld);
          if (inside(position.x, position.z)) {
            o.setMatrixAt(i, zero);
            o.instanceMatrix.needsUpdate = true;
            undo.push(() => { o.setMatrixAt(i, original); o.instanceMatrix.needsUpdate = true; });
            state.selected.push({ name: o.name, index: i, x: position.x, z: position.z });
          } else {
            const proxy = new THREE.Mesh(o.geometry, o.material);
            proxy.matrix.copy(original).premultiply(o.matrixWorld);
            proxy.matrixAutoUpdate = false;
            context.push(proxy);
          }
        }
      });
      const retainedCoast = [];
      for (const object of world.map.coast?.group.children ?? []) {
        const position = object.getWorldPosition(new THREE.Vector3());
        if (inside(position.x, position.z)) {
          const visible = object.visible;
          object.visible = false;
          undo.push(() => { object.visible = visible; });
          state.selected.push({ name: 'coast-rock', x: position.x, z: position.z });
        } else retainedCoast.push(object);
      }
      const original = Object.getOwnPropertyDescriptors(world.collision);
      undo.push(() => Object.defineProperties(world.collision, original));
      const proxy = terrain.clone(false);
      proxy.userData = {};
      proxy.matrixWorld.copy(terrain.matrixWorld);
      const retained = [world.marks.group, world.rocks.mesh, ...retainedCoast, ...context];
      group.updateWorldMatrix(true, true);
      const base = createCollision({ terrain: proxy, sources: retained });
      const index = createCollision({ terrain: proxy, sources: [...retained, group] });
      Object.defineProperties(world.collision, Object.getOwnPropertyDescriptors(index));
      state.registeredTriangles = index.triCount - base.triCount;
      state.contextInstances = context.length;
      state.models = names;
      canvas = window.__three.renderer.domElement;
      canvas.addEventListener('webglcontextlost', dispose);
      state.status = 'loaded';
      group.visible = true;
    } catch (error) {
      if (!disposed) { dispose(); state.status = 'fallback'; state.error = error.message; }
    } finally { clearTimeout(timer); }
    return state;
  })();
  group.userData = { state, ready, dispose };
  return group;
}
