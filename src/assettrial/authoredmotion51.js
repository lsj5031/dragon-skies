import * as THREE from 'three';

// One acquired, continuously skinned study, not a replacement collision actor.
// Author bind rest is explicit; live joint positions supply swing, not new weights.
export function createAuthoredMotionTrial({ scene, dragon, renderer }) {
  const group = new THREE.Group();
  group.name = 'authoredmotion51-experimental';
  scene.add(group);
  const state = { status: 'loading', enabled: true, showing: false, accepted: false,
    safety: 'EXPERIMENTAL / NO SAFETY ACCEPTANCE: no imported-surface collision adapter',
    transition: 'Continuous acquired SkinnedMesh at every fold; no original-geometry handoff',
    pose: 'live', contract: null };
  const original = dragon.group;
  const clone = material => {
    const copy = material.clone();
    copy.onBeforeCompile = material.onBeforeCompile;
    copy.customProgramCacheKey = material.customProgramCacheKey;
    copy.visible = false;
    return copy;
  };
  const materials = original.children.filter(o => o.isMesh &&
    /^(membrane|leading|tendon|finger\d|wingclaw|fingerclaw)/.test(o.name))
    .map(mesh => ({ mesh, original: mesh.material,
      owned: Array.isArray(mesh.material) ? mesh.material.map(clone) : clone(mesh.material) }));
  const panel = document.createElement('aside');
  panel.id = 'authoredmotion51-status';
  panel.style.cssText = 'position:fixed;top:70px;left:14px;max-width:460px;padding:9px;background:#211b16de;color:#fff3df;font:12px system-ui;z-index:30';
  panel.textContent = 'AUTHOREDMOTION51 · CC0 Cethiel / Drummyfish · CONTINUOUS SKIN STUDY · EXPERIMENTAL · NO SAFETY / CG ACCEPTANCE';
  document.body.append(panel);
  const controller = new AbortController(), owned = new Set(), lobes = [];
  let disposed = false, bitmap, timer;
  const update = () => {
    if (disposed) return;
    state.showing = state.status === 'loaded' && state.enabled;
    group.visible = state.showing;
    for (const m of materials) {
      if (m.mesh.material === m.original || m.mesh.material === m.owned)
        m.mesh.material = state.showing ? m.owned : m.original;
    }
    group.position.copy(original.position);
    group.quaternion.copy(original.quaternion);
    group.scale.copy(original.scale);
    group.updateMatrixWorld(true);
    for (const lobe of lobes) {
      const anchor = dragon.rig.j.wings[lobe.sideIndex].shoulder;
      lobe.container.position.copy(anchor);
      // Construct desired bone frames in mesh-local space, then preserve the
      // source hierarchy by converting each desired world frame to parent-local.
      for (const joint of lobe.joints) {
        joint.desired.copy(joint.rest);
        const match = /^wing_(lower|upper)_([LR])$/.exec(joint.name);
        if (state.pose === 'live' && match) {
          const w = dragon.rig.j.wings[match[2] === 'L' ? 0 : 1];
          const from = match[1] === 'lower' ? w.shoulder : w.elbow;
          const to = match[1] === 'lower' ? w.elbow : w.wrist;
          const direction = new THREE.Vector3().subVectors(to, from).normalize();
          const swing = new THREE.Quaternion().setFromUnitVectors(joint.axis, direction);
          const rotation = swing.multiply(joint.rotation);
          joint.desired.compose(new THREE.Vector3().subVectors(from, anchor), rotation, joint.scale);
        }
      }
      for (const joint of lobe.joints) {
        const local = joint.parent
          ? new THREE.Matrix4().copy(joint.parent.desired).invert().multiply(joint.desired)
          : joint.desired;
        local.decompose(joint.bone.position, joint.bone.quaternion, joint.bone.scale);
      }
      lobe.container.updateMatrixWorld(true);
      lobe.skeleton.update();
    }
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
    for (const lobe of lobes) lobe.skeleton.dispose();
    for (const resource of owned) resource.dispose();
    bitmap?.close(); bitmap = null;
    group.clear(); group.removeFromParent(); panel.remove();
    state.status = 'disposed'; state.showing = false;
  };
  group.addEventListener('removed', dispose);
  renderer.domElement.addEventListener('webglcontextlost', dispose);
  const ready = (async () => {
    try {
      timer = setTimeout(() => controller.abort(), 15000);
      const [data, blob] = await Promise.all([
        fetch('/authoredmotion51/wings.json', { signal: controller.signal }).then(r => {
          if (!r.ok) throw Error(`wing mesh HTTP ${r.status}`); return r.json();
        }),
        fetch('/dragon32-cethiel/dragon.png', { signal: controller.signal }).then(r => {
          if (!r.ok) throw Error(`wing texture HTTP ${r.status}`); return r.blob();
        }),
      ]);
      bitmap = await createImageBitmap(blob, { imageOrientation: 'flipY' });
      if (disposed || controller.signal.aborted) { bitmap.close(); bitmap = null; throw Error('cancelled'); }
      if (data.license !== 'CC0-1.0' || data.wings.length !== 2 || data.joints?.length !== 32 ||
          data.wings.some(w => w.corners.length !== 126 || w.topology.boundaryEdges !== 0))
        throw Error('Unexpected extracted authored topology/skeleton');
      const texture = new THREE.Texture(bitmap);
      texture.flipY = false; texture.colorSpace = THREE.SRGBColorSpace; texture.needsUpdate = true;
      owned.add(texture);
      for (const w of data.wings) {
        const container = new THREE.Group();
        group.add(container);
        // F includes the same uniform 12x and Z-up conversion as the discrete
        // trial. No angle, pleat, opacity or color fitting.
        const F = new THREE.Matrix4().set(12,0,0,-12*w.root[0],
          0,0,12,-12*w.root[2], 0,-12,0,12*w.root[1], 0,0,0,1);
        const joints = data.joints.map(j => {
          const rest = new THREE.Matrix4().copy(F)
            .multiply(new THREE.Matrix4().set(...j.inverseBindRowMajor).invert());
          const bone = new THREE.Bone(); bone.name = j.name;
          const position = new THREE.Vector3(), rotation = new THREE.Quaternion(), scale = new THREE.Vector3();
          rest.decompose(position, rotation, scale);
          return { name:j.name, parentName:j.parent, bone, rest, desired:rest.clone(),
            rotation, scale, axis:new THREE.Vector3(0,1,0).applyQuaternion(rotation).normalize() };
        });
        const byName = new Map(joints.map(j => [j.name,j]));
        for (const j of joints) {
          j.parent = byName.get(j.parentName);
          (j.parent?.bone ?? container).add(j.bone);
          const local = j.parent ? j.parent.rest.clone().invert().multiply(j.rest) : j.rest;
          local.decompose(j.bone.position,j.bone.quaternion,j.bone.scale);
        }
        const geometry = new THREE.BufferGeometry();
        owned.add(geometry);
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(w.corners.flatMap(c =>
          new THREE.Vector3(...c.p).applyMatrix4(F).toArray()),3));
        geometry.setAttribute('uv', new THREE.Float32BufferAttribute(w.corners.flatMap(c=>c.uv),2));
        geometry.computeVertexNormals();
        const indices = [], weights = [];
        for (const c of w.corners) {
          const influences = Object.entries(c.weights);
          if (influences.length > 4 || influences.some(([n,v]) => !byName.has(n) || !Number.isFinite(v) || v < 0) ||
              Math.abs(influences.reduce((s,[,v])=>s+v,0)-1) > .00001)
            throw Error('Invalid source joint weights');
          for (let k=0;k<4;k++) {
            indices.push(k<influences.length ? joints.indexOf(byName.get(influences[k][0])) : 0);
            weights.push(k<influences.length ? influences[k][1] : 0);
          }
        }
        geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(indices,4));
        geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
        const material = new THREE.MeshStandardMaterial({map:texture,roughness:.85,side:THREE.DoubleSide});
        owned.add(material);
        const mesh = new THREE.SkinnedMesh(geometry,material);
        mesh.name = `cethiel-continuous-wing-${w.side}`;
        mesh.frustumCulled = false; container.add(mesh);
        const skeleton = new THREE.Skeleton(joints.map(j=>j.bone),joints.map(j=>j.rest.clone().invert()));
        mesh.bind(skeleton,new THREE.Matrix4());
        lobes.push({container,mesh,skeleton,joints,sideIndex:w.side==='L'?0:1});
      }
      state.sourceSHA256 = data.sourceSHA256;
      state.textureSHA256 = data.textureSHA256;
      state.contract = data.contract;
      state.topology = data.wings.map(w=>w.topology);
      state.status = 'loaded'; update();
    } catch (error) {
      if (!disposed) { dispose(); state.status='fallback'; state.error=error.message; }
    } finally { clearTimeout(timer); }
    return state;
  })();
  return {state,ready,group,update,dispose,setEnabled(value) {
    if (!disposed) {state.enabled=Boolean(value);update();}
  }, setPose(pose) {
    if (!['live','rest'].includes(pose)) throw Error('Unknown skeleton pose');
    if (!disposed) {state.pose=pose;update();}
  }};
}
