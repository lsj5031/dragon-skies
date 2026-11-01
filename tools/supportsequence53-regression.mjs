import assert from 'node:assert/strict';
import * as T from 'three';
import { FlightController } from '../src/dragon/flight.js';
import { createCollision } from '../src/world/collision.js';
import { rectangle, meshFor, witness } from './slopecontact52-witness.mjs';
import { closeOwnedBrowser } from './supportsequence53-close.mjs';
import './slopecontact52-regression.mjs';

const surfaces = [
  rectangle('floor', [0, 20, 0], [1, 0, 0], [0, 0, 1], 16, 16),
  rectangle('ramp', [0, 21, 8], [1, 0, 0], [0, -.3, 1], 12, 8 * Math.hypot(1, .3)),
];
const collision = createCollision({ sources: surfaces.map(meshFor) });
const unowned = new FlightController({ start: new T.Vector3(0, 28, 3), collision });
unowned.finiteSupportLanding = true;
unowned.perch();
assert.equal(collision.alignExactLimbSupport(unowned), false);
assert.throws(() => collision.useExactLimbSupport(unowned), /Contact-aware accepted poses required/);
const untouched = new FlightController({ start: new T.Vector3(0, 28, 3), collision });
assert.equal(untouched.finiteSupportLanding, false);
assert.equal(untouched.requestLand(), 'water');
for (const [x, z] of [[30, 0], [0, 30], [-9, -9], [7, 11]]) {
  assert.equal(collision.contactSurface(x, z, 28), null, `outside ${x},${z}`);
}
// A nonpaw complete triangle must not receive a contact award. An empty
// footprint is "outside", never zero-gap contact.
const probe = new T.Mesh(new T.BufferGeometry().setFromPoints([
  new T.Vector3(-.3, 20.5, 7), new T.Vector3(.3, 20.5, 7), new T.Vector3(0, 20.5, 8),
]));
probe.name = 'membrane-negative';
assert.equal(witness(probe, surfaces).clear, false);
probe.position.x = 30;
const outside = witness(probe, surfaces);
assert.equal(outside.covered, 0);
assert.equal(outside.minimum, Infinity);
assert.equal(outside.minimum >= 0 && outside.minimum <= .03, false);

function fake(close) {
  const calls = [];
  const child = { pid: 123, exitCode: null, signalCode: null,
    kill(signal) { calls.push(signal); return true; } };
  return { calls, browser: { close, process: () => child, disconnect() { calls.push('disconnect'); } } };
}
const normal = fake(async () => {});
assert.deepEqual(await closeOwnedBrowser(normal.browser, 20), { graceful: true, pid: 123 });
assert.deepEqual(normal.calls, []);
const hanging = fake(() => new Promise(() => {}));
const bounded = await closeOwnedBrowser(hanging.browser, 20);
assert.equal(bounded.timedOut, true);
assert.deepEqual(hanging.calls, ['SIGKILL', 'disconnect']);
const rejected = fake(async () => { throw Error('close failed'); });
assert.equal((await closeOwnedBrowser(rejected.browser, 20)).graceful, false);
assert.deepEqual(rejected.calls, ['SIGKILL', 'disconnect']);
console.log(JSON.stringify({ passed: true, additionalChecks: 18,
  scope: 'unowned, default-off, finite outside, actual nonpaw geometry, graceful/hung/rejected owned-browser close; plus existing20' }));
