import * as THREE from 'three';

// The cinematic camera owns scenery visibility, not the passable-body collider.
// Keep the original membrane/crown endpoints and the complete posed bounds.
export function createSubjectCamera({ camera, sources }) {
  const view = camera.clone(), ray = new THREE.Raycaster();
  const points = [], corners = [], delta = new THREE.Vector3();
  let previous = null, goal = null, generation = 0;
  const state = { generation, steps: 0, attempts: 0, complete: false };
  const reset = () => {
    previous = null; goal = null; generation++;
    Object.assign(state, { generation, steps: 0, attempts: 0, complete: false });
  };
  const unobstructed = (a, b, margin = 0) => {
    delta.subVectors(b, a);
    const length = delta.length();
    if (length < 1e-7) return true;
    ray.set(a, delta.multiplyScalar(1 / length));
    ray.near = margin ? 0 : 1e-5;
    ray.far = Math.max(0, length - margin);
    return ray.intersectObjects(sources, true).length === 0;
  };
  function update({ group, bounds, target, dt, roll = 0 }) {
    points.length = 0; corners.length = 0;
    group.updateMatrixWorld(true);
    group.traverseVisible(o => {
      if (!o.isMesh || !o.geometry?.attributes.position) return;
      const wing = o.name.startsWith('membrane');
      if (!wing && o.name !== 'horns' && o.name !== 'crest') return;
      const a = o.geometry.attributes.position;
      for (let i = 0; i < a.count; i += wing ? 23 : 20)
        points.push(new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld));
    });
    for (const x of [bounds.min.x, bounds.max.x])
      for (const y of [bounds.min.y, bounds.max.y])
        for (const z of [bounds.min.z, bounds.max.z]) corners.push(new THREE.Vector3(x, y, z));
    view.copy(camera, false);
    const preferred = camera.position.clone(), center = bounds.getCenter(new THREE.Vector3());
    const start = previous?.position.clone() ?? preferred.clone();
    const maxStep = previous ? Math.max(0, dt) * Math.min(60, start.distanceTo(target) * 1.5) : Infinity;
    const orient = position => {
      view.position.copy(position); view.up.set(0, 1, 0);
      view.lookAt(target); view.rotateZ(roll); view.updateMatrixWorld(true);
    };
    const framed = () => corners.every(c => {
      const p = c.clone().project(view);
      return Math.abs(p.x) <= .9 && Math.abs(p.y) <= .9 && p.z > -1 && p.z < 1;
    });
    const visible = () => {
      let checked = 0;
      for (const point of points) {
        checked++;
        if (!unobstructed(view.position, point, .02)) return { clear: false, checked };
      }
      return { clear: true, checked };
    };
    const fit = position => {
      orient(position);
      const tanY = Math.tan(THREE.MathUtils.degToRad(view.fov * .5)) * .88;
      let retreat = 0;
      for (const c of corners) {
        const p = c.clone().applyMatrix4(view.matrixWorldInverse);
        retreat = Math.max(retreat, Math.abs(p.x) / (tanY * view.aspect) + p.z,
          Math.abs(p.y) / tanY + p.z, p.z + view.near + .8);
      }
      position.add(new THREE.Vector3(0, 0, retreat).applyQuaternion(view.quaternion));
      orient(position); return position;
    };
    // Validate the actual rendered lens segment, including passable foliage.
    // Body-sphere projection is not a camera-path query.
    const pathClear = position => unobstructed(start, position);
    state.steps++; state.attempts = 0; state.complete = false; state.samples = points.length;
    let destination = goal ? target.clone().add(goal) : preferred.clone();
    const testGoal = position => {
      state.attempts++; fit(position);
      return framed() && pathClear(position) && visible().clear;
    };
    if (!testGoal(destination)) {
      goal = null;
      const horizontal = preferred.clone().sub(center); horizontal.y = 0;
      if (horizontal.lengthSq() < 1e-6) horizontal.set(0, 0, -1);
      horizontal.setLength(Math.max(10, horizontal.length()));
      let found = false;
      // At most 24 alternatives. No unbounded global orbit or vertical top view.
      for (const elevation of [.25, .5, 1, 1.5]) {
        for (const yaw of [0, Math.PI / 4, -Math.PI / 4, Math.PI / 2, -Math.PI / 2, Math.PI]) {
          const offset = horizontal.clone().applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw);
          offset.y = horizontal.length() * elevation;
          const candidate = center.clone().add(offset);
          if (testGoal(candidate)) { destination = candidate; found = true; break; }
        }
        if (found) break;
      }
      if (found) goal = destination.clone().sub(target);
      else destination.copy(start);
    }
    const next = destination.clone().sub(start).clampLength(0, maxStep).add(start);
    orient(next);
    const rotation = previous ? previous.quaternion.angleTo(view.quaternion) : 0;
    if (!framed() || !pathClear(next) || (previous && rotation > Math.PI * Math.max(0, dt) + 1e-6)) {
      orient(start);
      if (previous) { view.quaternion.copy(previous.quaternion); view.updateMatrixWorld(true); }
    }
    const visibility = visible();
    Object.assign(state, { complete: framed() && visibility.clear, checked: visibility.checked,
      travel: start.distanceTo(view.position), rotation: previous ? previous.quaternion.angleTo(view.quaternion) : 0,
      maxStep, pending: !!goal && view.position.distanceToSquared(destination) > 1e-8 });
    camera.position.copy(view.position); camera.quaternion.copy(view.quaternion);
    camera.updateMatrixWorld(true);
    previous = { position: view.position.clone(), quaternion: view.quaternion.clone() };
    return state;
  }
  return { update, reset, state };
}
