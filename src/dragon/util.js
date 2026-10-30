import * as THREE from 'three';

export const DEG = Math.PI / 180;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}
/** frame-rate independent exponential approach */
export function damp(cur, target, lambda, dt) {
  return cur + (target - cur) * (1 - Math.exp(-lambda * dt));
}
export function dampAngle(cur, target, lambda, dt) {
  let d = ((target - cur + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return cur + d * (1 - Math.exp(-lambda * dt));
}

/** deterministic smooth pseudo-noise from summed sines (no Math.random anywhere) */
export function wave(t, seed = 0, octaves = 4) {
  let s = 0, a = 0.5, f = 0.31;
  for (let i = 0; i < octaves; i++) {
    s += a * Math.sin(t * f + seed * (1.7 + i * 2.3) + i * 1.7);
    f *= 2.07;
    a *= 0.5;
  }
  return s; // roughly -0.5..0.5
}
export function wave01(t, seed = 0) {
  return clamp(wave(t, seed) + 0.5, 0, 1);
}

/**
 * Normalised wander signal in 0..1 that actually visits both ends of its range
 * on a 5-20 second timescale — used to decide what the animal wants to do.
 */
export function wander(t, seed = 0) {
  let s = 0;
  s += 0.60 * Math.sin(t * 0.29 + seed * 1.7);
  s += 0.32 * Math.sin(t * 0.61 + seed * 3.1 + 1.7);
  s += 0.17 * Math.sin(t * 1.27 + seed * 5.3 + 0.4);
  s += 0.09 * Math.sin(t * 2.41 + seed * 2.9 + 2.2);
  return clamp(s * 0.55 + 0.5, 0, 1);
}

export const AXIS_X = new THREE.Vector3(1, 0, 0);
export const AXIS_Y = new THREE.Vector3(0, 1, 0);
export const AXIS_Z = new THREE.Vector3(0, 0, 1);

const _qa = new THREE.Quaternion();
const _qb = new THREE.Quaternion();
const _qs = new THREE.Quaternion();
const _wcP = new THREE.Vector3();
const _wcStep = new THREE.Vector3();
const _faTangents = [];
const _faSide = new THREE.Vector3();
const _rsLens = [];

function _allocFrame() {
  return {
    tangent: new THREE.Vector3(),
    side: new THREE.Vector3(),
    up: new THREE.Vector3(),
    normal: new THREE.Vector3(),
    binormal: new THREE.Vector3(),
  };
}

/**
 * Local frame rotation from rotations about the frame's own X, Y, Z axes.
 * Order: yaw(Y) -> pitch(X) -> roll(Z), matching how wings and tails want to move.
 */
export function frameQuat(rx, ry, rz, out = new THREE.Quaternion()) {
  out.setFromAxisAngle(AXIS_Y, ry);
  _qs.setFromAxisAngle(AXIS_X, rx);
  out.multiply(_qs);
  _qs.setFromAxisAngle(AXIS_Z, rz);
  out.multiply(_qs);
  return out;
}

/**
 * Forward-kinematic chain walk.
 * Each link rotates in its parent's frame, then the chain advances along the
 * link's own +Z. Returns positions and orientations of every joint.
 */
export function walkChain(rootPos, rootQuat, links, out = null) {
  const q = _qa.copy(rootQuat);
  const p = _wcP.copy(rootPos);
  const step = _wcStep;
  const total = links.length + 1;
  if (out) {
    const pos = out.pos;
    const quat = out.quat;
    (pos[0] ??= new THREE.Vector3()).copy(p);
    (quat[0] ??= new THREE.Quaternion()).copy(q);
    for (let i = 0; i < links.length; i++) {
      const L = links[i];
      // x is "pitch up", which is a negative rotation about the frame's X axis
      // for a chain that advances along +Z
      frameQuat(-(L.x ?? 0), L.y ?? 0, L.z ?? 0, _qb);
      q.multiply(_qb);
      step.set(0, 0, L.len).applyQuaternion(q);
      p.add(step);
      (pos[i + 1] ??= new THREE.Vector3()).copy(p);
      (quat[i + 1] ??= new THREE.Quaternion()).copy(q);
    }
    pos.length = total;
    quat.length = total;
    return out;
  }
  const pos = [p.clone()];
  const quat = [q.clone()];
  for (let i = 0; i < links.length; i++) {
    const L = links[i];
    frameQuat(-(L.x ?? 0), L.y ?? 0, L.z ?? 0, _qb);
    q.multiply(_qb);
    step.set(0, 0, L.len).applyQuaternion(q);
    p.add(step);
    pos[i + 1] = p.clone();
    quat[i + 1] = q.clone();
  }
  return { pos, quat };
}

/** rotation-minimising frames along a polyline (parallel transport) */
export function framesAlong(points, up = AXIS_Y, out = null) {
  const n = points.length;
  const dst = out ?? new Array(n);
  for (let i = 0; i < n; i++) {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(n - 1, i + 1)];
    const t = (_faTangents[i] ??= new THREE.Vector3()).subVectors(b, a);
    if (t.lengthSq() < 1e-12) t.set(0, 0, 1);
    t.normalize();
  }
  // Seed the frame where the path runs most nearly *horizontal*, then carry it
  // outwards in both directions. Seeding at the first point is only safe when
  // that point's tangent is not near-vertical, and on the dragon's spine the
  // first point is the tip of the curled tail: its tangent is within a few
  // degrees of straight up, the `up` axis fell back to X, and transporting that
  // seed rolled the whole body a half turn by the time it reached the neck. The
  // visible result was subtle and completely wrong — the pale belly colour on
  // the animal's back and the dark dorsal taupe underneath it.
  let seed = 0;
  let flattest = 2;
  for (let i = 0; i < n; i++) {
    const d = Math.abs(_faTangents[i].dot(up));
    if (d < flattest) { flattest = d; seed = i; }
  }
  const t0 = _faTangents[seed];
  const side = _faSide.crossVectors(up, t0);
  if (side.lengthSq() < 1e-8) side.set(1, 0, 0);
  side.normalize();

  const write = (i, prev) => {
    const t = _faTangents[i];
    const f = out ? (dst[i] ??= _allocFrame()) : (dst[i] = _allocFrame());
    const s = f.side.copy(prev);
    // project the carried axis onto the plane perpendicular to this tangent
    s.addScaledVector(t, -s.dot(t));
    if (s.lengthSq() < 1e-8) s.set(t.z, 0, -t.x);
    s.normalize();
    const u = f.up.crossVectors(t, s).normalize();
    // `side` points across the tube, `up` away from the belly
    f.tangent.copy(t);
    f.normal.copy(s);
    f.binormal.copy(u);
    return s;
  };
  write(seed, side);
  for (let i = seed + 1; i < n; i++) write(i, dst[i - 1].side);
  for (let i = seed - 1; i >= 0; i--) write(i, dst[i + 1].side);
  if (out) dst.length = n;
  return dst;
}

/** resample a polyline to exactly n points, parameterised by arclength */
export function resample(points, n, out = null) {
  const m = points.length;
  _rsLens[0] = 0;
  for (let i = 1; i < m; i++) {
    _rsLens[i] = _rsLens[i - 1] + points[i].distanceTo(points[i - 1]);
  }
  const total = _rsLens[m - 1] || 1;
  const dst = out ?? new Array(n);
  let seg = 0;
  for (let i = 0; i < n; i++) {
    const target = (i / (n - 1)) * total;
    while (seg < m - 2 && _rsLens[seg + 1] < target) seg++;
    const a = points[seg], b = points[seg + 1];
    const segLen = _rsLens[seg + 1] - _rsLens[seg] || 1;
    const f = clamp((target - _rsLens[seg]) / segLen, 0, 1);
    if (out) {
      (dst[i] ??= new THREE.Vector3()).lerpVectors(a, b, f);
    } else {
      dst[i] = new THREE.Vector3().lerpVectors(a, b, f);
    }
  }
  if (out) dst.length = n;
  return dst;
}

/** quadratic bezier through a, control c, end b */
export function bezier(a, c, b, t) {
  const u = 1 - t;
  return new THREE.Vector3(
    u * u * a.x + 2 * u * t * c.x + t * t * b.x,
    u * u * a.y + 2 * u * t * c.y + t * t * b.y,
    u * u * a.z + 2 * u * t * c.z + t * t * b.z
  );
}

export function mulberry(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
