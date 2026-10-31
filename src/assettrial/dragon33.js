import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Research display only. No rig, animation, collision or gameplay adaptation.
export function createSculptureTrial({ scene, original, renderer, mosquito = false }) {
  const file = mosquito ? 'MosquitoInAmber' : 'DragonAttenuation';
  const group = new THREE.Group();
  group.name = `dragon33-${file}`;
  group.visible = false;
  scene.add(group);
  const state = { status: 'loading', showing: false, selected: 'authored', file,
    classification: 'STATIC SCULPTURE', animations: 0, bones: 0, inventory: [],
    license: mosquito ? 'CC-BY-4.0' : 'LicenseRef-Stanford-Graphics (noncommercial research only)' };
  const controller = new AbortController();
  const originalVisible = original.visible;
  const resources = new Set(), bitmaps = new Set(), meshes = [];
  let disposed = false, timer;
  const panel = document.createElement('aside');
  panel.style.cssText = 'position:fixed;left:18px;top:78px;z-index:20;padding:12px;background:#172027ed;color:#fff;font:13px system-ui;max-width:500px';
  panel.innerHTML = '<b>STATIC SCULPTURE · not flight/gameplay replacement</b><br>' +
    `<a style="color:#ffd397" href="/dragon33/${file}-README.md">${file}: source and credits</a><br>` +
    (mosquito ? 'Loïc Norgeot / Geoffrey Marchal / Sketchfab · CC-BY-4.0' :
      'Stanford 1996 / Morgan McGuire 2017 / Adobe cloth CC0<br>NONCOMMERCIAL RESEARCH ONLY, not production licensed') +
    '<br><span data-state>Loading, original retained</span><br><button type="button">Show original</button> ' +
    '<select aria-label="Sculpture material"><option value="authored">Authored glass + backdrop</option>' +
    '<option value="diagnostic">Opaque PBR surface diagnostic, NOT authored skin</option></select>' +
    '<br><small>No flight, rig, sockets, animation or production-ready skin.</small>';
  document.body.append(panel);
  function label() {
    panel.querySelector('[data-state]').textContent = `${state.status} · ${state.showing ? state.selected : 'original animated dragon'}`;
    panel.querySelector('button').textContent = state.showing ? 'Show original' : 'Show sculpture';
  }
  function show(on = true) {
    state.showing = !!on && state.status === 'loaded' && !disposed;
    group.visible = state.showing;
    original.visible = state.showing ? false : originalVisible;
    label();
  }
  function select(name) {
    if (disposed || !['authored', 'diagnostic'].includes(name)) return false;
    state.selected = name;
    panel.querySelector('select').value = name;
    for (const { mesh, material, subject } of meshes) {
      mesh.visible = name === 'authored' || subject;
      mesh.material = name === 'diagnostic' && subject ? diagnostic : material;
    }
    label();
    return true;
  }
  const diagnostic = new THREE.MeshStandardMaterial({ color: '#bca388', roughness: .63, metalness: 0 });
  diagnostic.name = 'Untextured opaque PBR geometry diagnostic, NOT authored skin';
  resources.add(diagnostic);
  function track(root) {
    root.traverse(o => {
      if (o.geometry) resources.add(o.geometry);
      for (const m of [o.material].flat().filter(Boolean)) {
        resources.add(m);
        for (const value of Object.values(m)) if (value?.isTexture) {
          resources.add(value);
          if (value.image?.close) bitmaps.add(value.image);
        }
      }
    });
  }
  function release() {
    for (const resource of resources) resource.dispose();
    for (const bitmap of bitmaps) bitmap.close();
    resources.clear(); bitmaps.clear();
  }
  function update() {
    if (disposed) return;
    // Follow the original display anchor only, never fabricate wing motion.
    group.position.copy(original.position);
    group.quaternion.copy(original.quaternion);
    group.scale.copy(original.scale);
    group.updateMatrixWorld(true);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    controller.abort(); clearTimeout(timer);
    original.visible = originalVisible;
    group.removeEventListener('removed', dispose);
    renderer.domElement.removeEventListener('webglcontextlost', dispose);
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
        onAbort = () => reject(controller.signal.reason ?? Error('Load cancelled'));
        controller.signal.addEventListener('abort', onAbort, { once: true });
      });
      timer = setTimeout(() => controller.abort(Error('Sculpture trial timed out after 15000ms')), 15000);
      const load = async () => {
        const response = await fetch(`/dragon33/${file}.glb`, { signal: controller.signal });
        if (!response.ok) throw Error(`HTTP ${response.status}`);
        const buffer = await response.arrayBuffer();
        if (disposed || controller.signal.aborted) throw Error('Load cancelled');
        const data = await new GLTFLoader().parseAsync(buffer, '');
        track(data.scene);
        // parseAsync cannot be aborted. Late completion must release its images
        // and GPU resources without ever attaching or hiding the original.
        if (disposed || controller.signal.aborted) { release(); throw Error('Load cancelled'); }
        state.animations = data.animations.length;
        const subject = data.scene.getObjectByName(mosquito ? '2_mosquito_lr_originalo_material_0_0' : 'Dragon');
        if (!subject) throw Error('Expected authored creature mesh missing');
        data.scene.traverse(o => {
          if (!o.isMesh) return;
          const isSubject = o === subject || subject.getObjectById(o.id) === o;
          meshes.push({ mesh: o, material: o.material, subject: isSubject });
          state.bones += o.skeleton?.bones.length ?? 0;
          state.inventory.push({ name: o.name, subject: isSubject,
            triangles: (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3,
            vertices: o.geometry.attributes.position.count,
            textures: Object.values(o.material).filter(v => v?.isTexture).map(t =>
              ({ name: t.name, width: t.image?.width, height: t.image?.height })) });
        });
        const wrapper = new THREE.Group();
        wrapper.add(data.scene);
        wrapper.updateMatrixWorld(true);
        let box = new THREE.Box3().setFromObject(subject);
        state.sourceBounds = [box.min.toArray(), box.max.toArray()];
        const size = box.getSize(new THREE.Vector3());
        if (size.x > size.z) wrapper.rotation.y = Math.PI / 2;
        wrapper.updateMatrixWorld(true);
        box = new THREE.Box3().setFromObject(subject);
        original.updateMatrixWorld(true);
        const target = new THREE.Box3().setFromObject(original).applyMatrix4(original.matrixWorld.clone().invert());
        const scale = target.getSize(new THREE.Vector3()).z / box.getSize(new THREE.Vector3()).z;
        wrapper.scale.setScalar(scale);
        wrapper.position.copy(box.getCenter(new THREE.Vector3())).multiplyScalar(-scale);
        state.displayScale = scale;
        group.add(wrapper);
        state.status = 'loaded';
        update(); show(true);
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
