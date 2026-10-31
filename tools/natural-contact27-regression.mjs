import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

// Evidence-contract checks do not turn a red geometry result into a green gate.
const out = resolve(process.argv[2]);
const baseline = JSON.parse(readFileSync(resolve(out, 'baseline.json')));
const observed = JSON.parse(readFileSync(resolve(out, 'observed.json')));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
assert.deepEqual(observed.sources, baseline.sources);
for (const capture of [...baseline.captures, ...observed.captures]) {
  const bytes = readFileSync(capture.path);
  assert.equal(hash(bytes), capture.sha256, 'current original PNG bytes');
  assert.equal(bytes.readUInt32BE(16), 1600);
  assert.equal(bytes.readUInt32BE(20), 900);
}
const expectedCases = process.argv[3] === 'clear' ? 4 : 6;
assert.equal(baseline.cases.length, expectedCases);
assert.equal(observed.cases.length, expectedCases);
assert.deepEqual(baseline.errors, []);
assert.deepEqual(observed.errors, []);
assert.equal(observed.fixture.radius, 3.4);
assert.equal(observed.fixture.triangles, observed.fixture.reconstructedTriangles);
assert(observed.fixture.hidden.every(o => !o.visible));
assert.deepEqual(observed.captures.map(c => [c.name, c.state]),
  baseline.captures.map(c => [c.name, c.state]));
if (observed.status === 'ERROR') {
  const comparisonError = observed.error.startsWith('AssertionError [ERR_ASSERTION]: measurement adapter preserves exact camera/time/actor/control states');
  const missingBaseline = observed.error.startsWith(
    `Error: ENOENT: no such file or directory, open '${resolve(out, 'baseline.json')}'\n`) &&
    /\n\s+at .*\/tools\/natural-contact27\.mjs:\d+:\d+/.test(observed.error);
  assert(comparisonError || missingBaseline,
    'only the archived missing-baseline comparison error may be reconciled by exact comparison above');
  assert.notEqual(baseline.status, 'ERROR', 'replacement baseline must complete');
  assert.deepEqual(observed.captures.map(c => c.sha256), baseline.captures.map(c => c.sha256),
    'reconciliation requires exact original image bytes as well as state');
}
let sequence = 0;
const cases = observed.cases.map((c, i) => {
  assert.deepEqual(c.samples, baseline.cases[i].samples, 'adapter cannot change flight');
  assert.equal(c.samples.length, 25);
  assert(c.trace.length >= 48 && c.trace.length <= 56, 'production fixed steps, spike bounded');
  const bodyContacts = c.trace.filter(t => t.body.contact).length;
  for (const t of c.trace) {
    assert.equal(t.body.sequence, sequence + 1, 'one new player-owned body record per posed step');
    sequence = t.body.sequence;
    assert.deepEqual(t.body.after, t.before, 'body post is the same player as posed pre');
    for (const stage of [t.body.before, t.body.after, t.before, t.after])
      assert(stage.position.every(Number.isFinite));
    assert.deepEqual(t.body.correction, t.body.after.position.map((v, j) => v - t.body.before.position[j]));
    assert.deepEqual(t.correction, t.after.position.map((v, j) => v - t.before.position[j]));
    assert(t.motion && Number.isInteger(t.motion.vertex), 'exact selected posed vertex recorded');
    assert(t.motion.corrected.every(Number.isFinite));
  }
  const safetyPassed = c.trace.some(t => t.body.contact || t.result.pushes) &&
    c.trace.every(t => !t.after.inside && t.after.position.every(Number.isFinite) &&
      (t.after.distance < 0 || t.after.distance >= 3.39) && (t.result.solidResidual ?? 0) < .01) &&
    !c.settled.recovering && (c.settled.displacement || 0) < .01;
  assert.equal(c.passed, safetyPassed, 'independently retain unchanged contact and clearance gates');
  if (c.spec.spike) assert.equal(c.samples[12].steps, 10);
  if (c.spec.clear) {
    assert(!c.initial.inside && (c.initial.distance < 0 || c.initial.distance >= 3.39));
    assert(!c.initial.fullposed.recovering && (c.initial.fullposed.displacement || 0) < .01);
    assert(c.initial.setupRetreat >= 0 && c.initial.setupRetreat <= 16);
  }
  return { name: c.spec.name, safetyGate: c.passed ? 'PASS' : 'FAIL', bodyContacts,
    solidContacts: c.trace.filter(t => t.result.pushes).length,
    initiallyBodyClear: !c.initial.inside && (c.initial.distance < 0 || c.initial.distance >= 3.39),
    initiallyPosedClear: !c.initial.fullposed.recovering && (c.initial.fullposed.displacement || 0) < .01,
    embeddedReached: c.spec.embedded ? c.initial.inside || c.initial.distance >= 0 && c.initial.distance < 3.4 : null,
    reachability: c.contacts ? 'actual natural-solid contact' : 'no solid contact within bounded route',
    blocked: c.blockedSteps, recovering: c.recoveringSteps,
    selectedVertexCrossings: c.trace.filter(t => t.motion.crossing).length,
    selectedVertexCorrectedInside: c.trace.filter(t => t.motion.correctedInside).length,
    maxSolidResidual: c.maxSolidResidual, settledCorrection: c.settled.displacement ?? 0,
    firstFailure: c.trace.find(t => t.after.inside ||
      t.after.distance >= 0 && t.after.distance < 3.39 || (t.result.solidResidual ?? 0) >= .01) };
});
const report = { evidenceContract: 'PASS', safetyGate: observed.cases.every(c => c.passed) ? 'PASS' : 'FAIL',
  archivedRunStatus: observed.status,
  comparisonReconciledAfterBaselineRetry: observed.status === 'ERROR', pairs: observed.captures.length,
  exactImagePairs: observed.captures.filter((c, i) => c.sha256 === baseline.captures[i].sha256).length,
  playerSteps: sequence, cases,
  limitation: 'Finite fixed steps, one selected posed vertex and production triangle covers; not exact arbitrary-continuous mesh safety.' };
writeFileSync(resolve(process.env.NATURAL_CONTACT_CONTRACT_OUTPUT ?? resolve(out, 'contract-regression.json')),
  JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report));
