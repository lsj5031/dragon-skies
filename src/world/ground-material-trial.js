import * as THREE from 'three';

// Development-only, one authored 2.1 m tile on existing terrain triangles.
// No overlay, displacement, vertex colour tint, custom shader or collider change.
export function createGroundMaterialTrial(terrain) {
  const geometry = terrain.geometry, original = terrain.material;
  const oldUv = geometry.getAttribute('uv');
  const oldGroups = geometry.groups.map(g => ({ ...g }));
  const textures = new Set();
  const controller = new AbortController();
  let cancelReady;
  const cancellation = new Promise(resolve => { cancelReady = resolve; });
  let disposed = false, settled = false, material, timer;
  const state = { status: 'loading', asset: 'forest_floor', tileMeters: 2.1, triangles: 0 };
  const release = () => {
    for (const texture of textures) texture.dispose();
    textures.clear();
    if (material) { material.dispose(); material = null; }
  };
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    clearTimeout(timer);
    controller.abort();
    cancelReady(null);
    // Flush the uploaded temporary UV buffer before removing its attribute.
    // Three can re-upload the unchanged original arrays on the next draw.
    if (material) geometry.dispose();
    terrain.material = original;
    geometry.clearGroups();
    for (const g of oldGroups) geometry.addGroup(g.start, g.count, g.materialIndex);
    if (oldUv) geometry.setAttribute('uv', oldUv);
    else geometry.deleteAttribute('uv');
    release();
    state.status = 'disposed';
    terrain.removeEventListener('removed', dispose);
  };
  terrain.addEventListener('removed', dispose);
  const loader = new THREE.TextureLoader();
  const load = async channel => {
    const response = await fetch(`/ground-trial/forest_floor/forest_floor_${channel}_1k.jpg`, { signal: controller.signal });
    if (!response.ok) throw new Error(`Ground material HTTP ${response.status}`);
    const url = URL.createObjectURL(await response.blob());
    try {
      const texture = await loader.loadAsync(url);
      if (disposed || settled) { texture.dispose(); return null; }
      textures.add(texture);
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.colorSpace = channel === 'diff' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      return texture;
    } finally { URL.revokeObjectURL(url); }
  };
  const timeout = new Promise(resolve => {
    timer = setTimeout(() => { controller.abort(); resolve(null); }, 5000);
  });
  const ready = Promise.race([
    Promise.allSettled(['diff', 'nor_gl', 'arm'].map(load)),
    timeout,
    cancellation,
  ]).then(results => {
    clearTimeout(timer);
    if (disposed) return state;
    settled = true;
    if (!results || results.some(r => r.status !== 'fulfilled' || !r.value)) {
      release();
      state.status = 'fallback';
      return state;
    }
    const [map, normalMap, arm] = results.map(r => r.value);
    material = new THREE.MeshStandardMaterial({
      map, normalMap, aoMap: arm, roughnessMap: arm, metalnessMap: arm,
      roughness: 1, metalness: 0, vertexColors: false,
    });
    material.name = 'CC0 forest_floor ground trial';
    const p = geometry.attributes.position, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      uv[i * 2] = p.getX(i) / state.tileMeters;
      uv[i * 2 + 1] = -p.getZ(i) / state.tileMeters;
    }
    geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    // Preserve index ordering, positions, normals and every terrain triangle.
    const index = geometry.index;
    geometry.clearGroups();
    let start = 0, previous = -1;
    for (let i = 0; i < index.count; i += 3) {
      let x = 0, z = 0;
      for (let j = 0; j < 3; j++) {
        x += p.getX(index.getX(i + j)) / 3;
        z += p.getZ(index.getX(i + j)) / 3;
      }
      const selected = Math.hypot((x - 26) / 25, (z - 588) / 25) < 1 ? 1 : 0;
      state.triangles += selected;
      if (selected !== previous) {
        if (previous !== -1) geometry.addGroup(start, i - start, previous);
        start = i; previous = selected;
      }
    }
    geometry.addGroup(start, index.count - start, previous);
    terrain.material = [original, material];
    state.status = 'loaded';
    return state;
  });
  return { state, ready, dispose };
}
