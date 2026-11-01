import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as T from 'three';
import { createCollision } from '../src/world/collision.js';

const fixture = JSON.parse(readFileSync(new URL('./rootslide59-jaw.json', import.meta.url)));
const vector = a => new T.Vector3(...a);
const wall = (axis, at) => {
  const m = new T.Mesh(new T.PlaneGeometry(20, 20));
  m.position.copy(vector(fixture.center));
  if (axis === 'x') m.rotation.y = Math.PI / 2;
  if (axis === 'y') m.rotation.x = Math.PI / 2;
  m.position[axis] = at;
  return m;
};
function run({ enabled = true, extra = [], move = fixture.move, count = 30, tangent = false,
  create = createCollision, rejectPose = false, dt = 1 / 120 } = {}) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(fixture.position, 3));
  geometry.setIndex(fixture.index);
  const jaw = new T.Mesh(geometry); jaw.name = 'jaw';
  jaw.matrixAutoUpdate = false;
  const group = new T.Group(); group.position.copy(vector(fixture.root));
  jaw.matrix.fromArray(fixture.matrix);
  jaw.matrix.premultiply(new T.Matrix4().makeTranslation(...fixture.root.map(v => -v)));
  group.add(jaw);
  const solid = new T.Mesh(new T.BufferGeometry());
  solid.geometry.setAttribute('position', new T.Float32BufferAttribute(fixture.triangle.flat(), 3));
  const c = create({ sources: [solid, ...extra] });
  const f = { position: vector(fixture.root), state: {}, arrivalRevision: 0,
    finiteSupportLanding: enabled, perched: false, speed: 13, verticalSpeed: 1, pitch: .1, targetAlt: 128 };
  c.beginStep(f); c.protectObject(group, f); c.usePosedBodyEnvelope(f);
  f.position.copy(vector(fixture.root)); group.position.copy(f.position);
  c.beginStep(f); c.protectObject(group, f);
  c.useAcceptedPoseTransaction(f); c.useContactAwareAdvancement(f);
  const initial = c.inspectRootSweep(f, f.position.clone().add(vector(fixture.move)));
  assert.equal(initial.covers, 1);
  assert(Math.abs(initial.blockers[0].radius - fixture.radius) < 1e-10, 'exact original padded jaw cover');
  if (!extra.length)
    assert(Math.abs(initial.blockers[0].fraction - fixture.fraction) < 1e-9, 'exact original lip contact');
  const rows = [];
  for (let i = 0; i < count; i++) {
    const before = f.position.clone(), requested = vector(move);
    const ascent = before.clone().add(new T.Vector3(0, requested.y, 0));
    const feasible = c.inspectRootSweep(f, ascent).blockers.length === 0;
    c.beginStep(f); f.position.add(requested); c.resolve(f, dt);
    const actual = f.position.clone().sub(before);
    assert(actual.length() <= requested.length() + 1e-9, 'unchanged travel bound');
    assert(actual.y <= requested.y + 1e-9, 'no authored lift');
    if (enabled && feasible)
      assert(Math.abs(actual.y - requested.y) < 1e-9, `feasible requested ascent retained at step ${i}`);
    if (tangent && feasible)
      assert(Math.abs(actual.x - requested.x) < 1e-9, 'feasible wall tangent retained');
    assert.equal(c.inspectRootSweep(f, f.position).blockers.length, 0, 'resolved direct complete-cover sweep');
    const resolved = f.position.clone(), saved = geometry.attributes.position.array.slice();
    if (rejectPose) {
      c.beginPose({ flight: f, group });
      const p = geometry.attributes.position;
      for (let j = 0; j < p.count; j++) p.setZ(j, p.getZ(j) + 4);
      p.needsUpdate = true;
    }
    group.position.copy(f.position);
    const accepted = c.protectObject(group, f);
    assert(accepted.accepted && !accepted.recovering && !accepted.solidSweepBlocked);
    if (rejectPose) {
      assert(accepted.poseRejected, 'unsafe pending pose rejected');
      assert.deepEqual(f.position.toArray(), resolved.toArray(), 'safe resolved root survives pose rollback');
      assert.deepEqual(geometry.attributes.position.array, saved, 'complete jaw geometry restored');
    }
    rows.push(actual.toArray());
  }
  return rows;
}
const control = run({ enabled: false });
const candidate = run();
const highdt = run({ move: fixture.move.map(v => v * 12), dt: .1, count: 10 });
const ceiling = run({ extra: [wall('y', fixture.center[1] + fixture.radius + .003)] });
const wallSlide = run({ extra: [wall('z', fixture.center[2] + fixture.radius + .003)],
  move: [.01, fixture.move[1], fixture.move[2]], tangent: true });
const corner = run({ extra: [wall('x', fixture.center[0] + fixture.radius + .003),
  wall('y', fixture.center[1] + fixture.radius + .003)],
  move: [.01, fixture.move[1], fixture.move[2]] });
const rollback = run({ extra: [wall('y', fixture.center[1] + fixture.radius + .003)],
  count: 3, rejectPose: true });
assert(candidate.reduce((sum, r) => sum + r[1], 0) > control.reduce((sum, r) => sum + r[1], 0));
const base = 'd45810c07a67f6f586933e287fd16f7d01c376b3';
const source = execFileSync('git', ['-C', new URL('../', import.meta.url).pathname,
  'show', `${base}:src/world/collision.js`], { encoding: 'utf8' })
  .replace("from 'three'", `from ${JSON.stringify(import.meta.resolve('three'))}`);
const old = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
assert.deepEqual(run({ enabled: false, create: old.createCollision }), control,
  'exact trusted-base default response parity');
assert.throws(() => run({ create: old.createCollision,
  extra: [wall('y', fixture.center[1] + fixture.radius + .003)] }),
  /feasible requested ascent retained/, 'trusted-base removal negative must fail behavior');
console.log(JSON.stringify({ passed: true, cases: ['exact-jaw-lip', 'highdt', 'ceiling', 'wall-tangent', 'corner', 'rollback', 'default-off'],
  base, defaultParitySteps: control.length, removalNegativeKilled: true,
  candidate, highdt, ceiling, wallSlide, corner, rollback }));
