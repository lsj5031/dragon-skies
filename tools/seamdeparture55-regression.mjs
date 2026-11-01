import assert from 'node:assert/strict';
import * as T from 'three';
import { createCollision } from '../src/world/collision.js';
import { rectangle, meshFor } from './slopecontact52-witness.mjs';

// A finite lip blocks forward travel, not the separating part of takeoff.
// Every move still uses the complete accepted padded cover, including ceilings.
function run(enabled, ceiling = false) {
  const surfaces = [
    rectangle('floor', [0, 20, 0], [1, 0, 0], [0, 0, 1], 16, 16),
    rectangle('ramp', [0, 21, 8], [1, 0, 0], [0, -.3, 1], 12, 8 * Math.hypot(1, .3)),
    ...(ceiling ? [rectangle('ceiling', [0, 22.3, 0], [1, 0, 0], [0, 0, 1], 16, 16)] : []),
  ];
  const c = createCollision({ sources: surfaces.map(meshFor) }), group = new T.Group();
  const body = new T.Mesh(new T.BoxGeometry(.3, .3, .3)); body.name = 'body'; group.add(body);
  const toe = new T.Mesh(new T.BoxGeometry(.05, .05, .05));
  toe.name = 'toe0'; toe.position.set(0, -1.8, -5); group.add(toe);
  const f = { position: new T.Vector3(0, 21.9, 3.6), state: {}, arrivalRevision: 0,
    perched: false, finiteSupportLanding: enabled, speed: 13, verticalSpeed: 1, pitch: .1, targetAlt: 28 };
  group.position.copy(f.position);
  c.beginStep(f); c.protectObject(group, f); c.usePosedBodyEnvelope(f);
  f.position.set(0, 21.9, 3.6); group.position.copy(f.position); f.arrivalRevision++;
  c.beginStep(f);
  c.protectObject(group, f); c.useAcceptedPoseTransaction(f); c.useContactAwareAdvancement(f);
  c.useExactLimbSupport(f);
  const start = f.position.clone();
  for (let i = 0; i < 30; i++) {
    const before = f.position.clone();
    c.beginStep(f); f.position.add(new T.Vector3(0, .03, .2)); c.resolve(f, 1 / 120);
    group.position.copy(f.position);
    const result = c.protectObject(group, f);
    if (process.env.LIPMOTION_TRACE) console.log(JSON.stringify({ enabled, ceiling, i, root: f.position.toArray(), result }));
    assert(f.position.y <= before.y + .03 + 1e-9, 'collision never authors extra takeoff lift');
    assert(f.position.distanceTo(before) <= Math.hypot(.03, .2) + .002,
      'takeoff cannot gain travel beyond intent plus existing overlap-response skin');
    assert(!result.recovering && !result.solidSweepBlocked,
      `accepted cover history remains sweep-consistent: ${JSON.stringify({ enabled, ceiling, i, root: f.position.toArray(), result })}`);
    for (const s of surfaces) {
      const mesh = meshFor(s), p = mesh.geometry.attributes.position, idx = mesh.geometry.index;
      for (let t = 0; t < idx.count; t += 3) {
        const tri = new T.Triangle(...[0, 1, 2].map(k => new T.Vector3().fromBufferAttribute(p, idx.getX(t + k))));
        for (const actor of [body, toe])
          assert(!new T.Box3().setFromObject(actor, true).intersectsTriangle(tri),
            'complete axis-aligned box actor does not intersect an actual finite triangle');
      }
    }
    if (ceiling) assert(new T.Box3().setFromObject(group, true).max.y < 22.3, 'ceiling still blocks the complete actor');
  }
  return { start: start.toArray(), root: f.position.toArray() };
}
const control = run(false), candidate = run(true), ceiling = run(true, true);
console.log(JSON.stringify({ control, candidate, ceiling }));
assert(candidate.root[1] > candidate.start[1] + .85, 'blocked forward motion must retain separating takeoff ascent');
assert(candidate.root[2] > 4.5, 'actor clears the actual raised lip');
assert(control.root[1] < candidate.root[1] - .3, 'default-off behavior remains unchanged');
assert(ceiling.root[1] < 22.15, 'separating slide cannot bypass an overhead solid');
console.log(JSON.stringify({ passed: true, control, candidate, ceiling }));
