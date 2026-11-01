import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import * as T from 'three';
import { Dragon } from '../src/dragon/dragon.js';
import { FlightController, MODE } from '../src/dragon/flight.js';
import { createCollision } from '../src/world/collision.js';
import { rectangle, meshFor, witness } from './slopecontact52-witness.mjs';

const root = new URL('../', import.meta.url);
const base = 'bc0c0f54383ece15eeed57941323a8663a4517a8';
const surfaces = [
  rectangle('floor', [0, 20, 0], [1, 0, 0], [0, 0, 1], 16, 16),
  rectangle('ramp', [0, 21, 8], [1, 0, 0], [0, -.3, 1], 12, 8 * Math.hypot(1, .3)),
];
function setup(create = createCollision, terrain = null) {
  const c = create({ sources: surfaces.map(meshFor), terrain });
  const d = new Dragon({ lod: 'near', start: new T.Vector3(0, 28, 3),
    ground: () => -40, collision: c });
  const f = d.flight;
  f._snapshot(); d.repose(0);
  c.beginStep(f); c.protectObject(d.group, f); c.usePosedBodyEnvelope(f);
  c.beginStep(f); c.protectObject(d.group, f);
  const stop = c.useAcceptedPoseTransaction(f);
  c.useContactAwareAdvancement(f);
  return { c, d, f, stop };
}
const { c, d, f, stop } = setup();
assert.equal(f._floor(), 29, 'default retains finite-top safety margin');
f.finiteSupportLanding = true;
assert.equal(f._floor(), 29, 'automatic and neutral flight retain historical avoidance');
f.input = { turn: 0, pitch: -1, sprint: false, manual: true };
assert.equal(f._floor(), 5, 'owned finite solid must not become terrain altitude intent');
assert.equal(c.contactHeight(0, 3, 28), 20, 'finite top remains a landing support');
assert.equal(c.contactSurface(30, 30, 28), null, 'outside still has no finite support');
f.speed = 13; f.manualBlend = 1;
f.input = { turn: 0, pitch: -1, sprint: false, manual: true };
c.beginStep(f); c.beginPose(d); d.update(1 / 120);
assert(f.pitch < 0, 'actual Dragon dive intent is not replaced by finite-top ascent');
const envelope = c.protectObject(d.group, f);
assert(envelope.accepted && !envelope.solidSweepBlocked);
const geometry = witness(d.group, surfaces);
assert.equal(geometry.triangles, 79088);
assert(geometry.clear, `actual complete Dragon remains clear: ${JSON.stringify(geometry)}`);
stop();
assert.equal(f._floor(), 29, 'revoking accepted-pose ownership restores historical safety');

const terrain = meshFor(rectangle('terrain', [0, 20, 0], [1, 0, 0], [0, 0, 1], 100, 100));
const grounded = setup(createCollision, terrain);
grounded.f.finiteSupportLanding = true;
grounded.f.input = { turn: 0, pitch: -1, sprint: false, manual: true };
assert.equal(grounded.f._floor(), 29, 'real rendered terrain keeps the unchanged safety margin');
const unowned = new Dragon({ start: new T.Vector3(0, 28, 3), ground: () => -40, collision: c });
unowned.flight.finiteSupportLanding = true;
unowned.flight.input = { turn: 0, pitch: -1, sprint: false, manual: true };
assert.equal(unowned.flight._floor(), 29, 'flag alone cannot transfer clearance ownership');

// The same finite raised lip as the retained ascent/ceiling regression.
// Geometric near-contact still requests the existing safety response.
const lip = createCollision({ sources: surfaces.map(meshFor) }), box = new T.Group();
const body = new T.Mesh(new T.BoxGeometry(.3, .3, .3)); body.name = 'body'; box.add(body);
const toe = new T.Mesh(new T.BoxGeometry(.05, .05, .05));
toe.name = 'toe0'; toe.position.set(0, -1.8, -5); box.add(toe);
const owner = new FlightController({ start: new T.Vector3(0, 21.9, 3.6),
  ground: () => -40, collision: lip, speed: 24 });
owner.finiteSupportLanding = true;
owner.input = { turn: 0, pitch: -1, manual: true, sprint: false };
box.position.copy(owner.position);
lip.beginStep(owner); lip.protectObject(box, owner); lip.usePosedBodyEnvelope(owner);
owner.position.set(0, 21.9, 3.6); box.position.copy(owner.position); owner.arrivalRevision++;
lip.beginStep(owner); lip.protectObject(box, owner); lip.useAcceptedPoseTransaction(owner);
const release = lip.useContactAwareAdvancement(owner);
lip.useExactLimbSupport(owner);
assert(lip.finiteFlightBlocked(owner, 1 / 120), 'real next horizontal cover sweep sees raised finite lip');
owner.manualBlend = 1; owner.input = { turn: 0, pitch: -1, manual: true, sprint: false };
lip.beginStep(owner); owner.update(1 / 120);
assert.equal(owner.mode, MODE.CLIMB, 'finite safety ascent must not retain dive thrust/posture');
assert(owner.pitch > 0, 'near-contact recovery retains the existing ascent response');
owner.finiteSupportLanding = false;
assert.equal(lip.finiteFlightBlocked(owner, 1 / 120), false, 'default retains historical intent');
owner.finiteSupportLanding = true; release();
assert.equal(lip.finiteFlightBlocked(owner, 1 / 120), false, 'revocation restores historical ownership');

const moduleURL = source => 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
const oldSource = execFileSync('git', ['-C', root.pathname, 'show', `${base}:src/dragon/flight.js`],
  { encoding: 'utf8' }).replace("from 'three'", `from ${JSON.stringify(import.meta.resolve('three'))}`)
  .replace("'./util.js'", JSON.stringify(new URL('../src/dragon/util.js', import.meta.url).href));
const old = await import(moduleURL(oldSource));
const dragons = [setup().d, setup().d];
Object.setPrototypeOf(dragons[0].flight, old.FlightController.prototype);
const semantic = value => JSON.parse(JSON.stringify(value, (key, item) =>
  /^(?:ms|buildMs|solveMs|snapshotMs|transactionMs)$/.test(key) ? undefined : item));
for (let i = 0; i < 12; i++) {
  const rows = dragons.map(dragon => {
    const f = dragon.flight, c = f.collision;
    if (i === 0) f.perch();
    if (i === 6) { f.takeOff(); f.input = { turn: 0, pitch: -1, manual: true, sprint: false }; }
    c.beginStep(f); dragon.update(1 / 120);
    const envelope = semantic(c.protectObject(dragon.group, f));
    const meshes = [];
    dragon.group.traverseVisible(o => {
      if (o.isMesh) meshes.push([o.name, Array.from(o.geometry.attributes.position.array),
        o.position.toArray(), o.quaternion.toArray()]);
    });
    return { root: f.position.toArray(), controls: { ...f.controls }, envelope,
      meshSHA256: createHash('sha256').update(JSON.stringify(meshes)).digest('hex') };
  });
  assert.deepEqual(rows[1], rows[0], `default actual Dragon base parity step ${i}`);
}
const source = readFileSync(new URL('../src/world/collision.js', import.meta.url), 'utf8');
const mutantSource = source.replace('usesFiniteFlightClearance(f) ?', 'false ?');
assert.notEqual(mutantSource, source);
const mutant = await import(moduleURL(mutantSource.replace("from 'three'",
  `from ${JSON.stringify(import.meta.resolve('three'))}`)));
const negative = setup(mutant.createCollision);
negative.f.finiteSupportLanding = true;
negative.f.input = { turn: 0, pitch: -1, sprint: false, manual: true };
assert.equal(negative.f._floor(), 29, 'removing ownership correction restores conflicting finite-top intent');
negative.f.speed = 13; negative.f.manualBlend = 1;
negative.f.input = { turn: 0, pitch: -1, sprint: false, manual: true };
negative.c.beginStep(negative.f); negative.c.beginPose(negative.d);
negative.d.update(1 / 120);
assert(negative.f.pitch > 0, 'removal mutant restores actual climb against held dive intent');
console.log(JSON.stringify({ passed: true, base, productionDefaultMatchedSteps: 12,
  actualTriangles: geometry.triangles, mutationKilled: true,
  scope: 'finite versus terrain clearance ownership, revoke/unowned/default and actual Dragon intent' }));
