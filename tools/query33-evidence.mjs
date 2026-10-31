import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const out = resolve(process.argv[2]), read = p => JSON.parse(readFileSync(resolve(out, p)));
const hash = p => createHash('sha256').update(readFileSync(p)).digest('hex');
const stripTimes = value => JSON.parse(JSON.stringify(value, (key, item) =>
  ['ms', 'buildMs', 'solveMs'].includes(key) ? undefined : item));
const cost = report => {
  const t = report.cases.flatMap(c => c.trace.map(t => t.result));
  const q = (field, fraction) => t.map(r => r[field] ?? 0).sort((a, b) => a - b)[Math.floor(t.length * fraction)];
  return { steps: t.length, medianMs: q('ms', .5), p95Ms: q('ms', .95),
    medianBuildMs: q('buildMs', .5), medianSolveMs: q('solveMs', .5) };
};
const imageMismatches = [];
const profiles = ['baseline', 'candidate'].map(label => read(`${label}-profile.json`));
assert.equal(profiles[0].browserPID, profiles[1].browserPID, 'one actual Chrome process for both labels');
assert.equal(profiles[0].timingOnly, profiles[1].timingOnly);
if (profiles[0].timingOnly) {
  assert.equal(read('warm-fixture.json').status, 'loaded', 'full fixture loaded before uninstrumented pair');
  for (const p of profiles) assert.equal(p.sourceHash, p.transportHash, 'no collision instrumentation');
}
const result = { status: 'PASS exact differential, not a safety/CG award', suites: [],
  limitations: 'One sequential same-Chrome-process/context pair with cached assets. Headless synchronous CPU under uncontrolled host contention, not native GPU/FPS. Original six instantaneous failures, strict outside/membrane/dense occlusion negatives and general camera occlusion remain OPEN.' };
for (const suite of process.argv.includes('--natural-only') ? ['natural'] : ['natural', 'overhead']) {
  const a = read(`baseline/${suite}/baseline.json`), b = read(`candidate/${suite}/baseline.json`);
  for (const [label, report] of [['baseline', a], ['candidate', b]]) {
    const profile = read(`${label}-profile.json`);
    assert.equal(profile.base, process.env.QUERY_BASE ?? '95231f0aee5e61f6b2e01738ea885822e4884736');
    assert.equal(report.sources['src/world/collision.js'], profile.transportHash,
      'actual injected source matches archived transport, not inherited tool labels');
    const delivered = readFileSync(resolve(out, `${label}-transport.js`), 'utf8')
      .replace("'three'", "'/node_modules/.vite/deps/three.js'");
    assert.equal(report[suite === 'natural' ? 'collisionTransportSHA256' : 'transportSHA256'],
      createHash('sha256').update(delivered).digest('hex'), 'actual delivered module bytes match archive');
    if (label === 'candidate') assert.equal(profile.sourceHash,
      hash(new URL('../src/world/collision.js', import.meta.url)), 'final production source was measured');
  }
  for (const [path, sourceHash] of Object.entries(a.sources))
    if (path !== 'src/world/collision.js') assert.equal(b.sources[path], sourceHash);
  assert(!a.error && !b.error); assert.deepEqual(a.errors, []); assert.deepEqual(b.errors, []);
  assert.equal(a.cases.length, suite === 'natural' ? 6 : 4);
  assert.deepEqual(stripTimes(b.cases), stripTimes(a.cases),
    'every body/posed stage, control, residual, recovering flag, witness and support count is exact');
  if (suite === 'natural') {
    assert.equal(a.fixture.state.status, 'loaded'); assert.equal(b.fixture.state.status, 'loaded');
    assert.equal(a.fixture.triangles, 987359); assert.equal(b.fixture.triangles, 987359);
    assert.equal(a.status, 'FAIL'); assert.equal(b.status, 'FAIL');
    assert(b.cases.every(c => !c.passed), 'retain all original six instantaneous failures');
    assert.equal(b.cases.reduce((n, c) => n + c.trace.length, 0), 296);
  } else {
    assert.deepEqual(b.cases.map(c => c.trace.length), [64, 64, 64, 72]);
    assert(b.cases.every(c => c.events.length && c.events.every(e => e.trusted)));
    assert(b.cases.every(c => c.trace.every(t => t.after.bodyRoofGap >= -.01 &&
      t.after.posedRoofDistance >= 1e-6)), 'original roof clearance witnesses retained');
  }
  assert.equal(b.captures.length, suite === 'natural' ? 24 : 20);
  for (let i = 0; i < a.captures.length; i++) {
    const x = a.captures[i], y = b.captures[i];
    for (const c of [x, y]) {
      const bytes = readFileSync(c.path);
      assert.equal(bytes.readUInt32BE(16), 1600); assert.equal(bytes.readUInt32BE(20), 900);
      assert.equal(hash(c.path), c.sha256);
    }
    if (y.sha256 !== x.sha256) imageMismatches.push({ suite, index: i,
      before: x.path, after: y.path, beforeHash: x.sha256, afterHash: y.sha256 });
    if (x.state) assert.deepEqual(y.state, x.state);
  }
  const before = cost(a), after = cost(b);
  result.suites.push({ suite, exactCases: b.cases.length, originalImagePairs: b.captures.length,
    before, after, medianReduction: 1 - after.medianMs / before.medianMs });
}
result.profiles = profiles;
result.behavior = 'PASS exact complete case and capture states, CPU timings excluded';
result.imageMismatches = imageMismatches;
if (imageMismatches.length) result.status = 'FAIL exact PNG bytes; behavior differential PASS';
writeFileSync(resolve(out, 'differential.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result));
assert.equal(imageMismatches.length, 0, 'unchanged original rendered PNG bytes');
