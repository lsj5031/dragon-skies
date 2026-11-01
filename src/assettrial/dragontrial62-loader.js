import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Isolated presentation only. No game controller, collision or socket adapter.
export function createHeroTrial62({ scene, original, renderer, asset = 'mattbas' }) {
  if (!['mattbas', 'guiea'].includes(asset)) throw Error('Unknown dragon asset');
  const group = new THREE.Group();
  group.name = `dragontrial62-${asset}`;
  group.visible = false;
  scene.add(group);
  const state = { asset, status: 'loading', showing: false, time: 0, inventory: [], clips: [],
    role: asset === 'mattbas' ? 'authored flight sample' : 'STATIC unevaluated rest mesh, no exported animation',
    adaptation: 'MeshStandard PBR, roughness .72, metalness 0; warm albedo adaptation, not authored PBR maps' };
  const controller = new AbortController(), resources = new Set(), bitmaps = new Set();
  const originalVisible = original.visible;
  let disposed = false, root, mixer;
  function track(object) {
    object.traverse(o => {
      if (o.geometry) resources.add(o.geometry);
      if (o.skeleton) resources.add(o.skeleton);
      for (const m of [o.material].flat().filter(Boolean)) {
        resources.add(m);
        for (const t of Object.values(m)) if (t?.isTexture) {
          resources.add(t);
          if (t.image?.close) bitmaps.add(t.image);
        }
      }
    });
  }
  function release() {
    for (const r of resources) r.dispose();
    for (const b of bitmaps) b.close();
    resources.clear(); bitmaps.clear();
  }
  function show(on) {
    state.showing = !!on && !disposed && state.status === 'loaded';
    group.visible = state.showing;
    original.visible = state.showing ? false : originalVisible;
  }
  function update(time) {
    if (disposed || state.status !== 'loaded') return;
    state.time = time;
    mixer?.setTime(time);
    group.updateMatrixWorld(true);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    controller.abort();
    clearTimeout(timer);
    group.removeEventListener('removed', dispose);
    renderer.domElement.removeEventListener('webglcontextlost', dispose);
    original.visible = originalVisible;
    mixer?.stopAllAction();
    if (root) mixer?.uncacheRoot(root);
    release();
    group.clear(); group.removeFromParent();
    state.status = 'disposed'; state.showing = false;
  }
  group.addEventListener('removed', dispose);
  renderer.domElement.addEventListener('webglcontextlost', dispose);
  const timer = setTimeout(() => controller.abort(Error('Hero asset timeout after 15000ms')), 15000);
  async function fetchFile(path, format) {
    const r = await fetch(path, { signal: controller.signal });
    if (!r.ok) throw Error(`${path}: HTTP ${r.status}`);
    return r[format]();
  }
  async function load() {
    if (asset === 'mattbas') {
      const bytes = await fetchFile('/assetreplacement52/dragon.glb', 'arrayBuffer');
      const data = await new GLTFLoader().parseAsync(bytes, '');
      root = data.scene;
      track(root);
      if (disposed || controller.signal.aborted) { release(); return; }
      state.clips = data.animations.map(c => ({ name: c.name, duration: c.duration, tracks: c.tracks.length }));
      const clip = data.animations.find(c => c.name === 'Flying-loop');
      if (!clip) throw Error('Missing exact authored Flying-loop');
      root.traverse(o => {
        if (!o.isMesh) return;
        // Derive a warm palette from the actual author atlas, retaining UVs.
        const source = o.material.map;
        const canvas = document.createElement('canvas');
        canvas.width = source.image.width; canvas.height = source.image.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(source.image, 0, 0);
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
        for (let i = 0; i < pixels.data.length; i += 4) {
          const [r, g, b] = pixels.data.slice(i, i + 3);
          if (b > r * 1.1) {
            const l = Math.max(r, g, b) / 255;
            pixels.data[i] = Math.round(205 * l);
            pixels.data[i + 1] = Math.round(113 * l);
            pixels.data[i + 2] = Math.round(57 * l);
          }
        }
        ctx.putImageData(pixels, 0, 0);
        const map = new THREE.CanvasTexture(canvas);
        map.colorSpace = THREE.SRGBColorSpace;
        map.flipY = source.flipY;
        map.magFilter = source.magFilter; map.minFilter = source.minFilter;
        resources.add(map);
        const m = new THREE.MeshStandardMaterial({ map, roughness: .72, metalness: 0, side: o.material.side });
        resources.add(m); o.material = m;
        state.warmAtlas = canvas.toDataURL('image/png');
      });
      mixer = new THREE.AnimationMixer(root);
      mixer.clipAction(clip).play();
    } else {
      const [data, blob] = await Promise.all([
        fetchFile('/dragontrial62/guiea-rest.json', 'json'),
        fetchFile('/dragontrial62/guiea-texture.png', 'blob'),
      ]);
      const bitmap = await createImageBitmap(blob, { imageOrientation: 'flipY' });
      bitmaps.add(bitmap);
      if (disposed || controller.signal.aborted) { release(); return; }
      const map = new THREE.Texture(bitmap);
      map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.needsUpdate = true;
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(data.positions, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(data.normals, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(data.uv, 2));
      geometry.setIndex(data.indices);
      const material = new THREE.MeshStandardMaterial({ map, color: '#efbb91', roughness: .72, metalness: 0, side: THREE.DoubleSide });
      root = new THREE.Mesh(geometry, material);
      root.name = 'GuieA actual source rest mesh';
      track(root);
      state.source = { sha256: data.sourceSha256, triangles: data.triangles, changes: data.changes };
    }
    if (disposed || controller.signal.aborted) { release(); return; }
    root.traverse(o => {
      if (o.isMesh) state.inventory.push({ name: o.name,
        triangles: (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3,
        bones: o.skeleton?.bones.length ?? 0, material: o.material.type,
        texture: [o.material.map?.image.width, o.material.map?.image.height] });
    });
    if (!state.inventory.length) throw Error('Empty dragon mesh');
    root.updateMatrixWorld(true); original.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const target = new THREE.Box3().setFromObject(original);
    const scale = target.getSize(new THREE.Vector3()).z / box.getSize(new THREE.Vector3()).z;
    if (!(scale > 0 && Number.isFinite(scale))) throw Error('Invalid normalization');
    const wrapper = new THREE.Group();
    wrapper.scale.setScalar(scale);
    wrapper.position.copy(box.getCenter(new THREE.Vector3())).multiplyScalar(-scale);
    wrapper.add(root); group.add(wrapper);
    state.scale = scale; state.sourceBounds = [box.min.toArray(), box.max.toArray()];
    state.status = 'loaded'; update(0);
  }
  let onAbort;
  const cancelled = new Promise((_, reject) => {
    onAbort = () => reject(controller.signal.reason ?? Error('Cancelled'));
    controller.signal.addEventListener('abort', onAbort, { once: true });
  });
  const ready = Promise.race([load(), cancelled]).catch(error => {
    if (!disposed) { dispose(); state.status = 'fallback'; state.error = error.message; }
  }).finally(() => {
    clearTimeout(timer);
    controller.signal.removeEventListener('abort', onAbort);
  }).then(() => state);
  return { group, state, ready, show, update, dispose };
}
