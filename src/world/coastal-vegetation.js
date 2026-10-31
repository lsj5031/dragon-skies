import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createCollision } from './collision.js';

const sourceFiles = [
  new URL('./assets/pine_sapling_small/pine_sapling_small_1k.gltf', import.meta.url).href,
  new URL('./assets/pine_sapling_small/pine_sapling_small.bin', import.meta.url).href,
  new URL('./assets/pine_sapling_small/textures/pine_sapling_small_bark_nor_gl_1k.jpg', import.meta.url).href,
  new URL('./assets/pine_sapling_small/textures/pine_sapling_small_bark_diff_1k.jpg', import.meta.url).href,
  new URL('./assets/pine_sapling_small/textures/pine_sapling_small_bark_arm_1k.jpg', import.meta.url).href,
  new URL('./assets/pine_sapling_small/textures/pine_sapling_small_twig_nor_gl_1k.jpg', import.meta.url).href,
  new URL('./assets/pine_sapling_small/textures/pine_sapling_small_twig_diff_1k.jpg', import.meta.url).href,
  new URL('./assets/pine_sapling_small/textures/pine_sapling_small_twig_arm_1k.jpg', import.meta.url).href,
];
const lodFiles = [
  new URL('./assets/pine_sapling_small/pine_sapling_small_lod.gltf', import.meta.url).href,
  new URL('./assets/pine_sapling_small/pine_sapling_small_lod.bin', import.meta.url).href,
  ...sourceFiles.slice(2),
];
const matureFiles = [
  new URL('./assets/fir_tree_01/fir_tree_01_c_lod.gltf', import.meta.url).href,
  new URL('./assets/fir_tree_01/fir_tree_01_c_lod.bin', import.meta.url).href,
  new URL('./assets/fir_tree_01/textures/fir_tree_01_bark_nor_gl_1k.jpg', import.meta.url).href,
  new URL('./assets/fir_tree_01/textures/fir_tree_01_bark_diff_1k.jpg', import.meta.url).href,
  new URL('./assets/fir_tree_01/textures/fir_tree_01_bark_arm_1k.jpg', import.meta.url).href,
  new URL('./assets/fir_tree_01/textures/fir_tree_01_twig_nor_gl_1k.jpg', import.meta.url).href,
  new URL('./assets/fir_tree_01/textures/fir_tree_01_twig_diff_1k.jpg', import.meta.url).href,
  new URL('./assets/fir_tree_01/textures/fir_tree_01_twig_arm_1k.jpg', import.meta.url).href,
];

function release(root) {
  const resources = new Set();
  root.traverse(o => {
    if (o.geometry) resources.add(o.geometry);
    for (const m of [o.material].flat().filter(Boolean)) {
      resources.add(m);
      for (const v of Object.values(m)) if (v?.isTexture) resources.add(v);
    }
  });
  for (const resource of resources) resource.dispose();
}

// Dev-only sample. Only the exact mature trunk is solid, never branch cards,
// foliage or a crown/footprint proxy. Saplings retain their original policy.
export function createCoastalVegetation({ heightAt, timeoutMs = 5000, useOriginal = false, mature = false }) {
  const files = mature ? matureFiles : useOriginal ? sourceFiles : lodFiles;
  const group = new THREE.Group();
  group.name = 'coastal-vegetation-trial';
  group.visible = !mature;
  const state = { status: 'loading', geometry: mature ? 'mature-simplified' : useOriginal ? 'source' : 'simplified', placements: [], collision: 'unchanged, trees excluded by existing collision policy' };
  const controller = new AbortController();
  let cancelled = false, source;
  let unregister;
  const register = async ({ collision, marks, rocks, map }) => {
    await collision.assetsReady;
    if (!mature || state.status !== 'loaded' || unregister) return;
    const trunks = [];
    group.updateMatrixWorld(true);
    group.traverse(o => {
      if (o.isMesh && o.material?.name === 'fir_tree_01_trunk_c') trunks.push(o);
    });
    if (trunks.length !== 1) throw new Error('Expected exactly one authored mature trunk');
    // The existing index is immutable. Rebuild via its public factory rather
    // than patching private buckets or introducing a second resolver. Keep the
    // shared object identity held by flight/camera; only lifecycle resets its
    // pose history. Clone just the terrain node to avoid rebaking async coast.
    const terrain = map.terrain.clone(false);
    terrain.userData = {};
    terrain.matrixWorld.copy(map.terrain.matrixWorld);
    const sources = [marks.group, rocks.mesh, ...(map.coast ? [map.coast.group] : [])];
    const rebuild = owned => {
      const index = createCollision({ sources: [...sources, ...owned], terrain });
      Object.defineProperties(collision, Object.getOwnPropertyDescriptors(index));
    };
    const before = collision.triCount, start = performance.now();
    rebuild(trunks);
    state.collision = { policy: 'exact rendered trunk; branches and foliage passable',
      triangles: collision.triCount - before, recordBytes: (collision.triCount - before) * 16 * 8,
      indexBuildMs: performance.now() - start, totalTriangles: collision.triCount,
      cells: collision.cellCount, components: collision.componentCount };
    unregister = () => { rebuild([]); unregister = null; };
    group.visible = true;
  };
  const dispose = () => {
    if (state.status === 'disposed') return;
    cancelled = true;
    controller.abort();
    unregister?.();
    if (source) release(source);
    source = null;
    group.clear();
    state.status = 'disposed';
  };
  const ready = (async () => {
    const urls = [];
    let timer;
    try {
      const load = async () => {
        try {
          const buffers = await Promise.all(files.map(async url => {
            const response = await fetch(url, { signal: controller.signal });
            if (!response.ok) throw new Error(`Vegetation HTTP ${response.status}`);
            return response.arrayBuffer();
          }));
          if (cancelled) throw new Error('Vegetation load cancelled');
          const json = JSON.parse(new TextDecoder().decode(buffers[0]));
          buffers.slice(1).forEach((buffer, i) => urls.push(URL.createObjectURL(
            new Blob([buffer], { type: i === 0 ? 'application/octet-stream' : 'image/jpeg' }))));
          json.buffers[0].uri = urls[0];
          json.images.forEach((image, i) => { image.uri = urls[i + 1]; });
          const gltf = await new GLTFLoader().parseAsync(JSON.stringify(json), '');
          if (cancelled) { release(gltf.scene); throw new Error('Vegetation decode cancelled'); }
          return gltf.scene;
        } finally {
          urls.forEach(url => URL.revokeObjectURL(url));
        }
      };
      source = await Promise.race([load(), new Promise((_, reject) => {
        timer = setTimeout(() => {
          cancelled = true;
          controller.abort();
          reject(new Error(`Vegetation load timed out after ${timeoutMs}ms`));
        }, timeoutMs);
      })]);
      // Y-up, meter-scale source. Remove only the supplier's display offsets.
      // Separate native mature sample, or the unchanged earlier young growth.
      const placements = mature ? [[26, 588, 1, 0.3]] : [
        [32.8, 598.8, 1.00, 0.3],
        [31.3, 597.3, 0.90, 1.7],
        [30.7, 595.7, 1.08, 3.4],
        [29.2, 596.5, 0.85, 5.0],
      ];
      const variants = source.children;
      for (const [i, [x, z, scale, yaw]] of placements.entries()) {
        const tree = variants[i % variants.length].clone(true);
        tree.position.set(0, 0, 0);
        tree.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(tree);
        const height = bounds.max.y - bounds.min.y;
        const wrapper = new THREE.Group();
        // Bury 2 cm of trunk below the sampled surface, no disk or added ground.
        wrapper.position.set(x, heightAt(x, z) - 0.02, z);
        wrapper.rotation.y = yaw;
        wrapper.scale.setScalar(scale);
        tree.position.y = -bounds.min.y;
        wrapper.add(tree);
        tree.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        group.add(wrapper);
        state.placements.push({ variant: tree.name, position: wrapper.position.toArray(), nativeHeight: height, scale, yaw, height: height * scale, baseInset: 0.02 });
      }
      state.status = 'loaded';
    } catch (error) {
      cancelled = true;
      controller.abort();
      if (state.status !== 'disposed') {
        if (source) release(source);
        source = null;
        group.clear();
        state.status = 'fallback';
        state.error = error.message;
      }
    } finally {
      clearTimeout(timer);
    }
    return state;
  })();
  group.userData = { state, ready, register, dispose };
  return group;
}
