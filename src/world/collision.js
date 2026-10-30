import * as THREE from 'three';

/**
 * Solid-world collision for the flight model.
 *
 * The terrain is an analytic height field and `FlightController` already rides
 * the animal over it (`_floor`, the `gh + 5.5` clamp). Buildings and rock
 * spires are real meshes that the height field knows nothing about, so before
 * this module the animal flew straight through palaces, towers and sea stacks.
 *
 * This module bakes the *actual solid meshes* (landmark batches, rock spires)
 * into a uniform XZ grid of world-space triangles and resolves a body sphere
 * against them every fixed simulation step. What is deliberately NOT baked:
 * trees (foliage), surf, ocean, clouds, eggs and their beams — the dragon may
 * pass through those by design, and flying under the delta bridge or through
 * the Jade Mountain arch stays legal because collision follows triangle
 * surfaces, not coarse boxes.
 *
 * Continuity: the simulation is fixed-step at 1/120 s, so at the 34 m/s speed
 * clamp the body advances at most ~0.28 m between collision queries — far
 * below the 3.4 m body radius and below the thinnest solid wall (0.45 m
 * crenellation caps). A sphere query at the post-integration position is
 * therefore a bounded-substep continuous check; nothing can step over a solid
 * between queries, and `advance()` already drops time debt beyond 10 steps.
 *
 * Pushout is winding-agnostic: the rock columns are wound so their face
 * normals point *inward* (they render `DoubleSide`), so the resolve never
 * trusts winding. "Outside" pushes along (centre − nearest surface point);
 * "inside" (measured by a +Y ray-parity test, cheap: only the centre's own
 * grid cell) exits through the nearest surface point, which also recovers a
 * travel/teleport arrival embedded in a spire.
 */

const UP_CROSS_LIMIT = 8; // metres of XZ slack for the parity cell lookup

export function createCollision({
  sources = [],
  radius = 3.4,
  cell = 24,
  iterations = 3,
} = {}) {
  const cells = new Map();
  let triCount = 0;

  const key = (gx, gz) => gx * 100000 + gz;

  const addTriangle = (ax, ay, az, bx, by, bz, cx, cy, cz) => {
    const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
    const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    const nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    const nl = Math.hypot(nx, ny, nz) || 1;
    const rec = new Float64Array(12);
    rec[0] = ax; rec[1] = ay; rec[2] = az;
    rec[3] = bx; rec[4] = by; rec[5] = bz;
    rec[6] = cx; rec[7] = cy; rec[8] = cz;
    rec[9] = nx / nl; rec[10] = ny / nl; rec[11] = nz / nl;
    const x0 = Math.floor(Math.min(ax, bx, cx) / cell), x1 = Math.floor(Math.max(ax, bx, cx) / cell);
    const z0 = Math.floor(Math.min(az, bz, cz) / cell), z1 = Math.floor(Math.max(az, bz, cz) / cell);
    for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) {
      const k = key(gx, gz);
      let a = cells.get(k);
      if (!a) { a = []; cells.set(k, a); }
      a.push(rec);
    }
    triCount++;
  };

  const _v = new THREE.Vector3();
  const bake = (root) => {
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      if (!o.isMesh || !o.geometry?.attributes?.position) return;
      const pos = o.geometry.attributes.position;
      const idx = o.geometry.index;
      const n = idx ? idx.count : pos.count;
      for (let i = 0; i < n; i += 3) {
        const i0 = idx ? idx.getX(i) : i, i1 = idx ? idx.getX(i + 1) : i + 1, i2 = idx ? idx.getX(i + 2) : i + 2;
        _v.fromBufferAttribute(pos, i0).applyMatrix4(o.matrixWorld);
        const ax = _v.x, ay = _v.y, az = _v.z;
        _v.fromBufferAttribute(pos, i1).applyMatrix4(o.matrixWorld);
        const bx = _v.x, by = _v.y, bz = _v.z;
        _v.fromBufferAttribute(pos, i2).applyMatrix4(o.matrixWorld);
        addTriangle(ax, ay, az, bx, by, bz, _v.x, _v.y, _v.z);
      }
    });
  };
  for (const s of sources) bake(s);

  const candidateArrays = (x, z, r) => {
    const x0 = Math.floor((x - r) / cell), x1 = Math.floor((x + r) / cell);
    const z0 = Math.floor((z - r) / cell), z1 = Math.floor((z + r) / cell);
    const out = [];
    for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) {
      const a = cells.get(key(gx, gz));
      if (a) out.push(a);
    }
    return out;
  };

  /** closest point on triangle t (Float64Array of 12) to p — Ericson, scalar */
  const closestOnTri = (t, px, py, pz, out) => {
    const abx = t[3] - t[0], aby = t[4] - t[1], abz = t[5] - t[2];
    const acx = t[6] - t[0], acy = t[7] - t[1], acz = t[8] - t[2];
    const apx = px - t[0], apy = py - t[1], apz = pz - t[2];
    const d1 = abx * apx + aby * apy + abz * apz;
    const d2 = acx * apx + acy * apy + acz * apz;
    if (d1 <= 0 && d2 <= 0) { out[0] = t[0]; out[1] = t[1]; out[2] = t[2]; return; }
    const bpx = px - t[3], bpy = py - t[4], bpz = pz - t[5];
    const d3 = abx * bpx + aby * bpy + abz * bpz;
    const d4 = acx * bpx + acy * bpy + acz * bpz;
    if (d3 >= 0 && d4 <= d3) { out[0] = t[3]; out[1] = t[4]; out[2] = t[5]; return; }
    const vc = d1 * d4 - d3 * d2;
    if (vc <= 0 && d1 >= 0 && d3 <= 0) { const w = d1 / (d1 - d3); out[0] = t[0] + abx * w; out[1] = t[1] + aby * w; out[2] = t[2] + abz * w; return; }
    const cpx = px - t[6], cpy = py - t[7], cpz = pz - t[8];
    const d5 = abx * cpx + aby * cpy + abz * cpz;
    const d6 = acx * cpx + acy * cpy + acz * cpz;
    if (d6 >= 0 && d5 <= d6) { out[0] = t[6]; out[1] = t[7]; out[2] = t[8]; return; }
    const vb = d5 * d2 - d1 * d6;
    if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); out[0] = t[0] + acx * w; out[1] = t[1] + acy * w; out[2] = t[2] + acz * w; return; }
    const va = d3 * d6 - d5 * d4;
    if (va <= 0 && (d4 - d3) >= 0 && (d5 - d6) >= 0) {
      const w = (d4 - d3) / ((d4 - d3) + (d5 - d6));
      out[0] = t[3] + (t[6] - t[3]) * w; out[1] = t[4] + (t[7] - t[4]) * w; out[2] = t[5] + (t[8] - t[5]) * w; return;
    }
    const den = 1 / (va + vb + vc);
    const v2 = vb * den, w2 = vc * den;
    out[0] = t[0] + abx * v2 + acx * w2; out[1] = t[1] + aby * v2 + acy * w2; out[2] = t[2] + abz * v2 + acz * w2;
  };

  const _q = [0, 0, 0];
  const _point = new THREE.Vector3();
  const _normal = new THREE.Vector3();

  /**
   * Nearest point on any solid surface to p, within maxDist.
   * Writes the point to `_point` and the (unoriented) face normal to `_normal`.
   */
  const nearest = (p, maxDist) => {
    const arrs = candidateArrays(p.x, p.z, maxDist);
    let bd = maxDist * maxDist, found = false;
    for (const a of arrs) for (const t of a) {
      const y0 = Math.min(t[1], t[4], t[7]), y1 = Math.max(t[1], t[4], t[7]);
      if (p.y < y0 - maxDist || p.y > y1 + maxDist) continue;
      closestOnTri(t, p.x, p.y, p.z, _q);
      const dx = _q[0] - p.x, dy = _q[1] - p.y, dz = _q[2] - p.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < bd) {
        bd = d2; found = true;
        _point.set(_q[0], _q[1], _q[2]);
        _normal.set(t[9], t[10], t[11]);
      }
    }
    return found ? Math.sqrt(bd) : -1;
  };

  /** winding-agnostic +Y ray parity: is p inside the solid column above it? */
  const insideAbove = (p) => {
    const arrs = candidateArrays(p.x, p.z, UP_CROSS_LIMIT);
    let cross = 0;
    for (const a of arrs) for (const t of a) {
      if (Math.max(t[1], t[4], t[7]) <= p.y) continue;
      const e0 = (t[3] - t[0]) * (p.z - t[2]) - (t[5] - t[2]) * (p.x - t[0]);
      const e1 = (t[6] - t[3]) * (p.z - t[5]) - (t[8] - t[5]) * (p.x - t[3]);
      const e2 = (t[0] - t[6]) * (p.z - t[8]) - (t[2] - t[8]) * (p.x - t[6]);
      if ((e0 >= 0 && e1 >= 0 && e2 >= 0) || (e0 <= 0 && e1 <= 0 && e2 <= 0)) cross++;
    }
    return (cross & 1) === 1;
  };

  const _dir = new THREE.Vector3();

  /**
   * Resolve one fixed step for a FlightController-like body:
   * push the position out of solids and turn the velocity channels into a
   * stable slide / climb-away. Returns the contact record or null.
   */
  const resolve = (f, dt) => {
    let contact = null;
    for (let i = 0; i < iterations; i++) {
      const d = nearest(f.position, radius);
      if (d < 0) break;
      const inside = insideAbove(f.position);
      if (inside) {
        // embedded: exit through the nearest surface point
        if (d > 1e-4) _dir.copy(_point).sub(f.position).normalize();
        else _dir.copy(_normal).negate();
        f.verticalSpeed = 0;
      } else {
        _dir.copy(f.position).sub(_point);
        if (_dir.lengthSq() > 1e-8) _dir.normalize();
        else _dir.copy(_normal);
      }
      f.position.copy(_point).addScaledVector(_dir, radius);
      contact = contact ?? { normal: _dir.clone(), depth: radius - d, inside };
    }
    if (!contact) return null;

    const n = contact.normal;
    if (n.y > 0.55) {
      // ledge / roof / crown: same contract as the terrain floor — ride up
      f.pitch = Math.max(f.pitch, 0.16);
      f.verticalSpeed = Math.max(0, f.verticalSpeed);
      return contact;
    }
    // wall or underside: project the velocity onto the contact plane (slide)
    const cp = Math.cos(f.pitch), sp = Math.sin(f.pitch);
    const vx = Math.sin(f.heading) * cp * f.speed, vy = sp * f.speed, vz = Math.cos(f.heading) * cp * f.speed;
    const vn = vx * n.x + vy * n.y + vz * n.z;
    let sx = vx, sy = vy, sz = vz;
    if (vn < 0) { sx -= vn * n.x; sy -= vn * n.y; sz -= vn * n.z; }
    const horiz = Math.hypot(sx, sz);
    if (horiz > 1) {
      f.heading = Math.atan2(sx, sz);
      const sp2 = Math.hypot(sx, sy, sz);
      f.speed = THREE.MathUtils.clamp(sp2, 8.5, 34);
      f.pitch = Math.asin(THREE.MathUtils.clamp(sy / Math.max(1e-4, sp2), -1, 1));
    } else {
      // head-on: walk the heading onto the wall's horizontal tangent, stop diving
      let tx = -n.z, tz = n.x;
      if (tx * vx + tz * vz < 0) { tx = -tx; tz = -tz; }
      f.heading = Math.atan2(tx, tz);
      f.pitch = Math.max(f.pitch, 0.10);
      f.turnRate = 0;
    }
    f.targetAlt = Math.max(f.targetAlt, f.position.y);
    return contact;
  };

  return {
    resolve,
    nearest: (p, maxDist) => nearest(p, maxDist),
    insideAbove: (p) => insideAbove(p),
    radius,
    get triCount() { return triCount; },
    get cellCount() { return cells.size; },
  };
}
