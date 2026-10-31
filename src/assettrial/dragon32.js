import * as THREE from 'three';
import { ColladaLoader } from 'three/addons/loaders/ColladaLoader.js';

// Comparison only: the original controller/rig/collision envelope keep running.
// Authored clips are not flight, landing, sockets or a gameplay adapter.
export function createDragonAssetTrial({ scene, original, renderer }) {
  const group = new THREE.Group();
  group.name = 'dragon32-cethiel';
  group.visible = false;
  scene.add(group);
  const state = { status: 'loading', selected: 'idle', showing: false, clips: [], inventory: [],
    author: 'Cethiel and Drummyfish', license: 'CC0-1.0', cost: 0 };
  const controller = new AbortController(), entries = new Map(), resources = new Set();
  const originalVisible = original.visible;
  let disposed = false, bitmap, timer, epoch = 0, lastTime = 0;
  const panel = document.createElement('aside');
  panel.style.cssText = 'position:fixed;left:18px;top:78px;z-index:20;padding:12px;background:#172027ed;color:#fff;font:13px system-ui;max-width:460px';
  panel.innerHTML = '<b>Developer asset comparison · not gameplay replacement</b><br>' +
    '<a style="color:#ffd397" href="https://opengameart.org/content/cethiels-dragon-3d">Cethiel’s Dragon 3D</a> · Cethiel / Drummyfish · ' +
    '<a style="color:#ffd397" href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a><br>' +
    '<span data-state>Loading, original retained</span><br>' +
    '<button type="button">Show original</button> <select aria-label="Authored animation">' +
    ['idle', 'walk', 'attack', 'die', 'static'].map(k => `<option>${k}</option>`).join('') +
    '</select><br><small>Authored ground actions, no flight clip. Static = unanimated bind pose.</small>';
  document.body.append(panel);
  const label = () => {
    panel.querySelector('[data-state]').textContent =
      `${state.status} · ${state.showing ? `candidate / ${state.selected}` : 'original warm dragon'}`;
    panel.querySelector('button').textContent = state.showing ? 'Show original' : 'Show candidate';
  };
  function show(on = true) {
    state.showing = !!on && state.status === 'loaded' && !disposed;
    group.visible = state.showing;
    original.visible = state.showing ? false : originalVisible;
    label();
  }
  function select(name) {
    if (!entries.has(name) || disposed) return false;
    entries.get(state.selected)?.mixer?.stopAllAction();
    state.selected = name;
    panel.querySelector('select').value = name;
    epoch = lastTime;
    entries.get(name).action?.reset().play();
    label();
    return true;
  }
  function update(time) {
    if (disposed || state.status !== 'loaded') return;
    lastTime = time;
    group.position.copy(original.position);
    group.quaternion.copy(original.quaternion);
    group.scale.copy(original.scale);
    const entry = entries.get(state.selected);
    entry?.mixer?.setTime(Math.max(0, time - epoch));
    group.updateMatrixWorld(true);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    controller.abort();
    clearTimeout(timer);
    original.visible = originalVisible;
    group.visible = false;
    group.removeEventListener('removed', dispose);
    renderer.domElement.removeEventListener('webglcontextlost', dispose);
    for (const { mixer, root } of entries.values()) {
      mixer?.stopAllAction();
      mixer?.uncacheRoot(root);
    }
    for (const resource of resources) resource.dispose();
    bitmap?.close();
    group.clear();
    group.removeFromParent();
    panel.remove();
    state.status = 'disposed';
    state.showing = false;
  }
  group.addEventListener('removed', dispose);
  renderer.domElement.addEventListener('webglcontextlost', dispose);
  panel.querySelector('button').onclick = () => show(!state.showing);
  panel.querySelector('select').onchange = e => select(e.target.value);
  const ready = (async () => {
    try {
      const base = '/dragon32-cethiel/';
      const names = ['static', 'idle', 'walk', 'attack', 'die'];
      const load = async () => {
        const files = await Promise.all(['dragon.png', ...names.map(k => k === 'static' ? 'dragon.dae' : `dragon_${k}.dae`)]
          .map(async path => {
            const response = await fetch(base + path, { signal: controller.signal });
            if (!response.ok) throw Error(`${path}: HTTP ${response.status}`);
            return path.endsWith('.png') ? response.blob() : response.text();
          }));
        bitmap = await createImageBitmap(files[0], { imageOrientation: 'flipY' });
        if (disposed || controller.signal.aborted) { bitmap.close(); throw Error('Load cancelled'); }
        const texture = new THREE.Texture(bitmap);
        texture.flipY = false;
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.needsUpdate = true;
        resources.add(texture);
        for (let i = 0; i < names.length; i++) {
          let xml = files[i + 1];
          if (i === 0) {
            // ColladaLoader does not use LoadingManager texture handlers.
            // Resolve the exact author's sole diffuse binding ourselves so
            // image fetch/decode is awaited, cancellable and owned.
            const document = new DOMParser().parseFromString(xml, 'application/xml');
            const bindings = document.querySelectorAll('library_effects diffuse texture');
            if (bindings.length !== 1 || bindings[0].getAttribute('texture') !== 'dragon_png-sampler')
              throw Error('Unexpected authored diffuse texture binding');
            bindings[0].remove();
            xml = new XMLSerializer().serializeToString(document);
          }
          const data = new ColladaLoader().parse(xml, '');
          const root = data.scene;
          const inventory = { file: names[i] === 'static' ? 'dragon.dae' : `dragon_${names[i]}.dae`,
            meshes: 0, triangles: 0, bones: 0, texturedMeshes: 0, uvMeshes: 0 };
          root.traverse(o => {
            if (o.geometry) resources.add(o.geometry);
            if (o.skeleton) resources.add(o.skeleton);
            if (i === 0 && o.isMesh) o.material.map = texture;
            for (const material of [o.material].flat().filter(Boolean)) resources.add(material);
            if (o.isMesh) {
              inventory.meshes++;
              inventory.triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
              inventory.bones += o.skeleton?.bones.length ?? 0;
              if (o.material.map) inventory.texturedMeshes++;
              if (o.geometry.attributes.uv) inventory.uvMeshes++;
            }
          });
          state.inventory.push(inventory);
          if (i === 0) {
            if (!inventory.meshes || !inventory.texturedMeshes || !inventory.uvMeshes || !inventory.bones)
              throw Error('Untextured, unskinned or empty author mesh');
            entries.set('static', { root, mixer: new THREE.AnimationMixer(root) });
            group.add(root);
            state.clips.push({ name: 'static', static: true, duration: 0, tracks: 0 });
          } else {
            // These exact author action files contain only animated skeletons.
            // Bind every UUID-targeted track to the same named source joint in
            // the author's complete skinned mesh. No synthetic flight motion.
            const target = entries.get('static');
            const clip = root.animations[0]?.clone();
            if (!clip?.tracks.length) throw Error(`Missing authored action: ${names[i]}`);
            for (const track of clip.tracks) {
              const dot = track.name.lastIndexOf('.');
              const node = root.getObjectByProperty('uuid', track.name.slice(0, dot));
              const destination = node && target.root.getObjectByName(node.name);
              if (!destination) throw Error(`Unmatched authored track: ${track.name}`);
              track.name = destination.uuid + track.name.slice(dot);
            }
            clip.name = names[i];
            entries.set(names[i], { root: target.root, mixer: target.mixer, action: target.mixer.clipAction(clip) });
            state.clips.push({ name: names[i], static: false, duration: clip.duration, tracks: clip.tracks.length,
              binding: 'all tracks mapped by exact author node name to original skinned mesh UUID' });
          }
        }
        const rest = entries.get('static').root;
        rest.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(rest), size = box.getSize(new THREE.Vector3());
        original.updateMatrixWorld(true);
        const originalBox = new THREE.Box3().setFromObject(original);
        // Match nose-to-tail length once, not per-clip auto-framing. Place the
        // authored body at the existing rig origin; keep the camera untouched.
        const inverse = original.matrixWorld.clone().invert();
        originalBox.applyMatrix4(inverse);
        const scale = originalBox.getSize(new THREE.Vector3()).z / size.z;
        const center = box.getCenter(new THREE.Vector3());
        const wrapper = new THREE.Group();
        group.add(wrapper);
        wrapper.add(rest);
        wrapper.scale.setScalar(scale);
        wrapper.position.copy(center).multiplyScalar(-scale);
        state.scale = scale;
        state.sourceBounds = [box.min.toArray(), box.max.toArray()];
        state.status = 'loaded';
        select('idle');
        show(true);
      };
      await Promise.race([load(), new Promise((_, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(Error('Dragon trial timed out after 15000ms'));
        }, 15000);
      })]);
    } catch (error) {
      if (!disposed) {
        dispose();
        state.status = 'fallback';
        state.error = error.message;
      }
    } finally { clearTimeout(timer); }
    return state;
  })();
  return { group, state, ready, show, select, update, dispose };
}
