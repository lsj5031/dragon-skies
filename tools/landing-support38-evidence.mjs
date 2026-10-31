import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const root = resolve(process.argv[2]);
const hash = b => createHash('sha256').update(b).digest('hex');
const reports = ['fresh-before', 'green-final', 'interface-clean'].map(name => ({
  name, report: JSON.parse(readFileSync(resolve(root, name, 'game.json'))),
}));
const [before, after, controls] = reports.map(r => r.report);
assert.equal(before.status, 'FAIL');
assert.match(before.error, /ordinary atrium landing must settle/);
assert.equal(after.status, 'PASS');
assert.equal(controls.status, 'PASS');
assert(controls.interface.passed);
assert.equal(before.samples.length, 101);
assert.equal(after.samples.length, 101);
assert.equal(before.samples.at(-1).perched, false);
assert.equal(after.samples.at(-1).perched, true);
assert.equal(before.sources['src/dragon/flight.js'], hash(readFileSync(resolve(root, 'original-flight.js'))));
for (const p of ['src/main.js', 'src/dragon/input.js', 'src/assettrial/atrium36.js',
  'src/assettrial/courtyard35.js', 'src/world/coastal-boulders.js', 'public/courtyard35/PROVENANCE.json'])
  assert.equal(before.sources[p], after.sources[p], `${p} unchanged`);
const verified = [];
for (const { name, report } of reports) {
  assert.equal(report.teardown, 'closed');
  for (const s of report.samples) {
    assert(s.distance >= 3.39 && !s.inside);
    assert(s.envelope.terrainLift <= .25);
  }
  for (const capture of report.captures) {
    const png = readFileSync(capture.path);
    assert.equal(png.readUInt32BE(16), 1600);
    assert.equal(png.readUInt32BE(20), 900);
    assert.equal(hash(png), capture.sha256);
    verified.push({ run: name, name: capture.name, sha256: capture.sha256 });
  }
}
const summary = { passed: true, captures: verified, samples: { before: 101, after: 101 },
  before: { error: before.error, last: before.samples.at(-1).position },
  after: { last: after.samples.at(-1).position,
    minimumBodyDistance: Math.min(...after.samples.map(s => s.distance)),
    recoveryCount: after.samples.filter(s => s.envelope.recovering).length },
  interface: controls.interface,
  limitations: 'Bounded fixed-step headless software gameplay, not GPU/FPS, foot-contact aesthetic acceptance or global safety.' };
writeFileSync(resolve(root, 'evidence-verification.json'), JSON.stringify(summary, null, 2) + '\n');
console.log(JSON.stringify({ passed: true, captures: verified.length, after: summary.after }));
