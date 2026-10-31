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
const broadleafFiles = [
  new URL('./assets/jacaranda_tree/jacaranda_tree_1k.gltf', import.meta.url).href,
  new URL('./assets/jacaranda_tree/jacaranda_tree.bin', import.meta.url).href,
  new URL('./assets/jacaranda_tree/textures/jacaranda_tree_branches_nor_gl_1k.jpg', import.meta.url).href,
  new URL('./assets/jacaranda_tree/textures/jacaranda_tree_branches_diff_1k.jpg', import.meta.url).href,
  new URL('./assets/jacaranda_tree/textures/jacaranda_tree_branches_arm_1k.jpg', import.meta.url).href,
  new URL('./assets/jacaranda_tree/textures/jacaranda_tree_trunk_nor_gl_1k.jpg', import.meta.url).href,
  new URL('./assets/jacaranda_tree/textures/jacaranda_tree_trunk_diff_1k.jpg', import.meta.url).href,
  new URL('./assets/jacaranda_tree/textures/jacaranda_tree_trunk_arm_1k.jpg', import.meta.url).href,
  new URL('./assets/jacaranda_tree/textures/jacaranda_tree_leaves_nor_gl_1k.jpg', import.meta.url).href,
  new URL('./assets/jacaranda_tree/textures/jacaranda_tree_leaves_diff_1k.jpg', import.meta.url).href,
  new URL('./assets/jacaranda_tree/textures/jacaranda_tree_leaves_arm_1k.jpg', import.meta.url).href,
];
const authorLodFiles = [
  new URL('./assets/jacaranda_tree_author_lod1/jacaranda_tree_author_lod1.gltf', import.meta.url).href,
  new URL('./assets/jacaranda_tree_author_lod1/jacaranda_tree_author_lod1.bin', import.meta.url).href,
  ...broadleafFiles.slice(2),
];
const authorMaterialFiles = [
  ...authorLodFiles,
  new URL('./assets/jacaranda_tree_author_material/jacaranda_tree_leaves_alpha_1k.png', import.meta.url).href,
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
export function createCoastalVegetation({ heightAt, timeoutMs = 5000, useOriginal = false, mature = false, vignette = false, vignettePlacement = [26, 588, 1, 0.3] }) {
  const broadleaf = import.meta.env.DEV && mature && (vignette ||
    new URLSearchParams(location.search).get('canopy') === 'jacaranda');
  const authorLod = broadleaf && new URLSearchParams(location.search).get('jacarandaLOD') === 'author1';
  const authorMaterial = broadleaf && (vignette || new URLSearchParams(location.search).get('jacarandaLOD') === 'author-material');
  const alphaCoverage = !vignette && authorMaterial && new URLSearchParams(location.search).get('jacarandaAA') === 'coverage';
  const files = mature ? matureFiles : useOriginal ? sourceFiles : lodFiles;
  const group = new THREE.Group();
  group.name = 'coastal-vegetation-trial';
  group.visible = !mature;
  const state = { status: 'loading', geometry: mature ? 'mature-simplified' : useOriginal ? 'source' : 'simplified', placements: [], collision: 'unchanged, trees excluded by existing collision policy' };
  if (broadleaf) state.geometry = 'one-native-jacaranda-three-control-firs';
  if (authorLod) state.geometry = 'one-author-lod1-jacaranda-three-control-firs';
  if (authorMaterial) state.geometry = 'one-author-material-jacaranda-three-control-firs';
  if (vignette) state.geometry = 'one-author-material-jacaranda-preserved-release-forest';
  const controller = new AbortController();
  let cancelled = false;
  const sourcesLoaded = [];
  let restoreForest;
  let unregister;
  const register = async ({ collision, marks, rocks, map, extraSolids = [] }) => {
    await collision.assetsReady;
    if (!mature || state.status !== 'loaded' || unregister) return;
    const trunks = [];
    group.updateMatrixWorld(true);
    group.traverse(o => {
      if (o.isMesh && ['fir_tree_01_trunk_c', 'jacaranda_tree_trunk'].includes(o.material?.name)) trunks.push(o);
    });
    if (trunks.length !== (vignette ? 1 : 4)) throw new Error('Unexpected authored mature trunk count');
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
    rebuild([...trunks, ...extraSolids]);
    state.collision = { policy: 'exact rendered trunk; branches and foliage passable',
      triangles: collision.triCount - before, recordBytes: (collision.triCount - before) * 16 * 8,
      indexBuildMs: performance.now() - start, totalTriangles: collision.triCount,
      cells: collision.cellCount, components: collision.componentCount };
    unregister = () => {
      const start = performance.now();
      rebuild([]);
      state.collision.removeMs = performance.now() - start;
      unregister = null;
    };
    // Both normal forest and the already-created dev CSM batches own instance
    // buffers. Compact only this patch, preserving every retained matrix/color.
    const snapshots = [];
    restoreForest = () => {
      for (const { mesh, count, matrices, colors, sphere, box } of snapshots) {
        mesh.instanceMatrix.array.set(matrices);
        if (colors) { mesh.instanceColor.array.set(colors); mesh.instanceColor.needsUpdate = true; }
        mesh.count = count; mesh.instanceMatrix.needsUpdate = true;
        mesh.boundingSphere = sphere; mesh.boundingBox = box;
      }
      restoreForest = null;
    };
    if (!vignette) map.group.traverse(mesh => {
      if (!mesh.isInstancedMesh || !['forest', 'csmForestBatch'].includes(mesh.name)) return;
      const matrix = new THREE.Matrix4(), color = new THREE.Color();
      const removed = [];
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix);
        if (Math.hypot(matrix.elements[12] - 22, matrix.elements[14] - 584) < 18) removed.push(i);
      }
      if (!removed.length) return;
      snapshots.push({ mesh, count: mesh.count, matrices: mesh.instanceMatrix.array.slice(),
        colors: mesh.instanceColor?.array.slice(), sphere: mesh.boundingSphere, box: mesh.boundingBox });
      const excluded = new Set(removed);
      let kept = 0;
      for (let i = 0; i < mesh.count; i++) {
        if (excluded.has(i)) continue;
        mesh.getMatrixAt(i, matrix); mesh.setMatrixAt(kept, matrix);
        if (mesh.instanceColor) { mesh.getColorAt(i, color); mesh.setColorAt(kept, color); }
        kept++;
      }
      mesh.count = kept;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.boundingSphere = null; mesh.boundingBox = null;
      mesh.computeBoundingSphere();
      state.exclusions ??= [];
      state.exclusions.push({ mesh: mesh.name, removed: removed.length });
    });
    group.visible = true;
  };
  const dispose = () => {
    if (state.status === 'disposed') return;
    cancelled = true;
    controller.abort();
    unregister?.();
    restoreForest?.();
    for (const root of sourcesLoaded) release(root);
    sourcesLoaded.length = 0;
    group.clear();
    state.status = 'disposed';
  };
  const ready = (async () => {
    const start = performance.now();
    let timer;
    try {
      const load = async files => {
        const urls = [];
        try {
          const buffers = await Promise.all(files.map(async url => {
            const response = await fetch(url, { signal: controller.signal });
            if (!response.ok) throw new Error(`Vegetation HTTP ${response.status}`);
            return response.arrayBuffer();
          }));
          if (cancelled) throw new Error('Vegetation load cancelled');
          const json = JSON.parse(new TextDecoder().decode(buffers[0]));
          buffers.slice(1).forEach((buffer, i) => urls.push(URL.createObjectURL(
            new Blob([buffer], { type: i === 0 ? 'application/octet-stream' : files[i + 1].endsWith('.png') ? 'image/png' : 'image/jpeg' }))));
          json.buffers[0].uri = urls[0];
          json.images.forEach((image, i) => { image.uri = urls[i + 1]; });
          const gltf = await new GLTFLoader().parseAsync(JSON.stringify(json), '');
          if (cancelled) { release(gltf.scene); throw new Error('Vegetation decode cancelled'); }
          sourcesLoaded.push(gltf.scene);
          if (files === authorMaterialFiles) {
            const alpha = await new THREE.TextureLoader().loadAsync(urls.at(-1));
            if (cancelled) { alpha.dispose(); throw new Error('Vegetation alpha decode cancelled'); }
            alpha.flipY = false;
            // The trusted Blender material is HASHED/DITHERED, not CLIP.
            // Use its original linear mask and Three's maintained hash path.
            gltf.scene.traverse(o => {
              if (o.material?.name !== 'jacaranda_tree_leaves') return;
              o.material.alphaMap = alpha;
              // Optional MSAA trial: preserve original continuous alpha, no clip cutoff.
              o.material.alphaHash = !alphaCoverage;
              o.material.alphaToCoverage = alphaCoverage;
              o.material.transparent = false;
              o.material.needsUpdate = true;
            });
          }
          return gltf.scene;
        } finally {
          urls.forEach(url => URL.revokeObjectURL(url));
        }
      };
      const loaded = await Promise.race([Promise.all((vignette ? [authorMaterialFiles] : mature ? [files, lodFiles, ...(broadleaf ? [authorMaterial ? authorMaterialFiles : authorLod ? authorLodFiles : broadleafFiles] : [])] : [files]).map(load)), new Promise((_, reject) => {
        timer = setTimeout(() => {
          cancelled = true;
          controller.abort();
          reject(new Error(`Vegetation load timed out after ${timeoutMs}ms`));
        }, timeoutMs);
      })]);
      const source = loaded[0];
      // Y-up, meter-scale source. Remove only the supplier's display offsets.
      // Separate native mature sample, or the unchanged earlier young growth.
      const placements = mature ? [
        [26, 588, 1, 0.3], [15, 584, 1, 1.9],
        [27, 576, 1, 3.6], [9, 575, 1, 5.0],
      ] : [
        [32.8, 598.8, 1.00, 0.3],
        [31.3, 597.3, 0.90, 1.7],
        [30.7, 595.7, 1.08, 3.4],
        [29.2, 596.5, 0.85, 5.0],
      ];
      const place = (root, placements, kind) => {
        const variants = root.children;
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
          state.placements.push({ kind, variant: tree.name, position: wrapper.position.toArray(), nativeHeight: height, scale, yaw, height: height * scale, baseInset: 0.02 });
        }
      };
      if (vignette) {
        place(source, [vignettePlacement], 'jacaranda');
      } else if (broadleaf) {
        place(loaded[2], placements.slice(0, 1), 'jacaranda');
        place(source, placements.slice(1), 'fir');
      } else place(source, placements, mature ? 'fir' : 'sapling');
      if (mature && !vignette) place(loaded[1], [
        [22, 593, 1, 0.6], [15, 591, 1, 2.2],
        [31, 585, 1, 4.0], [12, 581, 1, 5.4],
      ], 'sapling');
      state.loadMs = performance.now() - start;
      state.status = 'loaded';
    } catch (error) {
      cancelled = true;
      controller.abort();
      if (state.status !== 'disposed') {
        for (const root of sourcesLoaded) release(root);
        sourcesLoaded.length = 0;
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
