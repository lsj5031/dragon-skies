import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const root = resolve(process.argv[2]);
const read = p => JSON.parse(readFileSync(resolve(root, p)));
const before = read('before/baseline.json'), after = read('final-serial/baseline.json');
assert.equal(before.status, 'FAIL'); assert.equal(after.status, 'FAIL');
assert.equal(after.cases.length, 6);
assert.deepEqual(before.cases.map(c => c.spec), after.cases.map(c => c.spec));
for (const [path, sha] of Object.entries(before.sources))
  if (path !== 'src/world/collision.js') assert.equal(after.sources[path], sha);
assert.deepEqual(before.captures[0].state, after.captures[0].state);
assert.equal(before.captures[0].sha256, after.captures[0].sha256);
for (const d of [before, after]) for (const c of d.captures) {
  const bytes = readFileSync(c.path);
  assert.equal(bytes.readUInt32BE(16), 1600); assert.equal(bytes.readUInt32BE(20), 900);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), c.sha256);
}
for (let i = 0; i < before.captures.length; i++) {
  assert.deepEqual(before.captures[i].state.camera, after.captures[i].state.camera);
  assert.equal(before.captures[i].state.sample.time, after.captures[i].state.sample.time);
}
const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
let bounded = 0, witnesses = 0;
const cases = after.cases.map(c => {
  assert.equal(c.passed, false, 'never replace the original instantaneous embedded safety failure');
  assert.equal(c.trace.length, c.spec.spike ? 56 : 48, 'preserve original trace length');
  assert.equal(c.eventual.trace.length, 120, 'a separate bounded eventual criterion');
  assert(c.eventual.passed, `${c.spec.name}: legal body AND posed state within 120 steps`);
  let previous = c.initial;
  for (const t of c.eventual.trace) {
    if (t.result.recoveryWitness || previous.inside || previous.distance >= 0 && previous.distance < 3.4) {
      assert(distance(previous.position, t.after.position) <= .25000001); bounded++;
    }
    const w = t.result.recoveryWitness;
    if (w?.localBallConflict) {
      const [a, b] = w.localBallConflict, n = a.normal.map((v, i) => v + b.normal[i]);
      const reach = w.budgetRadius * Math.hypot(...n) + n.reduce((s, v, i) => s + v * w.budgetCenter[i], 0);
      assert(a.depth + b.depth > reach, 'verify exact bounded local plane witness'); witnesses++;
    }
    previous = t.after;
  }
  return { name: c.spec.name, originalSafety: 'FAIL', originalRecoveringSteps: c.recoveringSteps,
    eventual120: 'PASS', final: c.eventual.sample, settled: c.eventual.settled };
});
const cpu = d => {
  const a = d.cases.flatMap(c => c.trace.map(t => t.result.ms)).sort((a, b) => a - b);
  return { samples: a.length, medianMs: a[Math.floor(a.length / 2)], p95Ms: a[Math.floor(a.length * .95)] };
};
const report = { evidenceContract: 'PASS', instantaneousSafety: 'FAIL', eventual120: 'PASS', bounded, witnesses,
  cases, cpu: { before: cpu(before), after: cpu(after), limitation: 'Synchronous CPU only, not GPU/FPS; software rendering and run contention are not controlled.' },
  limitation: 'Local linearized constraints are not a global feasibility proof. Later actor states differ as a consequence of recovery.' };
writeFileSync(resolve(root, 'feasible29-regression.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report));
