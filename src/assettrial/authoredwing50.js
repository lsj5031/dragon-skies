import * as THREE from 'three';

// Rest-only mesh fit. Original flight geometry and its full collision cover stay
// alive. This has no authored flight clip or complete imported-actor adapter.
export function createAuthoredWingTrial({ scene, dragon, renderer }) {
  const group = new THREE.Group();
  group.name = 'authoredwing50-experimental';
  scene.add(group);
  const state = { status: 'loading', enabled: true, showing: false, accepted: false,
    safety: 'EXPERIMENTAL: no complete actor collision adapter; no safety acceptance',
    transition: 'Rest-only substitution at wingFold >= 0.96; original flight retained. Discrete handoff, not authored unfolding.' };
  const original = dragon.group;
  const wingMeshes = original.children.filter(o => o.isMesh &&
    /^(membrane|leading|tendon|finger\d|wingclaw|fingerclaw)/.test(o.name));
  // Per-mesh clones avoid muting shared body/bone materials. material.visible
  // affects rendering only: traverseVisible collision still includes every mesh.
  const clone = material => {
    const copy = material.clone();
    copy.onBeforeCompile = material.onBeforeCompile;
    copy.customProgramCacheKey = material.customProgramCacheKey;
    copy.visible = false;
    return copy;
  };
  const materials = wingMeshes.map(mesh => ({ mesh, original: mesh.material,
    owned: Array.isArray(mesh.material) ? mesh.material.map(clone) : clone(mesh.material) }));
  const panel = document.createElement('aside');
  panel.id = 'authoredwing50-status';
  panel.style.cssText = 'position:fixed;top:70px;left:14px;max-width:420px;padding:9px;background:#211b16de;color:#fff3df;font:12px system-ui;z-index:30';
  panel.textContent = 'AUTHOREDWING50 · CC0 Cethiel / Drummyfish · REST-ONLY · EXPERIMENTAL · NO SAFETY / CG ACCEPTANCE';
  document.body.append(panel);
  const controller = new AbortController();
  const owned = new Set();
  let disposed = false, bitmap, timer;
  const update = () => {
    if (disposed) return;
    state.showing = state.status === 'loaded' && state.enabled && dragon.controls.wingFold >= .96;
    group.visible = state.showing;
    for (const m of materials) {
      if (m.mesh.material === m.original || m.mesh.material === m.owned)
        m.mesh.material = state.showing ? m.owned : m.original;
    }
    group.position.copy(original.position);
    group.quaternion.copy(original.quaternion);
    group.scale.copy(original.scale);
    group.children.forEach((mesh, i) => mesh.position.copy(dragon.rig.j.wings[i].shoulder));
    group.updateMatrixWorld(true);
  };
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    controller.abort(); clearTimeout(timer);
    group.removeEventListener('removed', dispose);
    renderer.domElement.removeEventListener('webglcontextlost', dispose);
    for (const m of materials) {
      if (m.mesh.material === m.owned) m.mesh.material = m.original;
      for (const mat of [m.owned].flat()) mat.dispose();
    }
    for (const resource of owned) resource.dispose();
    bitmap?.close();
    group.clear(); group.removeFromParent(); panel.remove();
    state.status = 'disposed'; state.showing = false;
  };
  group.addEventListener('removed', dispose);
  renderer.domElement.addEventListener('webglcontextlost', dispose);
  const ready = (async () => {
    try {
      timer = setTimeout(() => controller.abort(), 15000);
      const [data, blob] = await Promise.all([
        fetch('/authoredwing50/wings.json', { signal: controller.signal }).then(r => {
          if (!r.ok) throw Error(`wing mesh HTTP ${r.status}`); return r.json();
        }),
        fetch('/dragon32-cethiel/dragon.png', { signal: controller.signal }).then(r => {
          if (!r.ok) throw Error(`wing texture HTTP ${r.status}`); return r.blob();
        }),
      ]);
      bitmap = await createImageBitmap(blob, { imageOrientation: 'flipY' });
      if (disposed || controller.signal.aborted) { bitmap.close(); throw Error('cancelled'); }
      if (data.license !== 'CC0-1.0' || data.wings.length !== 2 ||
          data.wings.some(w => w.corners.length !== 126 || w.topology.boundaryEdges !== 0))
        throw Error('Unexpected extracted authored topology');
      const texture = new THREE.Texture(bitmap);
      texture.flipY = false; texture.colorSpace = THREE.SRGBColorSpace; texture.needsUpdate = true;
      owned.add(texture);
      for (const w of data.wings) {
        const geometry = new THREE.BufferGeometry();
        // Uniform fit only. Genuine authored folds, tips and thickness unchanged.
        const scale = 12;
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(w.corners.flatMap(c => [
          (c.p[0]-w.root[0])*scale, (c.p[2]-w.root[2])*scale, -(c.p[1]-w.root[1])*scale,
        ]), 3));
        geometry.setAttribute('uv', new THREE.Float32BufferAttribute(w.corners.flatMap(c => c.uv), 2));
        geometry.computeVertexNormals();
        const material = new THREE.MeshStandardMaterial({ map: texture, roughness: .85, side: THREE.DoubleSide });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.name = `cethiel-authored-wing-${w.side}`;
        owned.add(geometry); owned.add(material); group.add(mesh);
      }
      state.sourceSHA256 = data.sourceSHA256;
      state.topology = data.wings.map(w => w.topology);
      state.status = 'loaded'; update();
    } catch (error) {
      if (!disposed) { dispose(); state.status = 'fallback'; state.error = error.message; }
    } finally { clearTimeout(timer); }
    return state;
  })();
  return { state, ready, group, update, dispose, setEnabled(value) {
    if (!disposed) { state.enabled = Boolean(value); update(); }
  } };
}
