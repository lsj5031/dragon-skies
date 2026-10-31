import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const out = resolve(process.argv[2]), read = p => JSON.parse(readFileSync(resolve(out, p)));
const before = read('runtime/before.json'), after = read('runtime/after-projected.json');
const hash = x => createHash('sha256').update(x).digest('hex');
const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const gap = p => Math.hypot(Math.max(51 - p[0], 0, p[0] - 63),
  Math.max(204.5 - p[1], 0, p[1] - 205.5), Math.max(814 - p[2], 0, p[2] - 826)) - 3.4;
// Squared distance to a closed box is convex along a segment. Retain ordered
// samples too; this minimum catches a corner crossing between accepted stages.
const sweptGap = (a, b) => {
  const at = t => gap(a.map((x, i) => x + (b[i] - x) * t));
  let lo = 0, hi = 1;
  for (let i = 0; i < 48; i++) {
    const l = (2 * lo + hi) / 3, r = (lo + 2 * hi) / 3;
    if (at(l) < at(r)) hi = r; else lo = l;
  }
  return Math.min(at(0), at(1), at((lo + hi) / 2));
};
for (const report of [before, after]) {
  assert(!report.error); assert.deepEqual(report.errors, []);
  assert.deepEqual(report.viewport, [1600, 900]); assert.equal(report.cases.length, 4);
  for (const capture of report.captures) {
    const bytes = readFileSync(capture.path);
    assert.equal(bytes.readUInt32BE(16), 1600); assert.equal(bytes.readUInt32BE(20), 900);
    assert.equal(hash(bytes), capture.sha256);
  }
  for (const c of report.cases) {
    assert.equal(c.fixture.radius, 3.4);
    assert(c.events.length && c.events.every(e => e.trusted));
    assert.deepEqual(c.checkpoints.map(s => s.frame), [0, 1, 8, 16, 32]);
    assert(c.checkpoints.every(s => s.camera.mode === 'cinematic'));
    assert(distance(c.checkpoints[0].camera.position, c.checkpoints.at(-1).camera.position) > .1);
    assert.equal(c.trace.length, c.spec.spike ? 72 : 64, 'original ten-step spiked-frame cap');
  }
}
const summarize = report => report.cases.map(c => {
  const segments = c.trace.flatMap(t => [[t.before.position, t.body.position],
    [t.body.position, t.after.position], [t.before.position, t.after.position]]);
  const cpu = c.trace.map(t => t.result.ms).sort((a, b) => a - b);
  const embedded = c.trace.filter(t => t.result.recoveryWitness || t.result.recoveryLimited);
  assert(embedded.every(t => distance(t.before.position, t.after.position) <= .250000001));
  assert(c.trace.every(t => !(t.after.inside || t.after.distance >= 0 && t.after.distance < 3.39) || t.result.recovering),
    'old honest overlap criterion is preserved, not called safe');
  return { name: c.spec.name, steps: c.trace.length,
    acceptedRoofOverlapSteps: c.trace.filter(t => t.after.bodyRoofGap < -.01).length,
    minimumAcceptedBodyGap: Math.min(...c.trace.map(t => t.after.bodyRoofGap)),
    minimumSweptBodyGap: Math.min(...segments.map(([a, b]) => sweptGap(a, b))),
    posedVertexRoofHits: c.trace.filter(t => t.after.posedRoofDistance < 1e-6).length,
    maxEmbeddedStep: Math.max(...embedded.map(t => distance(t.before.position, t.after.position))),
    recoveringSteps: c.trace.filter(t => t.result.recovering).length,
    final: c.trace.at(-1).after.position, blockedSteps: c.trace.filter(t => t.result.recoveryWitness?.blockedPlanes).length,
    cpu: { samples: cpu.length, medianMs: cpu[Math.floor(cpu.length / 2)], p95Ms: cpu[Math.floor(cpu.length * .95)] } };
});
const red = summarize(before), green = summarize(after);
for (let i = 0; i < green.length; i++) {
  assert(red[i].acceptedRoofOverlapSteps > 0, 'actual baseline must reproduce the roof crossing');
  assert(red[i].posedVertexRoofHits > 0, 'actual posed geometry crosses baseline roof');
  assert(green[i].minimumSweptBodyGap >= -.01, '3.39m original gate throughout accepted stage segments');
  assert.equal(green[i].posedVertexRoofHits, 0, 'per-tick actual posed vertices stay outside roof');
  assert.deepEqual(before.cases[i].fixture.initial.position, after.cases[i].fixture.initial.position);
  assert.equal(before.cases[i].fixture.initial.time, after.cases[i].fixture.initial.time);
}
assert.equal(after.sources['src/world/collision.js'],
  hash(readFileSync(new URL('../src/world/collision.js', import.meta.url))), 'captures use final collision source');
const originalsBefore = read('original-before/baseline.json'), originalsAfter = read('original-after-projected/baseline.json');
assert.equal(originalsBefore.status, 'FAIL'); assert.equal(originalsAfter.status, 'FAIL');
assert.deepEqual(originalsBefore.cases.map(c => c.spec), originalsAfter.cases.map(c => c.spec));
assert.equal(originalsAfter.cases.length, 6);
assert.equal(originalsAfter.sources['src/world/collision.js'], after.sources['src/world/collision.js']);
for (const report of [originalsBefore, originalsAfter]) for (const capture of report.captures) {
  const bytes = readFileSync(capture.path);
  assert.equal(bytes.readUInt32BE(16), 1600); assert.equal(bytes.readUInt32BE(20), 900);
  assert.equal(hash(bytes), capture.sha256);
}
assert.deepEqual(originalsBefore.captures[0].state, originalsAfter.captures[0].state);
for (let i = 0; i < 6; i++) {
  const a = originalsBefore.cases[i], b = originalsAfter.cases[i];
  assert(!a.passed && !b.passed, 'retain original six instantaneous FAILs');
  assert.equal(a.trace.length, a.spec.spike ? 56 : 48); assert.equal(b.trace.length, a.trace.length);
}
const originalCost = report => {
  const samples = report.cases.flatMap(c => c.trace.map(t => t.result.ms)).sort((a, b) => a - b);
  return { samples: samples.length, medianMs: samples[Math.floor(samples.length / 2)],
    p95Ms: samples[Math.floor(samples.length * .95)] };
};
const result = { status: 'PASS scoped overhead witnesses only', red, green,
  originals: originalsAfter.cases.map(c => ({ name: c.spec.name, instantaneous: 'FAIL / OPEN', steps: c.trace.length })),
  originalCpu: { before: originalCost(originalsBefore), after: originalCost(originalsAfter),
    limit: 'Synchronous headless software-rendered solver cost. Contention is not controlled.' },
  limitations: 'CPU is synchronous headless cost, not GPU/FPS. Posed vertex witnesses are not a continuous full triangle/animation proof. Existing overlaps, connected-shell edge cases and camera occlusion remain open; no global safety or CG award.' };
writeFileSync(resolve(out, 'overhead-evidence.json'), JSON.stringify(result, null, 2));
for (const [label, report] of [['before', before], ['after', after]]) {
  const frames = report.captures.map(c => `file '${c.path}'\nduration 0.5`).join('\n');
  writeFileSync(resolve(out, `${label}-frames.ffconcat`),
    `ffconcat version 1.0\n${frames}\nfile '${report.captures.at(-1).path}'\n`);
}
console.log(JSON.stringify(result));
