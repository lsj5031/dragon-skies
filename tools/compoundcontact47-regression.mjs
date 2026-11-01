import assert from 'node:assert/strict';
import * as T from 'three';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createCollision } from '../src/world/collision.js';
import { Dragon } from '../src/dragon/dragon.js';

// Pin the failing ownership boundary: unchanged geometry version, but a
// different world-space relationship to the registered support plane.
const oldPath = process.argv[2], out = process.argv[3];
const oldSource = readFileSync(oldPath, 'utf8');
const old = await import('data:text/javascript;base64,' + Buffer.from(oldSource.replace(
  "from 'three'", `from ${JSON.stringify(import.meta.resolve('three'))}`)).toString('base64'));
function exercise(create, exact, intersect = false) {
  const floor = new T.Mesh(new T.PlaneGeometry(100, 100).rotateX(-Math.PI / 2));
  const c = create({ sources: [floor] }), group = new T.Group();
  const geometry = new T.CylinderGeometry(.02, .02, .8, 12, 8).rotateZ(Math.PI / 2);
  const wing = new T.Mesh(geometry); wing.name = 'finger0-3'; group.add(wing);
  const radius = Math.hypot(.4, .02) + .03;
  wing.position.y = radius + .003 - 8;
  group.position.y = 8;
  const f = { position: group.position.clone(), arrivalRevision: 0,
    speed: 0, verticalSpeed: 0, pitch: 0, targetAlt: 8 };
  const d = { group, flight: f };
  c.beginStep(f); c.protectObject(group, f);
  c.usePosedBodyEnvelope(f); f.position.y = group.position.y = 8;
  c.beginStep(f); c.protectObject(group, f);
  c.useAcceptedPoseTransaction(f); c.useContactAwareAdvancement(f);
  if (exact) c.useExactLimbSupport(f);
  const seed = c.protectObject(group, f);
  const version = geometry.attributes.position.version;
  c.beginStep(f); c.beginPose(d);
  wing.position.y -= intersect ? .6 : .0023;
  const envelope = c.protectObject(group, f);
  group.updateMatrixWorld(true);
  const minimum = new T.Box3().setFromObject(group, true).min.y;
  return { seed, envelope, minimum, version,
    unchangedVersion: geometry.attributes.position.version === version,
    root: f.position.toArray(), presentation: wing.position.toArray() };
}
const before = exercise(old.createCollision, true), after = exercise(createCollision, true);
assert(before.envelope.poseRejected, 'old coarse support-relative cover rejects the clear pose');
assert.equal(after.seed.spheres, 1, 'initial airborne partition remains unchanged');
assert(after.envelope.accepted && !after.envelope.poseRejected && !after.envelope.recovering);
assert(after.minimum > .03 && after.unchangedVersion, 'no geometry edit or lost padding');
const actualIntersection = exercise(createCollision, true, true);
assert(actualIntersection.minimum >= 0, 'actual floor penetration is not presented');
assert(actualIntersection.envelope.poseRejected || actualIntersection.envelope.displacement > 0);
// No exact support means the original default behavior, including its rejection.
const defaultBefore = exercise(old.createCollision, false), defaultAfter = exercise(createCollision, false);
const semantic = row => JSON.parse(JSON.stringify(row, (key, value) =>
  /^(?:ms|buildMs|solveMs|snapshotMs|transactionMs)$/.test(key) ? undefined : value));
assert.deepEqual(semantic(defaultAfter), semantic(defaultBefore), 'exact default differential');
const defaults = [old.createCollision, createCollision].map(create => {
  const floor = new T.Mesh(new T.PlaneGeometry(100, 100).rotateX(-Math.PI / 2));
  const collision = create({ sources: [floor] });
  return new Dragon({ lod: 'near', start: new T.Vector3(0, 8, 0), ground: () => 0, collision });
});
for (let i = 0; i < 12; i++) {
  const rows = defaults.map(d => {
    if (i === 0) d.flight.perch();
    if (i === 6) d.flight.takeOff();
    d.flight.collision.beginStep(d.flight); d.update(1 / 120);
    const envelope = d.flight.collision.protectObject(d.group, d.flight);
    const meshes = [];
    d.group.traverseVisible(o => { if (o.isMesh) meshes.push([o.name,
      Array.from(o.geometry.attributes.position.array), o.position.toArray(), o.quaternion.toArray()]); });
    return { root: d.flight.position.toArray(), controls: { ...d.controls }, envelope: semantic(envelope),
      meshSHA256: createHash('sha256').update(JSON.stringify(meshes)).digest('hex') };
  });
  assert.deepEqual(rows[1], rows[0], 'actual Dragon production-default differential step ' + i);
}
const currentSource = readFileSync(new URL('../src/world/collision.js', import.meta.url), 'utf8');
const mutations = [];
for (const [name, source] of [
  ['geometry-version-only cache', currentSource.replace('cached.version !== p.version || supportSplit',
    'cached.version !== p.version')],
  ['airborne-only partition', currentSource.replace('node.r > limit || supportSplit?.(node)', 'node.r > limit')],
]) {
  assert.notEqual(source, currentSource, 'mutation applied');
  const mutant = await import('data:text/javascript;base64,' + Buffer.from(source.replace(
    "from 'three'", `from ${JSON.stringify(import.meta.resolve('three'))}`)).toString('base64'));
  const result = exercise(mutant.createCollision, true);
  assert(result.envelope.poseRejected, name + ' must reproduce the regression');
  mutations.push({ name, killed: true });
}
const report = { status: 'PASS', before, after, actualIntersection, defaultBefore, defaultAfter,
  mutations,
  productionDefault: { exactMatchedSteps: 12, phases: ['perch', 'takeoff'], optIns: false },
  oldSHA256: createHash('sha256').update(oldSource).digest('hex'),
  warning: 'Bounded cover-context fixture, not natural landing or GPU/FPS proof.' };
writeFileSync(out, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report));
