import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const files = [
  new URL('./assets/pine_sapling_small/pine_sapling_small_1k.gltf', import.meta.url).href,
  new URL('./assets/pine_sapling_small/pine_sapling_small.bin', import.meta.url).href,
  new URL('./assets/pine_sapling_small/textures/pine_sapling_small_bark_nor_gl_1k.jpg', import.meta.url).href,
  new URL('./assets/pine_sapling_small/textures/pine_sapling_small_bark_diff_1k.jpg', import.meta.url).href,
  new URL('./assets/pine_sapling_small/textures/pine_sapling_small_bark_arm_1k.jpg', import.meta.url).href,
  new URL('./assets/pine_sapling_small/textures/pine_sapling_small_twig_nor_gl_1k.jpg', import.meta.url).href,
  new URL('./assets/pine_sapling_small/textures/pine_sapling_small_twig_diff_1k.jpg', import.meta.url).href,
  new URL('./assets/pine_sapling_small/textures/pine_sapling_small_twig_arm_1k.jpg', import.meta.url).href,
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

// Deliberately opt-in: existing trees have no trunk collision either. New trunk
// fit and sustained frame cost need independent acceptance before release.
export function createCoastalVegetation({ trees, timeoutMs = 5000 }) {
  const group = new THREE.Group();
  group.name = 'coastal-vegetation-trial';
  const state = { status: 'loading', placements: [], collision: 'unchanged, trees excluded by existing collision policy' };
  const originals = [];
  const controller = new AbortController();
  let cancelled = false, source;
  const dispose = () => {
    if (state.status === 'disposed') return;
    cancelled = true;
    controller.abort();
    for (const { index, matrix } of originals) trees.setMatrixAt(index, matrix);
    trees.instanceMatrix.needsUpdate = true;
    if (source) release(source);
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
      const candidates = [], matrix = new THREE.Matrix4(), position = new THREE.Vector3();
      for (let index = 0; index < trees.count; index++) {
        trees.getMatrixAt(index, matrix);
        position.setFromMatrixPosition(matrix);
        const distance = Math.hypot(position.x - 70, position.z - 550);
        if (distance < 65 && position.y > 4) candidates.push({ index, distance, matrix: matrix.clone() });
      }
      candidates.sort((a, b) => a.distance - b.distance);
      if (candidates.length < 4) throw new Error('No complete four-tree coast cluster');
      const variants = source.children;
      for (const [i, original] of candidates.slice(0, 4).entries()) {
        const tree = variants[i % variants.length].clone(true);
        tree.position.set(0, 0, 0);
        tree.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(tree);
        const height = bounds.max.y - bounds.min.y;
        const translation = new THREE.Vector3(), rotation = new THREE.Quaternion(), scale = new THREE.Vector3();
        original.matrix.decompose(translation, rotation, scale);
        const wrapper = new THREE.Group();
        wrapper.position.copy(translation);
        wrapper.quaternion.copy(rotation);
        wrapper.scale.setScalar(10.55 * scale.y / height);
        tree.position.y = -bounds.min.y;
        wrapper.add(tree);
        tree.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        group.add(wrapper);
        originals.push(original);
        trees.setMatrixAt(original.index, new THREE.Matrix4().makeScale(0, 0, 0));
        state.placements.push({ index: original.index, variant: tree.name, position: translation.toArray(), height: height * wrapper.scale.y });
      }
      trees.instanceMatrix.needsUpdate = true;
      state.status = 'loaded';
    } catch (error) {
      if (state.status !== 'disposed') {
        for (const { index, matrix } of originals) trees.setMatrixAt(index, matrix);
        trees.instanceMatrix.needsUpdate = true;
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
  group.userData = { state, ready, dispose };
  return group;
}
