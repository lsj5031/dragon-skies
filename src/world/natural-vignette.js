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
    groundTileMeters: 1.4, placements: [] };
  let tree, plants;
  const controller = new AbortController(), owned = new THREE.Group(), textures = new Set();
  let disposed = false, restore, material, groundGeometry, canvas, timer;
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
    for (const texture of textures) texture.dispose();
    textures.clear();
    material?.dispose();
    groundGeometry?.dispose();
    group.clear();
    group.visible = false;
    state.status = 'disposed';
    group.removeEventListener('removed', dispose);
    canvas?.removeEventListener('webglcontextlost', dispose);
  };
  group.addEventListener('removed', dispose);
  const texture = async channel => {
    const response = await fetch(`/ground-trial/grass001/grass001_${channel}_1k.${channel === 'arm' ? 'png' : 'jpg'}`,
      { signal: controller.signal });
    if (!response.ok) throw Error(`Grass001 HTTP ${response.status}`);
    const url = URL.createObjectURL(await response.blob());
    try {
      const t = await new THREE.TextureLoader().loadAsync(url);
      if (disposed || controller.signal.aborted) { t.dispose(); throw Error('Ground load cancelled'); }
      textures.add(t);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8;
      t.colorSpace = channel === 'diff' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      return t;
    } finally { URL.revokeObjectURL(url); }
  };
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
      const loads = [tree.userData.ready, plants.userData.ready, loadRock(),
        texture('diff'), texture('nor_gl'), texture('arm')];
      const results = await Promise.allSettled(loads);
      if (disposed) return state;
      const failure = results.find(r => r.status === 'rejected');
      if (failure) throw failure.reason;
      const [treeState, plantState, source, map, normalMap, arm] = results.map(r => r.value);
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
      const originalMaterial = terrain.material, originalGeometry = terrain.geometry;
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
      material = new THREE.MeshStandardMaterial({ map, normalMap, aoMap: arm,
        roughnessMap: arm, metalnessMap: arm, roughness: 1, metalness: 0 });
      material.name = 'Grass001 original PBR on original terrain';
      // Reuse the exact terrain triangles. Only a small study patch gets the
      // source physical material; the distant map keeps its original material.
      groundGeometry = originalGeometry.clone();
      const p = groundGeometry.attributes.position, uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) {
        uv[i * 2] = p.getX(i) / state.groundTileMeters;
        uv[i * 2 + 1] = -p.getZ(i) / state.groundTileMeters;
      }
      groundGeometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      groundGeometry.clearGroups();
      const indices = groundGeometry.index;
      const n = indices?.count ?? p.count;
      let start = 0, previous;
      for (let i = 0; i < n; i += 3) {
        let x = 0, z = 0;
        for (let j = 0; j < 3; j++) {
          const vi = indices ? indices.getX(i + j) : i + j;
          x += p.getX(vi) / 3; z += p.getZ(vi) / 3;
        }
        const slot = Math.hypot(x - 25, z - 597) <= 26 ? 1 : 0;
        if (previous !== undefined && slot !== previous) {
          groundGeometry.addGroup(start, i - start, previous); start = i;
        }
        previous = slot;
      }
      groundGeometry.addGroup(start, n - start, previous);
      restore = () => {
        Object.defineProperties(world.collision, originalIndex);
        terrain.material = originalMaterial;
        terrain.geometry = originalGeometry;
      };
      Object.defineProperties(world.collision, Object.getOwnPropertyDescriptors(index));
      terrain.geometry = groundGeometry;
      terrain.material = [originalMaterial, material];
      tree.visible = plants.visible = true;
      state.solidMeshes = solids.length;
      state.totalCollisionTriangles = index.triCount;
      state.registeredSolidTriangles = index.triCount - base.triCount;
      state.contextInstances = contextSolids.length;
      state.contextCollisionTriangles = base.triCount;
      state.hidden = [];
      state.groundPatch = { center: [25, 597], radius: 26, topology: 'unchanged original triangles' };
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
