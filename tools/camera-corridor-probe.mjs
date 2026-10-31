/** Diagnostic only. Executed in the actual game, never a replacement gate. */
export function probeCameraCorridors(name) {
  const sweep = typeof name === 'object' ? name : null;
  if (sweep) name = 'flight';
  const { THREE: T, camera } = __three, d = __dragon.instance;
  const root = d.flight.position, collision = __world.collision;
  d.group.updateMatrixWorld(true);
  const crown = [], wings = [], p = new T.Vector3();
  d.group.traverseVisible(o => {
    const a = o.isMesh && o.geometry?.attributes.position;
    if (!a) return;
    for (let i = 0; i < a.count; i++) {
      if ((o.name === 'horns' || o.name === 'crest') && i % 20 === 0)
        crown.push(p.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).clone());
      if (o.name.startsWith('membrane') && i % 23 === 0)
        wings.push(p.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).clone());
    }
  });
  const groups = { root: [root.clone()], head: [d.headGroup.getWorldPosition(new T.Vector3())], crown, wings };
  const world = [__world.map.group, __world.marks.group, __world.rocks.mesh].filter(Boolean);
  const ray = new T.Raycaster(), cpu = [], witnesses = [];
  const bounds = new T.Box3().setFromObject(d.group, true), center = bounds.getCenter(new T.Vector3());
  const corners = [];
  for (const x of [bounds.min.x, bounds.max.x])
    for (const y of [bounds.min.y, bounds.max.y])
      for (const z of [bounds.min.z, bounds.max.z]) corners.push(new T.Vector3(x, y, z));
  const lens = camera.clone(), initial = camera.position.clone(), up = new T.Vector3(0, 1, 0);
  const horizontal = initial.clone().sub(center); horizontal.y = 0; horizontal.normalize();
  const speed = __dragon.state.speed, drift = Math.sin(__three.camRig.t * .11) * .5 + Math.sin(__three.camRig.t * .043 + 2) * .5;
  const high = Math.sin(__three.camRig.t * .077 + 1.1) * .5 + .5;
  const distance = new T.Vector3(-3.9 + drift * 2.2, .9 + high * 1.3,
    -Math.max(9 + speed * .28, d.flight.landing ? 21 : 0)).length();
  const landing = d.flight.landing ? 22 : 0;
  const fit = position => {
    lens.position.copy(position); lens.lookAt(__three.camRig.look);
    lens.rotateZ(-__dragon.state.roll * .08 + Math.sin(__three.camRig.t * .19) * .012);
    lens.updateMatrixWorld(true);
    const tanY = Math.tan(T.MathUtils.degToRad(lens.fov * .5)) * .88, tanX = tanY * lens.aspect;
    let retreat = 0;
    for (const c of corners) {
      const v = c.clone().applyMatrix4(lens.matrixWorldInverse);
      retreat = Math.max(retreat, Math.abs(v.x) / tanX + v.z, Math.abs(v.y) / tanY + v.z, v.z + lens.near + .8);
    }
    const back = new T.Vector3(0, 0, 1).applyQuaternion(lens.quaternion);
    const relative = lens.position.clone().sub(root), along = relative.dot(back);
    if (relative.lengthSq() < landing * landing)
      retreat = Math.max(retreat, -along + Math.sqrt(along * along + landing * landing - relative.lengthSq()));
    lens.position.addScaledVector(back, retreat);
    collision.clipCamera(root, lens.position);
    return lens.position.clone();
  };
  const audit = (position, complete) => {
    const started = performance.now(), counts = {}, first = {};
    for (const [group, points] of Object.entries(groups)) {
      counts[group] = 0;
      for (let i = 0; i < points.length; i++) {
        const direction = points[i].clone().sub(position);
        ray.far = direction.length() - .02; ray.set(position, direction.normalize());
        const hit = ray.intersectObjects(world, true)[0];
        if (!hit) continue;
        counts[group]++;
        first[group] ??= { sample: i, object: hit.object.name, uuid: hit.object.uuid,
          instanceId: hit.instanceId ?? null, point: hit.point.toArray(), distance: hit.distance,
          target: points[i].toArray() };
        if (!complete) break;
      }
    }
    lens.position.copy(position); lens.lookAt(__three.camRig.look);
    lens.rotateZ(-__dragon.state.roll * .08 + Math.sin(__three.camRig.t * .19) * .012);
    lens.updateMatrixWorld(true);
    const clipped = position.clone(); collision.clipCamera(root, clipped);
    const framing = corners.every(c => {
      const v = c.clone().project(lens);
      return Math.abs(v.x) <= .9 && Math.abs(v.y) <= .9 && v.z > -1 && v.z < 1;
    });
    const correction = clipped.distanceTo(position), ground = position.y - __ground(position.x, position.z);
    const pass = Object.values(counts).every(n => n === 0) && framing &&
      correction < 1e-5 && ground >= .8 && position.distanceTo(root) >= landing - 1e-6;
    cpu.push(performance.now() - started);
    return { pass, counts, first, framing, correction, ground, position: position.toArray() };
  };
  // Five existing shoulders, not a search over new angles or triangle budgets.
  const shoulders = [[0, .5], [Math.PI / 2, .5], [-Math.PI / 2, .5], [Math.PI, .5], [0, 1]];
  const nodes = [{ name: 'actual', ...audit(initial, true) }];
  // Do not enumerate alternatives during unobstructed approach/coast.
  const explore = name === 'rest' || name.startsWith('takeoff') || name === 'flight';
  for (const [yaw, elevation] of explore ? shoulders : []) {
    const position = center.clone().add(horizontal.clone().applyAxisAngle(up, yaw)
      .addScaledVector(up, elevation).normalize().multiplyScalar(distance));
    let candidate = fit(position);
    if (sweep) {
      const from = new T.Vector3().fromArray(sweep.startOffset), to = candidate.clone().sub(root);
      const direction = from.clone().normalize().lerp(to.clone().normalize(), sweep.fraction);
      candidate = fit(root.clone().add(direction.normalize().multiplyScalar(
        T.MathUtils.lerp(from.length(), to.length(), sweep.fraction))));
    }
    const node = { name: `shoulder:${yaw}:${elevation}`, ...audit(candidate, true) };
    if (sweep) {
      const previous = new T.Vector3().fromArray(sweep.previous[nodes.length - 1]);
      const clipped = candidate.clone(); collision.clipCamera(previous, clipped);
      node.lensSweepCorrection = clipped.distanceTo(candidate);
      node.pass &&= node.lensSweepCorrection < 1e-5;
    }
    nodes.push(node);
  }
  const edges = [];
  // Only edges with clear endpoints can be part of a zero-obstruction corridor.
  // A bounded star from the actual lens. Three interior configurations per
  // shoulder, on a radial arc rather than chords that violate the 22m landing
  // constraint by construction. This is not an exhaustive path search.
  for (let a = 0; a < nodes.length; a++) for (let b = a + 1; b < nodes.length; b++) {
    if (sweep) continue;
    if (a !== 0) continue;
    if (!nodes[a].pass || !nodes[b].pass) continue;
    const start = new T.Vector3().fromArray(nodes[a].position), end = new T.Vector3().fromArray(nodes[b].position);
    const from = start.clone().sub(root), to = end.clone().sub(root);
    const edge = { a, b, checks: [], pass: true };
    let previous = start;
    for (let i = 1; i <= 4 && edge.pass; i++) {
      const fraction = i / 4;
      const direction = from.clone().normalize().lerp(to.clone().normalize(), fraction);
      if (direction.lengthSq() < 1e-8) { edge.pass = false; edge.antipodal = true; break; }
      const position = root.clone().add(direction.normalize().multiplyScalar(
        T.MathUtils.lerp(from.length(), to.length(), fraction)));
      const swept = position.clone(); collision.clipCamera(previous, swept);
      const check = audit(position, false);
      check.lensSweepCorrection = swept.distanceTo(position);
      check.pass &&= check.lensSweepCorrection < 1e-5;
      edge.checks.push({ fraction, ...check });
      if (!check.pass) { edge.pass = false; witnesses.push({ a, b, fraction, ...check }); }
      previous = position;
    }
    edges.push(edge);
  }
  return { samples: Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, v.length])),
    nodes, edges, witnesses, cpuMs: cpu,
    limitation: 'Frozen actual pose, finite intermediate sightlines, not a continuous-time visibility proof or a production camera.' };
}
