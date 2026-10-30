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
 * into a uniform XZ grid of world-space triangles. The flight controller
 * resolves its body sphere; after posing, protectObject covers the player's
 * actual animated triangles with small spheres, including the wing sheets.
 * What is deliberately NOT baked:
 * trees (foliage), surf, ocean, clouds, eggs and their beams — the dragon may
 * pass through those by design, and flying under the delta bridge or through
 * the Jade Mountain arch stays legal because collision follows triangle
 * surfaces, not coarse boxes.
 *
 * Continuity: the simulation is fixed-step at 1/120 s, so at the 34 m/s speed
 * clamp the body advances at most ~0.28 m between collision queries — far
 * below the 3.4 m body radius and below the thinnest solid wall (0.45 m
 * crenellation caps). A sphere query at the post-integration position is
 * therefore bounds body translation between queries. `advance()` drops time
 * debt beyond 10 steps rather than integrating one oversized step. Animated
 * extents are checked after each pose; this is not a continuous deforming-mesh
 * solver and does not establish clearance between arbitrary pose changes.
 *
 * Pushout is winding-agnostic: the rock columns are wound so their face
 * normals point *inward* (they render `DoubleSide`), so the resolve never
 * trusts winding. "Outside" pushes along (centre − nearest surface point);
 * "inside" uses actual +Y ray-hit heights and nonzero winding per connected
 * shell. Reversing a whole shell's winding leaves containment unchanged;
 * inconsistent winding or open shells are not guaranteed solid volumes.
 */

export function createCollision({
  sources = [],
  radius = 3.4,
  cell = 24,
  iterations = 12,
} = {}) {
  const cells = new Map();
  // Small envelope/camera queries should not scan an entire 24 m district.
  // Keep the coarse index for containment and large recovery searches.
  const fineCells = new Map(), fineCell = cell / 4;
  let triCount = 0;
  let componentCount = 0;

  const key = (gx, gz) => gx * 100000 + gz;

  const addTriangle = (ax, ay, az, bx, by, bz, cx, cy, cz, component) => {
    const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
    const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    const nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    const nl = Math.hypot(nx, ny, nz);
    if (nl < 1e-10) return;
    const rec = new Float64Array(20);
    rec[12] = component;
    rec[13] = Math.min(ay, by, cy); rec[14] = Math.max(ay, by, cy);
    rec[16] = Math.min(ax, bx, cx); rec[17] = Math.max(ax, bx, cx);
    rec[18] = Math.min(az, bz, cz); rec[19] = Math.max(az, bz, cz);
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
    for (let gx = Math.floor(rec[16] / fineCell); gx <= Math.floor(rec[17] / fineCell); gx++)
      for (let gz = Math.floor(rec[18] / fineCell); gz <= Math.floor(rec[19] / fineCell); gz++) {
        const k = key(gx, gz);
        let a = fineCells.get(k);
        if (!a) { a = []; fineCells.set(k, a); }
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
      // Material batches merge unrelated closed primitives. Recover connected
      // shells by welded vertices, then test their union, not XOR of all shells.
      const parents = Array.from({ length: n / 3 }, (_, i) => i);
      const find = (i) => {
        while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; }
        return i;
      };
      const vertices = new Map();
      for (let i = 0; i < n; i++) {
        const vi = idx ? idx.getX(i) : i;
        const k = [pos.getX(vi), pos.getY(vi), pos.getZ(vi)].map(v => Math.round(v * 1e5)).join(',');
        const ti = Math.floor(i / 3);
        if (vertices.has(k)) parents[find(ti)] = find(vertices.get(k));
        else vertices.set(k, ti);
      }
      const components = new Map();
      for (let i = 0; i < n; i += 3) {
        const root = find(i / 3);
        if (!components.has(root)) components.set(root, componentCount++);
        const i0 = idx ? idx.getX(i) : i, i1 = idx ? idx.getX(i + 1) : i + 1, i2 = idx ? idx.getX(i + 2) : i + 2;
        _v.fromBufferAttribute(pos, i0).applyMatrix4(o.matrixWorld);
        const ax = _v.x, ay = _v.y, az = _v.z;
        _v.fromBufferAttribute(pos, i1).applyMatrix4(o.matrixWorld);
        const bx = _v.x, by = _v.y, bz = _v.z;
        _v.fromBufferAttribute(pos, i2).applyMatrix4(o.matrixWorld);
        addTriangle(ax, ay, az, bx, by, bz, _v.x, _v.y, _v.z, components.get(root));
      }
    });
  };
  for (const s of sources) bake(s);

  /** Closest point on a baked triangle to p — Ericson, scalar. */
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
  let query = 0;
  const nearest = (p, maxDist) => {
    const stamp = ++query;
    const size = maxDist <= 4 ? fineCell : cell;
    const grid = maxDist <= 4 ? fineCells : cells;
    const x0 = Math.floor((p.x - maxDist) / size), x1 = Math.floor((p.x + maxDist) / size);
    const z0 = Math.floor((p.z - maxDist) / size), z1 = Math.floor((p.z + maxDist) / size);
    let bd = maxDist * maxDist, found = false;
    for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) {
      const a = grid.get(key(gx, gz));
      if (!a) continue;
      for (const t of a) {
        // A triangle can occupy several cells. Visit it once per query.
        if (t[15] === stamp) continue;
        t[15] = stamp;
        // Cell membership is coarse. Reject using the triangle's exact bounds
        // before running the much more expensive closest-point calculation.
        const bx = Math.max(t[16] - p.x, 0, p.x - t[17]);
        const by = Math.max(t[13] - p.y, 0, p.y - t[14]);
        const bz = Math.max(t[18] - p.z, 0, p.z - t[19]);
        if (bx * bx + by * by + bz * bz >= bd) continue;
        closestOnTri(t, p.x, p.y, p.z, _q);
        const dx = _q[0] - p.x, dy = _q[1] - p.y, dz = _q[2] - p.z;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < bd) {
          bd = d2; found = true;
          _point.set(_q[0], _q[1], _q[2]);
          _normal.set(t[9], t[10], t[11]);
        }
      }
    }
    return found ? Math.sqrt(bd) : -1;
  };

  /** +Y ray intersections, one cell and one crossing per shell at shared edges. */
  const insideAbove = (p) => {
    const a = cells.get(key(Math.floor(p.x / cell), Math.floor(p.z / cell)));
    if (!a) return false;
    const hits = new Map();
    for (const t of a) {
      if (Math.abs(t[10]) < 1e-10) continue; // ray parallel to vertical face
      const y = t[1] - (t[9] * (p.x - t[0]) + t[11] * (p.z - t[2])) / t[10];
      if (y <= p.y + 1e-7) continue;
      const e0 = (t[3] - t[0]) * (p.z - t[2]) - (t[5] - t[2]) * (p.x - t[0]);
      const e1 = (t[6] - t[3]) * (p.z - t[5]) - (t[8] - t[5]) * (p.x - t[3]);
      const e2 = (t[0] - t[6]) * (p.z - t[8]) - (t[2] - t[8]) * (p.x - t[6]);
      if ((e0 >= -1e-8 && e1 >= -1e-8 && e2 >= -1e-8) || (e0 <= 1e-8 && e1 <= 1e-8 && e2 <= 1e-8)) {
        let ys = hits.get(t[12]);
        if (!ys) { ys = []; hits.set(t[12], ys); }
        const sign = Math.sign(t[10]);
        if (!ys.some(v => Math.abs(v.y - y) < 1e-6 && v.sign === sign)) ys.push({ y, sign });
      }
    }
    // Nonzero winding also handles touching shells welded into one component:
    // coincident opposite-facing internal faces cancel instead of adding a cut.
    return [...hits.values()].some(ys => ys.reduce((sum, hit) => sum + hit.sign, 0) !== 0);
  };

  const _dir = new THREE.Vector3();
  const sphereDelta = (position, r, d, inside) => {
    _dir.copy(inside ? _point : position).sub(inside ? position : _point);
    if (_dir.lengthSq() < 1e-12) _dir.copy(_normal);
    else _dir.normalize();
    return _dir.multiplyScalar((inside ? d + r : r - d) + 0.002);
  };
  const projectSphere = (position, r = radius) => {
    const inside = insideAbove(position);
    const d = nearest(position, inside ? 256 : r);
    if (d < 0) return null;
    const delta = sphereDelta(position, r, d, inside).clone();
    position.add(delta);
    return delta;
  };

  // Dynamic covers follow fixed triangle ranges, not moving quantization bins.
  // Refit centres/radii continuously and split oversized patches permanently:
  // folding cannot assign distant unfolded vertices to one giant sphere.
  const coverCache = new WeakMap();
  const refitPatch = (node, p, idx, leaves) => {
    if (node.children) {
      for (const child of node.children) refitPatch(child, p, idx, leaves);
      return;
    }
    const center = node.center.set(0, 0, 0);
    for (let i = node.start; i < node.end; i++) {
      const v = idx ? idx.getX(i) : i;
      center.x += p.getX(v); center.y += p.getY(v); center.z += p.getZ(v);
    }
    center.multiplyScalar(1 / (node.end - node.start));
    let r2 = 0;
    for (let i = node.start; i < node.end; i++) {
      const v = idx ? idx.getX(i) : i;
      const x = p.getX(v) - center.x, y = p.getY(v) - center.y, z = p.getZ(v) - center.z;
      r2 = Math.max(r2, x * x + y * y + z * z);
    }
    node.r = Math.sqrt(r2) + 0.03;
    if (node.r > 0.8 && node.end - node.start > 3) {
      const mid = node.start + Math.floor((node.end - node.start) / 6) * 3;
      node.children = [makePatch(node.start, mid), makePatch(mid, node.end)];
      for (const child of node.children) refitPatch(child, p, idx, leaves);
    } else leaves.push(node);
  };
  const makePatch = (start, end) => ({ start, end, center: new THREE.Vector3(), r: 0 });
  const worldCover = [];
  const protectObject = (group, f) => {
    const started = performance.now();
    if (nearest(f.position, 24) < 0) return { ms: performance.now() - started, spheres: 0, pushes: 0 };
    group.updateMatrixWorld(true);
    let coverCount = 0, maxRadius = 0;
    const a = new THREE.Vector3(), b = a.clone(), c = a.clone(), center = a.clone();
    group.traverseVisible(o => {
      if (!o.isMesh || !o.visible || !o.geometry?.attributes.position) return;
      const p = o.geometry.attributes.position, idx = o.geometry.index;
      let cached = coverCache.get(o.geometry);
      if (p.usage === THREE.DynamicDrawUsage || cached?.patches) {
        if (!cached?.patches) {
          const n = idx ? idx.count : p.count;
          cached = { version: -1, patches: [], spheres: [] };
          for (let i = 0; i < n; i += 768) cached.patches.push(makePatch(i, Math.min(n, i + 768)));
          coverCache.set(o.geometry, cached);
        }
        if (cached.version !== p.version) {
          cached.spheres.length = 0;
          for (const patch of cached.patches) refitPatch(patch, p, idx, cached.spheres);
          cached.version = p.version;
        }
      } else if (!cached || cached.version !== p.version) {
        const bins = new Map();
        for (let i = 0, n = idx ? idx.count : p.count; i < n; i += 3) {
          a.fromBufferAttribute(p, idx ? idx.getX(i) : i);
          b.fromBufferAttribute(p, idx ? idx.getX(i + 1) : i + 1);
          c.fromBufferAttribute(p, idx ? idx.getX(i + 2) : i + 2);
          center.copy(a).add(b).add(c).multiplyScalar(1 / 3);
          const x = Math.round(center.x / 0.8), y = Math.round(center.y / 0.8), z = Math.round(center.z / 0.8);
          center.set(x * 0.8, y * 0.8, z * 0.8);
          const r2 = Math.max(center.distanceToSquared(a), center.distanceToSquared(b), center.distanceToSquared(c));
          const k = `${x},${y},${z}`, prev = bins.get(k);
          if (!prev) bins.set(k, { center: center.clone(), r2 });
          else if (r2 > prev.r2) prev.r2 = r2;
        }
        cached = { version: p.version, spheres: [...bins.values()].map(s => ({ center: s.center, r: Math.sqrt(s.r2) + 0.03 })) };
        coverCache.set(o.geometry, cached);
      }
      const scale = o.matrixWorld.getMaxScaleOnAxis();
      for (const s of cached.spheres) {
        const world = worldCover[coverCount] ??= { center: new THREE.Vector3(), r: 0 };
        world.center.copy(s.center).applyMatrix4(o.matrixWorld);
        world.r = s.r * scale;
        maxRadius = Math.max(maxRadius, world.r);
        coverCount++;
      }
    });
    const built = performance.now();
    const offset = new THREE.Vector3(), point = new THREE.Vector3(), deepest = new THREE.Vector3();
    let pushes = 0;
    for (let pass = 0; pass < iterations; pass++) {
      deepest.set(0, 0, 0);
      for (let i = 0; i < coverCount; i++) {
        const s = worldCover[i];
        point.copy(s.center).add(offset);
        const d = nearest(point, s.r);
        if (d < 0) continue;
        // nearest already supplied the surface point and normal. Containment
        // does not overwrite them; do not repeat the same triangle search.
        const delta = sphereDelta(point, s.r, d, insideAbove(point));
        if (delta.lengthSq() > deepest.lengthSq()) deepest.copy(delta);
      }
      if (deepest.lengthSq() < 1e-8) break;
      offset.add(deepest); pushes++;
    }
    f.position.add(offset);
    if (f.state) f.state.altitude = f.position.y;
    group.position.add(offset);
    group.updateMatrixWorld(true);
    if (pushes) {
      f.targetAlt = Math.max(f.targetAlt, f.position.y);
      f.verticalSpeed = Math.max(0, f.verticalSpeed);
    }
    return { ms: performance.now() - started, buildMs: built - started, solveMs: performance.now() - built, spheres: coverCount, pushes, displacement: offset.length(), maxRadius };
  };

  const clipCamera = (origin, position, r = 0.8) => {
    const distance = origin.distanceTo(position);
    if (nearest(origin, distance + r) < 0) return;
    const end = position.clone(), test = origin.clone();
    const steps = Math.max(1, Math.ceil(distance / (r * 0.5)));
    for (let i = 1; i <= steps; i++) {
      test.lerpVectors(origin, end, i / steps);
      if (projectSphere(test, r)) { position.copy(test); return; }
    }
  };

  /**
   * Resolve one fixed step for a FlightController-like body:
   * push the position out of solids and turn the velocity channels into a
   * stable slide / climb-away. Returns the contact record or null.
   */
  const steerContact = (f, heading, pitch, dt) => {
    // A velocity projection is not an instantaneous pose rotation. Rotating
    // a 14 m wingspan in one tick caused metre-scale post-pose recoveries.
    // Keep full positional pushout, but give contact steering finite angular
    // speed. Immediate arrival (dt=0) can establish its pose before rendering.
    const yaw = Math.atan2(Math.sin(heading - f.heading), Math.cos(heading - f.heading));
    f.heading += dt > 0 ? THREE.MathUtils.clamp(yaw, -1.2 * dt, 1.2 * dt) : yaw;
    f.pitch += dt > 0 ? THREE.MathUtils.clamp(pitch - f.pitch, -0.9 * dt, 0.9 * dt) : pitch - f.pitch;
  };
  const resolve = (f, dt) => {
    let contact = null;
    for (let i = 0; i < iterations; i++) {
      const inside = insideAbove(f.position);
      const d = nearest(f.position, inside ? 256 : radius);
      if (d < 0) break;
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
      f.position.copy(_point).addScaledVector(_dir, radius + 0.002);
      contact = contact ?? { normal: _dir.clone(), depth: radius - d, inside };
    }
    if (!contact) return null;

    const n = contact.normal;
    if (n.y > 0.55) {
      // ledge / roof / crown: same contract as the terrain floor — ride up
      steerContact(f, f.heading, Math.max(f.pitch, 0.16), dt);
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
      const sp2 = Math.hypot(sx, sy, sz);
      f.speed = THREE.MathUtils.clamp(sp2, 8.5, 34);
      steerContact(f, Math.atan2(sx, sz), Math.asin(THREE.MathUtils.clamp(sy / Math.max(1e-4, sp2), -1, 1)), dt);
    } else {
      // head-on: walk the heading onto the wall's horizontal tangent, stop diving
      let tx = -n.z, tz = n.x;
      if (tx * vx + tz * vz < 0) { tx = -tx; tz = -tz; }
      steerContact(f, Math.atan2(tx, tz), Math.max(f.pitch, 0.10), dt);
      f.turnRate = 0;
    }
    f.targetAlt = Math.max(f.targetAlt, f.position.y);
    return contact;
  };

  return {
    resolve,
    projectSphere,
    protectObject,
    clipCamera,
    nearest: (p, maxDist) => nearest(p, maxDist),
    insideAbove: (p) => insideAbove(p),
    radius,
    get triCount() { return triCount; },
    get cellCount() { return cells.size; },
    get componentCount() { return componentCount; },
  };
}
