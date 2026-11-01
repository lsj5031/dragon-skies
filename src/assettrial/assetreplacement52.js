import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Whole authored rig comparison only. The unchanged original owns gameplay.
export function createWholeDragonTrial({ scene, original, renderer }) {
  const group = new THREE.Group();
  group.name = 'assetreplacement52-whole-dragon';
  group.visible = false;
  scene.add(group);
  const state = { status: 'loading', showing: false, selected: 'Flying-loop',
    inventory: [], clips: [], safety: 'UNREGISTERED comparison, not gameplay replacement' };
  const resources = new Set(), bitmaps = new Set(), controller = new AbortController();
  const originalVisible = original.visible;
  let disposed = false, timer, mixer, root, lastTime = 0, epoch = 0;
  const panel = document.createElement('aside');
  panel.dataset.wholeDragon = '52';
  panel.style.cssText = 'position:fixed;left:18px;top:78px;z-index:20;padding:12px;background:#172027ed;color:#fff;font:13px system-ui;max-width:470px';
  panel.innerHTML = '<b>WHOLE dragon comparison · not a CG upgrade</b><br>' +
    '<a style="color:#ffd397" href="https://opengameart.org/content/simple-3d-dragon-model">MattBas · Simple 3D Dragon</a> · ' +
    '<a style="color:#ffd397" href="https://creativecommons.org/licenses/by-sa/4.0/">CC-BY-SA-4.0</a><br>' +
    '<a style="color:#ffd397" href="/assetreplacement52/PROVENANCE.json">Exact source / hashes / changes</a><br>' +
    '<span data-state>Loading, original retained</span><br><button type="button">Show whole rig</button> ' +
    '<select aria-label="Whole dragon authored action"></select><br>' +
    '<small>Real author flight clip, unlit 16×16 atlas. No landing, collision,<br>fire/carry socket or original-control retarget. Safety remains OPEN.</small>';
  document.body.append(panel);
  function label() {
    panel.querySelector('[data-state]').textContent = `${state.status} · ${state.showing ? state.selected : 'original warm dragon'}`;
    panel.querySelector('button').textContent = state.showing ? 'Show original' : 'Show whole rig';
  }
  function show(on = true) {
    state.showing = !!on && !disposed && state.status === 'loaded';
    group.visible = state.showing;
    original.visible = state.showing ? false : originalVisible;
    label();
  }
  function select(name) {
    if (disposed || !mixer || (name !== 'static' && !root.animations.some(c => c.name === name))) return false;
    mixer.stopAllAction();
    state.selected = name;
    epoch = lastTime;
    if (name !== 'static') mixer.clipAction(root.animations.find(c => c.name === name)).reset().play();
    panel.querySelector('select').value = name;
    label();
    return true;
  }
  function update(time = lastTime) {
    if (disposed || state.status !== 'loaded') return;
    lastTime = time;
    group.position.copy(original.position);
    group.quaternion.copy(original.quaternion);
    group.scale.copy(original.scale);
    mixer.setTime(Math.max(0, time - epoch));
    group.updateMatrixWorld(true);
  }
  function track(object) {
    object.traverse(o => {
      if (o.geometry) resources.add(o.geometry);
      if (o.skeleton) resources.add(o.skeleton);
      for (const material of [o.material].flat().filter(Boolean)) {
        resources.add(material);
        for (const v of Object.values(material)) if (v?.isTexture) {
          resources.add(v);
          if (v.image?.close) bitmaps.add(v.image);
        }
      }
    });
  }
  function release() {
    for (const resource of resources) resource.dispose();
    for (const bitmap of bitmaps) bitmap.close();
    resources.clear(); bitmaps.clear();
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    controller.abort(); clearTimeout(timer);
    original.visible = originalVisible;
    group.removeEventListener('removed', dispose);
    renderer.domElement.removeEventListener('webglcontextlost', dispose);
    mixer?.stopAllAction();
    if (root) mixer?.uncacheRoot(root);
    release(); group.clear(); group.removeFromParent(); panel.remove();
    state.showing = false; state.status = 'disposed';
  }
  group.addEventListener('removed', dispose);
  renderer.domElement.addEventListener('webglcontextlost', dispose);
  panel.querySelector('button').onclick = () => show(!state.showing);
  panel.querySelector('select').onchange = e => select(e.target.value);
  const ready = (async () => {
    let onAbort;
    try {
      const cancelled = new Promise((_, reject) => {
        onAbort = () => reject(controller.signal.reason ?? Error('Cancelled'));
        controller.signal.addEventListener('abort', onAbort, { once: true });
      });
      timer = setTimeout(() => controller.abort(Error('Whole dragon timed out after 15000ms')), 15000);
      const load = async () => {
        const response = await fetch('/assetreplacement52/dragon.glb', { signal: controller.signal });
        if (!response.ok) throw Error(`HTTP ${response.status}`);
        const bytes = await response.arrayBuffer();
        if (disposed || controller.signal.aborted) throw Error('Cancelled');
        const data = await new GLTFLoader().parseAsync(bytes, '');
        track(data.scene);
        // GLTF image decode is not abortable; release a late result too.
        if (disposed || controller.signal.aborted) { release(); throw Error('Cancelled'); }
        root = data.scene;
        root.animations = data.animations;
        root.traverse(o => {
          if (o.isMesh) state.inventory.push({ name: o.name,
            triangles: (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3,
            bones: o.skeleton?.bones.length ?? 0, material: o.material.type,
            texture: [o.material.map?.image?.width, o.material.map?.image?.height] });
        });
        state.clips = data.animations.map(c => ({ name: c.name, duration: c.duration, tracks: c.tracks.length }));
        if (!state.inventory.some(m => m.bones === 65) || !data.animations.some(c => c.name === 'Flying-loop'))
          throw Error('Unexpected author rig/flight inventory');
        root.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(root);
        const target = new THREE.Box3().setFromObject(original).applyMatrix4(original.matrixWorld.clone().invert());
        const scale = target.getSize(new THREE.Vector3()).z / box.getSize(new THREE.Vector3()).z;
        state.sourceBounds = [box.min.toArray(), box.max.toArray()];
        state.displayScale = scale;
        const wrapper = new THREE.Group();
        wrapper.add(root);
        wrapper.scale.setScalar(scale);
        wrapper.position.copy(box.getCenter(new THREE.Vector3())).multiplyScalar(-scale);
        group.add(wrapper);
        mixer = new THREE.AnimationMixer(root);
        for (const name of [...data.animations.map(c => c.name), 'static']) {
          const option = document.createElement('option');
          option.value = option.textContent = name;
          panel.querySelector('select').append(option);
        }
        state.status = 'loaded';
        select('Flying-loop'); update(); show(true);
      };
      await Promise.race([load(), cancelled]);
    } catch (error) {
      if (!disposed) { dispose(); state.status = 'fallback'; state.error = error.message; }
    } finally {
      clearTimeout(timer);
      controller.signal.removeEventListener('abort', onAbort);
    }
    return state;
  })();
  return { group, state, ready, show, select, update, dispose };
}
