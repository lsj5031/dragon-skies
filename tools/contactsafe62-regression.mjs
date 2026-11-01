import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import * as T from 'three';
import {createCollision} from '../src/world/collision.js';
import {checkSweep} from './departurecover58-oracle.mjs';

const dir = resolve(process.argv[2]), out = resolve(process.argv[3]);
const base = 'a6da1b0b755d3e6877d5c735c61b560c2c610936';
const root = new URL('../', import.meta.url).pathname;
const previousSource = execFileSync('git', ['-C', root, 'show', `${base}:src/world/collision.js`],
  {encoding: 'utf8'}).replace("from 'three'", `from ${JSON.stringify(import.meta.resolve('three'))}`);
const previous = (await import('data:text/javascript;base64,' +
  Buffer.from(previousSource).toString('base64'))).createCollision;
const clip = JSON.parse(readFileSync(resolve(dir, 'first-clip.json')));
const game = JSON.parse(readFileSync(resolve(dir, 'game.json')));
const solidPositions = game.setup.triangles.flatMap(s =>
  [[0, 1, 2], [0, 2, 3]].flatMap(ids => ids.flatMap(i => s.corners[i])));
function fixture(create, geometric, meshes = clip.meshes) {
  const solid = new T.Mesh(new T.BufferGeometry());
  solid.geometry.setAttribute('position', new T.Float32BufferAttribute(solidPositions, 3));
  const group = new T.Group();
  group.position.fromArray(clip.sweep.root);
  for (const m of meshes) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(m.position, 3));
    if (m.index) geometry.setIndex(m.index);
    const mesh = new T.Mesh(geometry); mesh.name = m.name; mesh.matrixAutoUpdate = false;
    mesh.matrix.fromArray(m.matrix).premultiply(
      new T.Matrix4().makeTranslation(...clip.sweep.root.map(v => -v)));
    group.add(mesh);
  }
  const c = create({sources: [solid], geometricCoverRefinement: geometric});
  const f = {position: group.position.clone(), state: {}, arrivalRevision: 0,
    targetAlt: 128, verticalSpeed: 0};
  c.beginStep(f); c.protectObject(group, f); c.usePosedBodyEnvelope(f);
  f.position.fromArray(clip.sweep.root); group.position.copy(f.position);
  c.beginStep(f); c.protectObject(group, f); c.useAcceptedPoseTransaction(f);
  c.useContactAwareAdvancement(f); c.useExactLimbSupport(f);
  c.protectObject(group, f);
  return {c, f, group};
}
const limbs = clip.meshes.filter(m => /^(leg|toe|footclaw)\d/.test(m.name));
const on = fixture(createCollision, true, limbs), off = fixture(previous, false, limbs);
const shape = s => s.c.inspectTriangleCovers(s.f).map(({mesh, center, radius}) => ({mesh, center, radius}));
assert.deepEqual(shape(on), shape(off), 'geometry mode must retain established limb cover construction');
assert.throws(() => on.c.useExactLimbSupport(on.f), /already has an owner/);
const candidate = fixture(createCollision, false), baseline = fixture(previous, false);
for (let i = 0; i < 30; i++) {
  for (const s of [candidate, baseline]) {
    s.c.beginStep(s.f); s.f.position.z += .01; s.c.resolve(s.f, 1 / 120);
    s.group.position.copy(s.f.position); s.c.protectObject(s.group, s.f);
  }
  assert.deepEqual(candidate.f.position.toArray(), baseline.f.position.toArray());
  assert.deepEqual(candidate.c.inspectTriangleCovers(candidate.f), baseline.c.inspectTriangleCovers(baseline.f));
}
// A long thin membrane triangle exposes four-way subdivision's redundant work.
const thin = [{name: 'anonymous', position: [0, .06, 0, 1, .06, 0, 1, .06, .005],
  index: [0, 1, 2], matrix: new T.Matrix4().makeTranslation(-650, 120, 500).toArray()}];
const binary = fixture(createCollision, true, thin), fourWay = fixture(previous, true, thin);
const counts = {binary: shape(binary).length, fourWay: shape(fourWay).length};
assert(counts.binary < counts.fourWay / 4,
  'long-edge bisection avoids redundant short-edge splits: ' + JSON.stringify(counts));
const belowLip = [{name: 'anonymous', position: [0, 0, 0, .01, 0, 0, 0, .01, 0],
  index: [0, 1, 2], matrix: new T.Matrix4().makeTranslation(-650, 121, 503.5).toArray()}];
const signed = fixture(createCollision, true, belowLip);
const move = new T.Vector3(0, 0, .8), destination = signed.f.position.clone().add(move);
const skinOnly = signed.c.inspectRootSweep(signed.f, destination);
assert.equal(skinOnly.blockers.length, 0, 'zero-thickness finite skin is not the signed contract');
signed.f.finiteSupportLanding = true;
const guarded = signed.c.inspectRootSweep(signed.f, destination);
assert(guarded.blockers.some(b => b.hit?.signedSupport), 'entering below finite support must be rejected');
const solids = game.setup.triangles.flatMap(s =>
  [[0, 1, 2], [0, 2, 3]].map(ids => ids.map(i => s.corners[i])));
const oracle = checkSweep(belowLip, move.toArray(), solids);
assert.equal(oracle.hits.length, 0, 'retain the independent no-intersection counterexample');
const rootBefore = signed.f.position.clone();
signed.c.beginStep(signed.f); signed.f.position.copy(destination); signed.c.resolve(signed.f, 1/120);
assert(signed.f.position.distanceTo(rootBefore) < move.length(), 'root collision owns signed clipping');
const removed = fixture(previous, true, belowLip); removed.f.finiteSupportLanding = true;
assert.equal(removed.c.inspectRootSweep(removed.f, removed.f.position.clone().add(move)).blockers.length, 0,
  'trusted-base removal negative still admits the unsafe signed path');
for (const factor of [1, 12]) {
  const s = fixture(createCollision, true, belowLip); s.f.finiteSupportLanding = true;
  const start = s.f.position.clone();
  s.c.beginStep(s.f); s.f.position.addScaledVector(move, factor); s.c.resolve(s.f, factor/120);
  assert(s.f.position.distanceTo(start) < move.length(), 'large time step cannot enter the signed prism');
}
const poseCase = fixture(createCollision, true, belowLip); poseCase.f.finiteSupportLanding = true;
const positions = poseCase.group.children[0].geometry.attributes.position, saved = positions.array.slice();
poseCase.c.beginStep(poseCase.f);
poseCase.c.beginPose({flight: poseCase.f, group: poseCase.group});
for (let i = 0; i < positions.count; i++) positions.setZ(i, positions.getZ(i)+.8);
positions.needsUpdate = true;
const rejected = poseCase.c.protectObject(poseCase.group, poseCase.f);
assert(rejected.poseRejected, 'pending-pose owner rejects signed support entry');
assert.deepEqual(positions.array, saved, 'complete signed-unsafe geometry rolls back');
const result = {passed: true, base, limbMeshes: limbs.length, limbCovers: shape(on).length,
  exactSupportOwnerCount: 1, defaultOffDifferentialSteps: 30,
  defaultOffDifferentialMeshes: clip.meshes.length, thinTriangleCovers: counts,
  signedSupportNegative: {skinBlockers: skinOnly.blockers.length,
    signedBlockers: guarded.blockers.length, independentIntersections: oracle.hits.length,
    removalKilled: true, highDtFactors: [1, 12], completePoseRollback: true},
  scope: 'Actual original limb construction parity, exact support single owner, default-off roots/covers, long thin complete triangle subdivision. Complete actor area and padding certificates remain in headcover61-regression.'};
writeFileSync(out, JSON.stringify(result, null, 2));
console.log(JSON.stringify(result));
