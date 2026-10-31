// DEV inspection only. No controller, geometry, collision or pose is changed.
export function contactInterval(bodyMinimumShift, footGaps, tolerance = .06) {
  const intervals = footGaps.map((gap, leg) => ({ leg, lo: -gap, hi: tolerance - gap }));
  const lo = Math.max(bodyMinimumShift, ...intervals.map(i => i.lo));
  const hi = Math.min(...intervals.map(i => i.hi));
  return { requiredBodyShift: bodyMinimumShift, intervals, lo, hi,
    feasible: lo <= hi, deficit: Math.max(0, lo - hi) };
}
export function measureBodyCalibration({ dragon: d, collision: c, THREE, covers = [], source = null }) {
  d.group.updateMatrixWorld(true);
  const f = d.flight, rows = [], v = new THREE.Vector3();
  const feet = Array.from({ length: 4 }, (_, leg) => ({ leg, minimum: Infinity }));
  const floorHit = source ? new THREE.Raycaster(f.position.clone(),
    new THREE.Vector3(0, -1, 0), 0, 100).intersectObject(source, true)
    .find(h => h.face.normal.clone().transformDirection(h.object.matrixWorld).y > .99) : null;
  const plane = floorHit ? new THREE.Plane().setFromNormalAndCoplanarPoint(
    floorHit.face.normal.clone().transformDirection(floorHit.object.matrixWorld), floorHit.point) : null;
  let uncoveredTriangles = 0, measuredTriangles = 0;
  const contained = (tri, spheres, depth = 0) => {
    if (spheres.some(s => tri.every(v => (v.x-s.center[0])**2 +
      (v.y-s.center[1])**2 + (v.z-s.center[2])**2 <= (s.r+1e-6)**2))) return true;
    if (depth === 8) return false;
    const [a,b,c] = tri, ab = a.clone().add(b).multiplyScalar(.5),
      bc = b.clone().add(c).multiplyScalar(.5), ca = c.clone().add(a).multiplyScalar(.5);
    return [[a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]].every(t => contained(t,spheres,depth+1));
  };
  d.group.traverseVisible(o => {
    if (!o.isMesh || !o.geometry?.attributes.position) return;
    const p = o.geometry.attributes.position, box = new THREE.Box3();
    let radial = 0, low = null, vertex = -1, floor = null, planeGap = Infinity;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      box.expandByPoint(v);
      radial = Math.max(radial, v.distanceTo(f.position));
      if (plane) planeGap = Math.min(planeGap, plane.distanceToPoint(v));
      if (!low || v.y < low[1]) { low = v.toArray(); vertex = i; }
    }
    floor = c.contactHeight(low[0], low[2], f.position.y);
    const spheres = covers.filter(s => s.mesh === o.name);
    const idx = o.geometry.index, tri = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (let i = 0; i < (idx?.count ?? p.count); i += 3) {
      for (let j = 0; j < 3; j++) tri[j].fromBufferAttribute(p, idx ? idx.getX(i+j) : i+j).applyMatrix4(o.matrixWorld);
      measuredTriangles++;
      // A sphere is convex: containing all three vertices contains the full
      // triangle, not merely a sampled set of surface points.
      if (!contained(tri, spheres)) uncoveredTriangles++;
    }
    const limb = /^(?:leg|toe|footclaw)(\d)/.exec(o.name);
    const row = { mesh: o.name, vertices: p.count,
      triangles: (o.geometry.index?.count ?? p.count) / 3,
      min: box.min.toArray(), max: box.max.toArray(), rootRelativeMinY: box.min.y - f.position.y,
      maximumRootDistance: radial, outsideNominalSphere: radial > 3.4,
      independentPlaneGap: plane ? planeGap : null,
      lowest: { point: low, vertex, floor, gap: low[1] - floor },
      category: limb ? 'limb' : o === d.bodyMesh ? 'body-including-keel' :
        d.headGroup.getObjectById(o.id) ? 'head' : 'other' };
    rows.push(row);
    if (limb && row.lowest.gap < feet[+limb[1]].minimum)
      Object.assign(feet[+limb[1]], { minimum: row.lowest.gap, mesh: o.name, point: low, floor });
  });
  const body = rows.filter(r => r.category !== 'limb');
  const requiredBodyShift = Math.max(...body.map(r => .03 - r.lowest.gap));
  const interval = contactInterval(requiredBodyShift, feet.map(f => f.minimum));
  const posed = d.rig.pose(f.controls, f.t);
  const limbs = posed.legs.map((leg, index) => {
    const [hip, knee, ankle, paw] = leg.joints;
    const socket = hip.clone(); if (index < 2) socket.y -= .12 * d._supportBlend;
    socket.applyMatrix4(d.group.matrixWorld);
    const floor = c.contactHeight(socket.x, socket.z, f.position.y);
    const reach = (hip.distanceTo(knee) + knee.distanceTo(ankle)) * .99 + ankle.distanceTo(paw);
    return { leg: index, socket: socket.toArray(), reach, floor,
      maximumRootY: floor + .03 + reach - (socket.y - f.position.y) };
  });
  const coverRows = covers.map(s => ({ ...s,
    floor: c.contactHeight(s.center[0], s.center[2], f.position.y),
    minimumY: s.center[1] - s.r }));
  return { nominalRadius: c.radius, root: f.position.toArray(), rows, feet, limbs,
    totals: { meshes: rows.length, triangles: rows.reduce((n, r) => n + r.triangles, 0),
      coverActors: coverRows.length, coversByMesh: Object.fromEntries(rows.map(r =>
        [r.mesh, coverRows.filter(s => s.mesh === r.mesh).length])) },
    coverRows, samePoseRigidTranslation: interval,
    independent: { plane: plane ? { normal: plane.normal.toArray(), constant: plane.constant,
      source: floorHit.object.name, triangle: floorHit.faceIndex, point: floorHit.point.toArray(),
      vertices: ['a','b','c'].map(k => new THREE.Vector3().fromBufferAttribute(
        floorHit.object.geometry.attributes.position, floorHit.face[k]).applyMatrix4(floorHit.object.matrixWorld).toArray()) } : null,
      minimumNonLimbPlaneGap: Math.min(...body.map(r => r.independentPlaneGap ?? Infinity)),
      measuredTriangles, uncoveredTriangles,
      scope: 'Exact triangle containment in observed covers; signed distance to actual authored horizontal support plane, not all-map distance.' },
    warning: 'Bounds and horizontal support witnesses, not general triangle-distance or global safety proof.' };
}
