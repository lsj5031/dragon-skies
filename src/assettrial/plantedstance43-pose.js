import * as THREE from 'three';

// Isolated reversible trial. The original support solver still owns root motion,
// arrival history and release. Only a supported limb chain is replaced.
export function installPlantedStance(d, canvas) {
  const original = d._supportPose;
  const state = { enabled: false, disposed: false, legs: [], applied: false, accepted: false };
  let wanted = false, loaded = false, arrival = d.flight.arrivalRevision;
  function support(j, dt) {
    original.call(d, j, dt);
    state.legs = [];
    state.applied = false;
    const f = d.flight;
    if (!f.perched || arrival !== f.arrivalRevision) loaded = false;
    arrival = f.arrivalRevision;
    if (!state.enabled || !f.perched || !f.collision?.contactHeight || d._supportBlend < .995) return;
    d.group.updateMatrixWorld(true);
    const matrix = d.group.matrixWorld, inverse = matrix.clone().invert();
    const rotation = d.group.getWorldQuaternion(new THREE.Quaternion()).invert();
    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(f.quaternion);
    forward.y = 0; forward.normalize();
    const heading = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), forward);
    const solved = [];
    for (let i = 0; i < 4; i++) {
      const leg = j.legs[i], [hip, knee, ankle, paw] = leg.joints;
      const front = i < 2, side = i % 2 ? -1 : 1;
      const h = hip.clone().applyMatrix4(matrix);
      const floor = f._groundAt(h.x, h.z);
      if (!Number.isFinite(floor)) continue;
      const upper = hip.distanceTo(knee), lower = knee.distanceTo(ankle);
      const foot = ankle.distanceTo(paw);
      const p = new THREE.Vector3(side * .05, 0, .12)
        .applyQuaternion(heading).add(h);
      p.y = floor + (front ? .09 : .12);
      // Forward paw beneath a raised ankle, not the old vertical third strut.
      const a = new THREE.Vector3(0, 0, -foot)
        .applyQuaternion(heading).add(p);
      a.y += .10;
      const axis = a.clone().sub(h), distance = axis.length();
      // Exact reach witness: a two-link chain cannot span beyond U+L.
      // A bounded proportional extension is permitted only when needed.
      const requiredScale = distance / ((upper + lower) * .97);
      const scale = Math.max(1, requiredScale);
      const limit = front ? 1.75 : 1.3;
      const witness = { leg: i, floor, originalUpper: upper, originalLower: lower,
        originalFoot: foot, hip: h.toArray(), ankleTarget: a.toArray(),
        requiredDistance: distance, originalReach: upper + lower,
        deficit: Math.max(0, distance - upper - lower), scale, limit,
        feasible: scale <= limit };
      state.legs.push(witness);
      if (!witness.feasible) continue; // Never silently exceed the trial bound.
      const u = upper * scale, l = lower * scale;
      axis.normalize();
      const along = (u * u - l * l + distance * distance) / (2 * distance);
      const bend = new THREE.Vector3(0, 0, front ? -1 : 1)
        .applyQuaternion(heading);
      bend.addScaledVector(axis, -bend.dot(axis)).normalize();
      const k = h.clone().addScaledVector(axis, along)
        .addScaledVector(bend, Math.sqrt(Math.max(0, u * u - along * along)));
      // Renderer adds -0.35 toe pitch. Cancel it in world space to lay all
      // three toes along the support, instead of pointing them into the floor.
      const q = rotation.clone().multiply(heading)
        .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), .35));
      solved.push({ leg, k: k.applyMatrix4(inverse), a: a.applyMatrix4(inverse),
        p: p.applyMatrix4(inverse), q });
    }
    // An isolated hind-foot strut would prevent the original solver from
    // settling onto the shorter forelimbs. A stance is all four or none.
    if (solved.length !== 4) return;
    // Acquire only near the original settled reach. Retain that support until
    // takeoff/arrival, with bounded headroom for the unchanged collision padding.
    // Testing the old solver's paw height here creates a feedback dead zone:
    // its "settling" term assumes the original short forelimbs, not this chain.
    if (!loaded && state.legs.some(l => l.scale > (l.leg < 2 ? 1.4 : 1.1))) return;
    loaded = true;
    state.applied = true;
    for (const {leg, k, a, p, q} of solved) {
      leg.joints[1].copy(k); leg.joints[2].copy(a); leg.joints[3].copy(p);
      for (const claw of leg.claws) { claw.pos.copy(p); claw.quat.copy(q); }
    }
  }
  function setEnabled(value) {
    if (state.disposed) return;
    wanted = Boolean(value); state.enabled = wanted;
    if (!wanted) loaded = false;
    state.legs = [];
    state.applied = false;
    d._supportPose = state.enabled ? support : original;
  }
  const lost = () => { state.enabled = false; state.applied = false; d._supportPose = original; };
  const restored = () => setEnabled(wanted);
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', restored);
  return { state, setEnabled, dispose() {
    if (state.disposed) return;
    d._supportPose = original; state.enabled = false; state.applied = false; wanted = false;
    state.disposed = true;
    canvas.removeEventListener('webglcontextlost', lost);
    canvas.removeEventListener('webglcontextrestored', restored);
    d.repose(0);
  } };
}
