import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makeSpire } from './rocks.js';
import { createCoastalMaterial } from './coastal-material.js';

const files = [
  new URL('./assets/namaqualand_boulder_02/namaqualand_boulder_02_2k.gltf', import.meta.url).href,
  new URL('./assets/namaqualand_boulder_02/namaqualand_boulder_02.bin', import.meta.url).href,
  new URL('./assets/namaqualand_boulder_02/textures/namaqualand_boulder_02_nor_gl_2k.jpg', import.meta.url).href,
  new URL('./assets/namaqualand_boulder_02/textures/namaqualand_boulder_02_diff_2k.jpg', import.meta.url).href,
  new URL('./assets/namaqualand_boulder_02/textures/namaqualand_boulder_02_arm_2k.jpg', import.meta.url).href,
];

export function disposeBoulders(root) {
  const resources = new Set();
  root.traverse(o => {
    if (o.geometry) resources.add(o.geometry);
    for (const m of [o.material].flat().filter(Boolean)) {
      resources.add(m);
      for (const v of Object.values(m)) if (v?.isTexture) resources.add(v);
    }
  });
  for (const r of resources) r.dispose();
}

// One settled group, registered by createCollision before it becomes visible.
// No temporary collision remains after a successful load or a failed attempt.
export function createCoastalBoulders({ heightAt, trees, terrain, timeoutMs = 5000 } = {}) {
  const group = new THREE.Group();
  group.name = 'Namaqualand coast';
  group.visible = false;
  const contact = terrain ? createCoastalMaterial(terrain) : null;
  const state = { status: 'loading', error: null, placements: [], clearedTrees: 0 };
  const ready = (async () => {
    const controller = new AbortController(), urls = [];
    let expired = false;
    let rejectTimeout;
    const timeout = new Promise((_, reject) => { rejectTimeout = reject; });
    const timer = setTimeout(() => {
      expired = true;
      controller.abort();
      rejectTimeout(new Error(`Boulder load timed out after ${timeoutMs}ms`));
    }, timeoutMs);
    let source;
    try {
      const load = (async () => {
        try {
          const responses = await Promise.all(files.map(async url => {
            const response = await fetch(url, { signal: controller.signal });
            if (!response.ok) throw new Error(`Boulder HTTP ${response.status}`);
            return response.arrayBuffer();
          }));
          if (expired) throw new Error('Boulder load expired');
          const json = JSON.parse(new TextDecoder().decode(responses[0]));
          for (let i = 1; i < responses.length; i++)
            urls.push(URL.createObjectURL(new Blob([responses[i]], { type: i === 1 ? 'application/octet-stream' : 'image/jpeg' })));
          json.buffers[0].uri = urls[0];
          json.images.forEach((image, i) => { image.uri = urls[i + 1]; });
          const gltf = await new GLTFLoader().parseAsync(JSON.stringify(json), '');
          if (expired) { disposeBoulders(gltf.scene); throw new Error('Boulder decode expired'); }
          return gltf.scene;
        } finally {
          // A timed-out decode still owns its blobs until it has settled.
          for (const url of urls) URL.revokeObjectURL(url);
        }
      })();
      source = await Promise.race([load, timeout]);
      source.traverse(o => {
        if (!o.isMesh) return;
        if (contact) contact.rockMaterial(o.material);
        else o.material.color.multiply(new THREE.Color('#fff0d9'));
        o.material.normalScale.multiplyScalar(0.85);
        o.material.roughness = Math.max(0.85, o.material.roughness);
      });
      state.status = 'loaded';
    } catch (error) {
      controller.abort();
      state.status = 'fallback';
      state.error = error.message;
      source = new THREE.Group();
      source.add(new THREE.Mesh(makeSpire({
        height: 0.82, baseRadius: 0.8, topRadius: 0.45,
        rings: 8, sides: 10, seed: 42, withButtresses: false,
      }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94 })));
    } finally {
      clearTimeout(timer);
    }
    const bounds = new THREE.Box3().setFromObject(source);
    for (const [x, z, scale, yaw] of [[60, 588, 24, 0.3], [116, 568, 16, 1.8], [10, 560, 14, -0.8]]) {
      const rock = source.clone();
      rock.scale.setScalar(scale);
      rock.rotation.y = yaw;
      rock.position.set(x, 0, z);
      // All 396 source boundary edges lie below local y=0.046.
      // Bury this entire open scan rim, not an oversized collision proxy.
      const footprint = new THREE.Box3().setFromObject(rock);
      let floor = Infinity;
      for (let sx = footprint.min.x; sx <= footprint.max.x + 1; sx += 2)
        for (let sz = footprint.min.z; sz <= footprint.max.z + 1; sz += 2)
          floor = Math.min(floor, heightAt(sx, sz));
      rock.position.y = floor - Math.max(0.046, bounds.min.y) * scale - 2;
      group.add(rock);
      state.placements.push({ x, z, scale, yaw, baseY: rock.position.y });
    }
    contact?.settle(group, heightAt);
    if (trees) {
      const footprints = group.children.map(rock => new THREE.Box3().setFromObject(rock).expandByScalar(6));
      const matrix = new THREE.Matrix4(), tint = new THREE.Color(), position = new THREE.Vector3();
      let kept = 0;
      // Compact only the affected instances. Do not reroll the whole forest.
      for (let i = 0; i < trees.count; i++) {
        trees.getMatrixAt(i, matrix);
        position.setFromMatrixPosition(matrix);
        if (footprints.some(b => position.x >= b.min.x && position.x <= b.max.x &&
          position.z >= b.min.z && position.z <= b.max.z)) continue;
        trees.setMatrixAt(kept, matrix);
        trees.getColorAt(i, tint);
        trees.setColorAt(kept++, tint);
      }
      state.clearedTrees = trees.count - kept;
      trees.count = kept;
      trees.instanceMatrix.needsUpdate = true;
      trees.instanceColor.needsUpdate = true;
    }
    return group;
  })();
  return { group, ready, state, dispose: () => { disposeBoulders(group); contact?.dispose(); } };
}
