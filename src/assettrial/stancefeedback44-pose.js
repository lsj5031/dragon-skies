import * as THREE from 'three';

// One support owner. Collision remains authoritative after posing. Feet move
// with the root, not against the previous frame's collision correction.
export function installStanceFeedback(d, canvas) {
  const support = d._supportPose, apply = d._applyPose;
  const ownedSupport = Object.hasOwn(d, '_supportPose'), ownedApply = Object.hasOwn(d, '_applyPose');
  const state = { enabled: false, disposed: false, accepted: false, applied: false,
    legs: [], sole: [0, 0, 0, 0], nominalRoot: null };
  let wanted = false, revision = d.flight.arrivalRevision;
  function pose(j, dt) {
    const f = d.flight;
    state.applied = false; state.legs = [];
    if (revision !== f.arrivalRevision) {
      revision = f.arrivalRevision; state.sole.fill(0); state.nominalRoot = null;
    }
    if (!f.perched || !f.collision?.contactHeight) return support.call(d, j, dt);
    if (d._supportArrivalRevision !== f.arrivalRevision) {
      d._supportBlend = 0; d._supportArrivalRevision = f.arrivalRevision;
    }
    d._supportBlend = (d._supportBlend ?? 0) + (1 - (d._supportBlend ?? 0)) * (1 - Math.exp(-8 * dt));
    for (const leg of j.legs.slice(0, 2)) for (const p of leg.joints) p.y -= .12 * d._supportBlend;
    d.group.updateMatrixWorld(true);
    let nominal = Infinity;
    for (const leg of j.legs.slice(0, 2)) {
      const [h, k, a, p] = leg.joints, world = h.clone().applyMatrix4(d.group.matrixWorld);
      const floor = f._groundAt(world.x, world.z);
      nominal = Math.min(nominal, floor + .03 + .99 * (h.distanceTo(k) + k.distanceTo(a))
        + a.distanceTo(p) - (world.y - f.position.y));
    }
    if (!Number.isFinite(nominal)) return;
    state.nominalRoot = nominal;
    const dy = (nominal - f.position.y) * (1 - Math.exp(-4.5 * dt));
    f.position.y += dy; d.group.position.y += dy;
    if (f.state) f.state.altitude = f.position.y;
    d.group.updateMatrixWorld(true);
    const matrix = d.group.matrixWorld, inverse = matrix.clone().invert();
    const rotation = d.group.getWorldQuaternion(new THREE.Quaternion()).invert();
    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(f.quaternion);
    forward.y = 0; forward.normalize();
    const heading = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), forward);
    const solved = [];
    for (let i = 0; i < 4; i++) {
      const leg = j.legs[i], [hip, knee, ankle, paw] = leg.joints;
      const front = i < 2, h = hip.clone().applyMatrix4(matrix);
      const upper = hip.distanceTo(knee), lower = knee.distanceTo(ankle), foot = ankle.distanceTo(paw);
      const p = new THREE.Vector3((i % 2 ? -1 : 1) * .05, 0, .12).applyQuaternion(heading).add(h);
      const floor = f.finiteSupportLanding ? f._groundAt(p.x, p.z) : f._groundAt(h.x, h.z);
      let footFrame = heading;
      if (f.finiteSupportLanding) {
        const surface = f.collision.contactSurface(p.x, p.z, f.position.y);
        if (surface) {
          const up = surface.normal, tangent = forward.clone().addScaledVector(up, -forward.dot(up)).normalize();
          const side = up.clone().cross(tangent).normalize();
          footFrame = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, tangent));
        }
      }
      // Sole is measured from every actual limb/toe/claw vertex after posing.
      // The root-relative term is essential: never pin feet against collision.
      p.y = floor + .015 + state.sole[i] + f.position.y - nominal;
      const a = new THREE.Vector3(0, .10, -foot).applyQuaternion(footFrame).add(p);
      const axis = a.clone().sub(h), distance = axis.length();
      const scale = Math.max(1, distance / ((upper + lower) * .97)), limit = front ? 1.75 : 1.3;
      const witness = { leg: i, floor, hip: h.toArray(), ankleTarget: a.toArray(),
        originalUpper: upper, originalLower: lower, originalFoot: foot,
        originalReach: upper + lower, requiredDistance: distance,
        deficit: Math.max(0, distance - upper - lower), scale, limit,
        feasible: Number.isFinite(floor) && scale <= limit };
      state.legs.push(witness);
      if (!witness.feasible) continue;
      const u = upper * scale, l = lower * scale;
      axis.normalize();
      const along = (u * u - l * l + distance * distance) / (2 * distance);
      const bend = new THREE.Vector3(0, 0, front ? -1 : 1).applyQuaternion(heading);
      bend.addScaledVector(axis, -bend.dot(axis)).normalize();
      const k = h.clone().addScaledVector(axis, along)
        .addScaledVector(bend, Math.sqrt(Math.max(0, u * u - along * along)));
      const q = rotation.clone().multiply(footFrame)
        .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), .35));
      solved.push({ leg, k: k.applyMatrix4(inverse), a: a.applyMatrix4(inverse), p: p.applyMatrix4(inverse), q });
    }
    if (solved.length !== 4) return;
    state.applied = true;
    for (const { leg, k, a, p, q } of solved) {
      leg.joints[1].copy(k); leg.joints[2].copy(a); leg.joints[3].copy(p);
      for (const claw of leg.claws) { claw.pos.copy(p); claw.quat.copy(q); }
    }
  }
  function applied(...args) {
    const result = apply.apply(d, args);
    if (state.applied) {
      d.group.updateMatrixWorld(true);
      const min = [Infinity, Infinity, Infinity, Infinity], v = new THREE.Vector3();
      const paws = d.rig.j.legs.map(l => l.joints[3].clone().applyMatrix4(d.group.matrixWorld));
      const planes = d.flight.finiteSupportLanding ? paws.map(p => {
        const s = d.flight.collision.contactSurface(p.x, p.z, d.flight.position.y);
        return s ? new THREE.Plane(s.normal, -s.normal.dot(new THREE.Vector3(p.x, s.height, p.z))) : null;
      }) : null;
      d.group.traverseVisible(o => {
        const m = /^(?:leg|toe|footclaw)(\d)/.exec(o.name);
        if (!m || !o.isMesh) return;
        const p = o.geometry.attributes.position;
        for (let n = 0; n < p.count; n++) {
          v.fromBufferAttribute(p, n).applyMatrix4(o.matrixWorld);
          const plane = planes?.[+m[1]];
          min[+m[1]] = Math.min(min[+m[1]], plane ? plane.distanceToPoint(v) / plane.normal.y : v.y);
        }
      });
      state.sole = min.map((y, i) => {
        const plane = planes?.[i];
        return (plane ? plane.distanceToPoint(paws[i]) / plane.normal.y : paws[i].y) - y;
      });
    }
    return result;
  }
  function restore() {
    if (ownedSupport) d._supportPose = support; else delete d._supportPose;
    if (ownedApply) d._applyPose = apply; else delete d._applyPose;
  }
  function setEnabled(value) {
    if (state.disposed) return;
    wanted = Boolean(value); state.enabled = wanted; state.applied = false; state.legs = [];
    if (wanted) { d._supportPose = pose; d._applyPose = applied; }
    else restore();
  }
  const lost = () => { state.enabled = false; state.applied = false; restore(); };
  const restored = () => setEnabled(wanted);
  canvas.addEventListener('webglcontextlost', lost); canvas.addEventListener('webglcontextrestored', restored);
  return { state, setEnabled, dispose() {
    if (state.disposed) return;
    restore(); wanted = false; state.enabled = false; state.applied = false; state.disposed = true;
    canvas.removeEventListener('webglcontextlost', lost); canvas.removeEventListener('webglcontextrestored', restored);
    d.repose(0);
  } };
}
