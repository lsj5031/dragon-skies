import assert from 'node:assert/strict';
import * as T from 'three';
import { createCollision } from '../src/world/collision.js';
import { rectangle, meshFor, witness } from './slopecontact52-witness.mjs';

// A raised finite edge beside the owned floor must not become a pedestal.
// Keep the complete boxes, original cover padding, and actual ramp triangles.
const surfaces = [
  rectangle('floor', [0, 20, 0], [1, 0, 0], [0, 0, 1], 16, 16),
  rectangle('ramp', [0, 21, 8], [1, 0, 0], [0, -.3, 1], 12, 8 * Math.hypot(1, .3)),
];
function run(finite, drop = .005, steps = 60) {
  const c = createCollision({ sources: surfaces.map(meshFor) }), group = new T.Group();
  const body = new T.Mesh(new T.BoxGeometry(.3, .3, .3));
  body.name = 'body'; body.position.set(0, 1.5, 3.8); group.add(body);
  const toe = new T.Mesh(new T.BoxGeometry(.05, .05, .05));
  toe.name = 'toe0'; toe.position.y = -1; group.add(toe);
  const f = { position: new T.Vector3(0, 21.1, 0), state: {}, arrivalRevision: 0,
    perched: true, finiteSupportLanding: finite, speed: 0, verticalSpeed: 0, pitch: 0, targetAlt: 21.1 };
  const d = { group, flight: f };
  group.position.copy(f.position);
  c.beginStep(f); c.protectObject(group, f); c.usePosedBodyEnvelope(f);
  f.position.set(0, 21.1, 0); group.position.copy(f.position); f.arrivalRevision++;
  c.beginStep(f); c.protectObject(group, f);
  c.useAcceptedPoseTransaction(f); c.useContactAwareAdvancement(f);
  c.useExactLimbSupport(f);
  const initial = f.position.toArray();
  let rejected = 0, maxRejectedMove = 0;
  for (let i = 0; i < steps; i++) {
    c.beginStep(f); c.beginPose(d);
    const before = f.position.clone(), bodyBefore = body.position.y;
    body.position.y -= drop;
    const result = c.protectObject(group, f);
    rejected += Number(result.poseRejected);
    assert(f.position.distanceTo(group.position) < 1e-9, 'root and restored presentation stay synchronized');
    if (result.poseRejected) {
      maxRejectedMove = Math.max(maxRejectedMove, before.distanceTo(f.position));
      assert.equal(body.position.y, bodyBefore, 'rollback restores the rejected geometry transform');
      assert(before.distanceTo(f.position) <= .25 + 1e-7, 'restored-pose retreat/lift stays within .25m');
      const again = c.protectObject(group, f);
      assert(!again.recovering && !again.solidSweepBlocked, 'fallback commits sweep-consistent complete cover history');
    }
    assert(witness(group, surfaces).clear, 'complete finite geometry stays clear');
  }
  return { initial, root: f.position.toArray(), bodyY: body.position.y, rejected, maxRejectedMove };
}
const control = run(false), candidate = run(true);
assert(Math.abs(candidate.root[1] - candidate.initial[1]) < 1e-9, 'owned stance must not rise onto the adjacent edge');
assert(candidate.root[2] < -.01, 'actual collision response retreats along support');
assert(candidate.bodyY < 1.3, 'safe animation continues instead of freezing');
assert(control.root[1] > candidate.root[1] + .01, 'default-off control retains its old upward response');
const rollback = run(true, .5, 1);
assert(rollback.rejected > 0, 'large real proposal exercises restored-pose retreat/lift');
console.log(JSON.stringify({ passed: true, control, candidate, rollback }));
