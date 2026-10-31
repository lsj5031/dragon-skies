import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const out = resolve(process.argv[2]);
const read = name => JSON.parse(readFileSync(resolve(out, name)));
const before = read('before/observed.json'), after = read('final/observed.json'), clear = read('clear/observed.json');
assert.equal(before.status, 'FAIL');
assert.deepEqual(before.cases.filter(c => !c.passed).map(c => c.spec.name),
  ['rock-highspeed', 'trunk-highspeed', 'trunk-grazing-turn']);
assert.equal(after.cases.length, 6);
assert.equal(clear.cases.length, 4);
assert(before.cases[0].trace[0].result.displacement > 8, 'the original actual DOM route demonstrates the relocation defect');
for (const [path, sha] of Object.entries(before.sources))
  if (path !== 'src/world/collision.js') assert.equal(after.sources[path], sha, 'frozen scene/actor/input/observer sources');
assert.notEqual(before.sources['src/world/collision.js'], after.sources['src/world/collision.js']);
assert.deepEqual(before.cases.map(c => c.spec), after.cases.map(c => c.spec), 'unchanged exact routes');
assert.deepEqual(before.captures[0].state, after.captures[0].state, 'identical first initial actor/control/camera/time state');
assert.equal(before.captures[0].sha256, after.captures[0].sha256, 'identical original initial PNG');
for (let i = 0; i < before.captures.length; i++) {
  assert.equal(after.captures[i].name, before.captures[i].name);
  assert.deepEqual(after.captures[i].state.camera, before.captures[i].state.camera);
  assert.equal(after.captures[i].state.sample.time, before.captures[i].state.sample.time);
}
const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const cases = after.cases.map(c => {
  let previous = c.initial, boundedSteps = 0, maxEmbeddedStep = 0;
  for (const t of c.trace) {
    if (previous.inside || previous.distance >= 0 && previous.distance < 3.4) {
      const step = distance(t.after.position, previous.position);
      assert(step <= .25000001, 'actual embedded body plus posed movement remains bounded');
      maxEmbeddedStep = Math.max(maxEmbeddedStep, step); boundedSteps++;
    }
    if (t.after.inside || t.after.distance >= 0 && t.after.distance < 3.398)
      assert(t.result.recovering && t.result.solidResidual > 0, 'retain actual unresolved body failure');
    previous = t.after;
  }
  return { name: c.spec.name, safetyGate: c.passed ? 'PASS' : 'FAIL', boundedSteps, maxEmbeddedStep,
    firstPosedCorrection: c.trace[0].result.displacement, recoveringSteps: c.recoveringSteps,
    maxSolidResidual: c.maxSolidResidual, finalSettled: c.settled };
});
assert(cases.every(c => c.boundedSteps > 0));
assert(after.cases[0].trace[0].result.displacement < 1, 'remove the original 8.9326m posed relocation');
assert(clear.cases.every(c => c.passed), 'all four unchanged clear-entry routes must stay green');
const cpu = report => {
  const values = report.cases.flatMap(c => c.trace.map(t => t.result.ms)).sort((a, b) => a - b);
  return { samples: values.length, medianMs: values[Math.floor(values.length / 2)],
    p95Ms: values[Math.floor(values.length * .95)], maxMs: values.at(-1) };
};
const report = { boundedRecovery: 'PASS', naturalSafetyGate: after.status, cases,
  originalFirstPosedCorrection: before.cases[0].trace[0].result.displacement,
  clearSafetyGate: clear.status, clearBodyContacts: clear.cases.map(c => c.bodyContacts),
  matchedCameraTimeCheckpoints: after.captures.length, exactInitialStateAndPNG: true,
  cpu: { before: cpu(before), after: cpu(after),
    limitation: 'Synchronous cover CPU observations in headless software rendering, not GPU/FPS or a controlled performance benchmark.' },
  limitation: 'Overlap recovery failures remain failures; bounded movement does not prove a globally feasible pose or arbitrary continuous mesh safety.' };
writeFileSync(resolve(out, 'recovery-regression.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report));
