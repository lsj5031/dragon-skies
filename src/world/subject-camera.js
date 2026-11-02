import * as THREE from 'three';
import { createSceneRayIndex } from './scene-ray-index.js';

// The cinematic camera owns scenery visibility, not the passable-body collider.
// Keep the original membrane/crown endpoints and the complete posed bounds.
export function createSubjectCamera({ camera, sources }) {
  const view = camera.clone(), ray = new THREE.Raycaster();
  const index = createSceneRayIndex(sources);
  const points = [], corners = [], delta = new THREE.Vector3();
  let previous = null, goal = null, generation = 0, searchOffset = 0;
  const state = { generation, steps: 0, attempts: 0, complete: false };
  const reset = () => {
    previous = null; goal = null; searchOffset = 0; generation++;
    Object.assign(state, { generation, steps: 0, attempts: 0, complete: false });
  };
  const unobstructed = (a, b, margin = 0) => {
    delta.subVectors(b, a);
    const length = delta.length();
    if (length < 1e-7) return true;
    ray.set(a, delta.multiplyScalar(1 / length));
    ray.near = margin ? 0 : 1e-5;
    ray.far = Math.max(0, length - margin);
    return !index.blocked(ray);
  };
  function update({ group, bounds, target, dt, roll = 0 }) {
    index.sync();
    const queriesBefore = index.stats.queries;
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
    const startQuaternion = previous?.quaternion.clone() ?? camera.quaternion.clone();
    // Moving posed bounds may require retreat faster than distance-damped
    // following. Use the actual translation budget, not a second soft ceiling.
    const maxStep = Math.max(0, dt) * 60;
    const orient = position => {
      view.position.copy(position); view.up.set(0, 1, 0);
      view.lookAt(center); view.rotateZ(roll); view.updateMatrixWorld(true);
    };
    const framed = () => corners.every(c => {
      const p = c.clone().project(view);
      return Math.abs(p.x) <= .9 && Math.abs(p.y) <= .9 && p.z > -1 && p.z < 1;
    });
    view.position.copy(start); view.quaternion.copy(startQuaternion); view.updateMatrixWorld(true);
    const startFramed = framed();
    let visibilityOrigin = null, visibilityResult = null, witness = 0;
    const visible = () => {
      if (visibilityOrigin?.equals(view.position)) return visibilityResult;
      visibilityOrigin = view.position.clone();
      let checked = 0;
      for (let n = 0; n < points.length; n++) {
        const i = (witness + n) % points.length, point = points[i];
        checked++;
        if (!unobstructed(view.position, point, .02)) {
          witness = i; return visibilityResult = { clear: false, checked };
        }
      }
      return visibilityResult = { clear: true, checked };
    };
    const startVisibility = visible();
    const retreatToFit = () => {
      const tanY = Math.tan(THREE.MathUtils.degToRad(view.fov * .5)) * .88;
      let retreat = 0;
      for (const c of corners) {
        const p = c.clone().applyMatrix4(view.matrixWorldInverse);
        retreat = Math.max(retreat, Math.abs(p.x) / (tanY * view.aspect) + p.z,
          Math.abs(p.y) / tanY + p.z, p.z + view.near + .8);
      }
      return retreat;
    };
    const fit = position => {
      orient(position);
      position.add(new THREE.Vector3(0, 0, retreatToFit()).applyQuaternion(view.quaternion));
      orient(position); return position;
    };
    // Validate the actual rendered lens segment, including passable foliage.
    // Body-sphere projection is not a camera-path query.
    const pathClear = position => unobstructed(start, position);
    state.steps++; state.attempts = 0; state.complete = false; state.samples = points.length;
    state.queryLimit = Math.max(2048, 2 * (points.length + 1));
    state.deferred = false;
    const advanceOrientation = position => {
      orient(position);
      view.quaternion.copy(startQuaternion.clone().rotateTowards(view.quaternion, Math.PI * Math.max(0, dt)));
      view.updateMatrixWorld(true);
      // Fit the bounded orientation that can actually be published.
      view.position.add(new THREE.Vector3(0, 0, retreatToFit()).applyQuaternion(view.quaternion));
      view.position.sub(start).clampLength(0, maxStep).add(start);
      view.updateMatrixWorld(true);
    };
    let selection = null, recovery = null, rejection = null;
    let destination = goal ? target.clone().add(goal) : preferred.clone(), goalFailure = null;
    const chooseStep = destination => {
      const next = destination.clone().sub(start).clampLength(0, maxStep).add(start);
      const candidates = [1, .5, 0].map(step => {
      advanceOrientation(start.clone().lerp(next, step));
      return { step, position: view.position.clone(), quaternion: view.quaternion.clone(), framed: framed() };
    });
    candidates.sort((a, b) => Number(b.framed) - Number(a.framed));
    for (const candidate of candidates) {
      const step = candidate.step;
      view.position.copy(candidate.position); view.quaternion.copy(candidate.quaternion); view.updateMatrixWorld(true);
      const atStart = view.position.equals(start);
      if (!atStart && index.stats.queries - queriesBefore + points.length + 1 > state.queryLimit) {
        state.deferred = true; rejection ??= 'query-budget'; continue;
      }
      const candidatePath = atStart || pathClear(view.position);
      if (!candidatePath) { rejection ??= 'scenery-contact'; continue; }
      if (startFramed && !framed()) { rejection ??= 'preserve-framing'; continue; }
      // Rotation cannot change a ray to an endpoint. At this exact origin the
      // current update already measured these same posed points and scenery.
      const candidateVisibility = atStart ? startVisibility : visible();
      if (!candidateVisibility.clear) {
        recovery ??= { position: view.position.clone(), quaternion: view.quaternion.clone(), visibility: candidateVisibility, step };
        rejection ??= 'preserve-visibility'; continue;
      }
      selection = { position: view.position.clone(), quaternion: view.quaternion.clone(), visibility: candidateVisibility, step };
      goalFailure = null; return true;
    }
      goalFailure = rejection ?? 'subject-occlusion'; return false;
    };
    const testGoal = position => {
      // Only the bounded pose is published. A distant goal supplies direction,
      // not visibility or contact authority over that actual rendered pose.
      if (index.stats.queries - queriesBefore + points.length + 1 > state.queryLimit) {
        state.deferred = true; goalFailure = 'query-budget'; return null;
      }
      state.attempts++; fit(position);
      if (!framed()) { goalFailure = 'goal-framing'; return false; }
      goalFailure = null; return chooseStep(position);
    };
    if (!testGoal(destination)) {
      goal = null;
      const horizontal = preferred.clone().sub(center); horizontal.y = 0;
      if (horizontal.lengthSq() < 1e-6) horizontal.set(0, 0, -1);
      horizontal.setLength(Math.max(10, horizontal.length()));
      let found = false;
      // At most 24 alternatives. No unbounded global orbit or vertical top view.
      for (let n = 0; n < 24; n++) {
        const candidateIndex = (searchOffset + n) % 24;
        const elevation = [.25, .5, 1, 1.5][Math.floor(candidateIndex / 6)];
        const yaw = [0, Math.PI / 4, -Math.PI / 4, Math.PI / 2, -Math.PI / 2, Math.PI][candidateIndex % 6];
        const offset = horizontal.clone().applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw);
        offset.y = horizontal.length() * elevation;
        const candidate = center.clone().add(offset);
        const clear = testGoal(candidate);
        if (clear === null) { searchOffset = candidateIndex; break; }
        if (clear) { destination = candidate; found = true; searchOffset = 0; break; }
      }
      if (found) goal = destination.clone().sub(target);
      else destination.copy(start);
    }
    const chosen = selection ?? recovery;
    const visibility = chosen?.visibility ?? startVisibility, fraction = chosen?.step ?? 0, clearPath = true;
    view.position.copy(chosen?.position ?? start); view.quaternion.copy(chosen?.quaternion ?? startQuaternion);
    view.updateMatrixWorld(true);
    Object.assign(state, { complete: framed() && visibility.clear, checked: visibility.checked,
      framed: framed(), visible: visibility.clear, recovering: !startFramed || !startVisibility.clear,
      held: fraction === 1 ? goalFailure : rejection, clearPath, fraction,
      travel: start.distanceTo(view.position), rotation: startQuaternion.angleTo(view.quaternion),
      maxStep, pending: !!goal && view.position.distanceToSquared(destination) > 1e-8,
      destination: goal ? destination.toArray() : null });
    state.queries = index.stats.queries - queriesBefore;
    if (state.queries > state.queryLimit) throw Error('Subject camera exceeded its exact-query budget');
    state.index = { ...index.stats };
    camera.position.copy(view.position); camera.quaternion.copy(view.quaternion);
    camera.updateMatrixWorld(true);
    previous = { position: view.position.clone(), quaternion: view.quaternion.clone() };
    return state;
  }
  return { update, reset, state, dispose() {
    reset(); index.dispose(); state.index = { ...index.stats }; state.disposed = true;
  } };
}
