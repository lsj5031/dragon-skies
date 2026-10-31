import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const out = resolve(process.argv[2]), hash = b => createHash('sha256').update(b).digest('hex');
const report = JSON.parse(readFileSync(resolve(out, 'supportedge39.json')));
assert.equal(report.status, 'PASS', report.error);
assert.equal(report.teardown, 'closed');
assert.equal(report.fixture.asset.maxExtent, 175);
assert.equal(report.fixture.radius, 3.4);
assert.equal(report.cases.length, 2);
assert(report.cases.every(c => c.departed));
for (const c of report.cases) {
  const start = report.samples.find(s => s.name === `boundary${c.side}-00`);
  const end = report.samples.find(s => s.name === `boundary${c.side}-departed`);
  assert(Math.abs(start.ground - c.support[1]) < 1e-6, 'actual authored roof support before departure');
  assert(end.outsideXZ, 'observed position crosses the finite bound');
  assert(end.ground < start.ground - 50, 'support transitions to lower terrain, not stale roof');
  assert(report.captures.some(s => s.name === start.name));
  assert(report.captures.some(s => s.name === end.name));
}
assert(report.trusted.every(e => e.trusted));
for (const key of ['e', 'Shift', 'v', 'g']) assert(report.trusted.some(e => e.key === key));
assert(report.samples.every(s => s.bodyDistance >= 3.39 && !s.inside));
assert(report.samples.every(s => s.envelope.terrainLift <= .25));
assert.equal(report.interface.blend, 0);
const verified = [];
for (const capture of report.captures) {
  const png = readFileSync(capture.path);
  assert.equal(png.readUInt32BE(16), 1600);
  assert.equal(png.readUInt32BE(20), 900);
  assert.equal(hash(png), capture.sha256);
  verified.push({ name: capture.name, sha256: capture.sha256 });
}
const settled = report.samples.find(s => s.name === '01-natural-perch');
assert(settled.perched);
assert(settled.feet.every(f => f.witness), 'actual authored support witnesses retained');
assert.equal(hash(readFileSync(resolve(out, 'harness.mjs'))), report.sources['tools/supportedge39-game.mjs']);
for (const p of ['src/main.js', 'src/dragon/flight.js', 'src/dragon/dragon.js', 'src/world/collision.js',
  'src/assettrial/atrium36.js', 'src/assettrial/courtyard35.js', 'public/courtyard35/PROVENANCE.json'])
  assert.equal(hash(readFileSync(new URL('../' + p, import.meta.url))), report.sources[p], p + ' unchanged');
const summary = { passed: true, captures: verified, states: report.samples.length,
  groundedPose: settled.minimumFootGap > .06 ? 'OPEN, not grounded-pose acceptance' : 'requires visual review',
  minimumBodyDistance: Math.min(...report.samples.map(s => s.bodyDistance)),
  maximumTerrainLift: Math.max(...report.samples.map(s => s.envelope.terrainLift)),
  recoveryCount: report.samples.filter(s => s.envelope.recovering).length,
  grounding: report.grounding, cases: report.cases.map(c => ({ ...c,
    states: report.samples.filter(s => s.name.startsWith('boundary' + c.side)) })),
  limitations: '120Hz fixed integration, sampled states at 0.1s boundaries and ordered originals. Not continuous global safety, grounded-pose acceptance, GPU/FPS or CG acceptance.' };
writeFileSync(resolve(out, 'verified.json'), JSON.stringify(summary, null, 2) + '\n');
console.log(JSON.stringify({ passed: true, captures: verified.length, states: summary.states,
  minimumBodyDistance: summary.minimumBodyDistance, maximumTerrainLift: summary.maximumTerrainLift,
  recoveryCount: summary.recoveryCount, footGap: settled.minimumFootGap }));
