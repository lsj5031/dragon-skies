/** Pin a real endpoint-only counterexample and bounded failed lanes, not CG acceptance. */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const [beforePath, boundedPath, sweptPath, outputPath] = process.argv.slice(2).map(p => resolve(p));
const read = p => JSON.parse(readFileSync(p, 'utf8'));
const before = read(beforePath), bounded = read(boundedPath), swept = read(sweptPath);
const byName = (report, name) => report.rows.find(r => r.name === name);
const report = { meaning: 'Diagnostic regression only. Original full-zero camera gate remains FAIL.', pairs: [], pass: false };
try {
  assert.equal(before.rows.length, 12);
  assert.equal(byName(before, 'flight').visibility.wingWorldBlocked, 29, 'accepted-base negative control');
  assert(byName(before, 'approach-2').distance >= 21.9, 'original landing threshold');
  for (const candidate of [bounded, swept]) {
    assert.equal(candidate.rows.length, 12);
    assert.equal(candidate.servedMainHash, before.servedMainHash, 'same executed production transport');
    for (let i = 0; i < 12; i++) {
      const a = before.rows[i], b = candidate.rows[i];
      for (const key of ['name', 'time', 'flightTime', 'position', 'controls', 'perched',
        'landing', 'poseHash', 'mode', 'camera', 'visibility', 'ndc', 'lensCorrection'])
        assert.deepEqual(b[key], a[key], `${a.name}: unchanged ${key}`);
      report.pairs.push({ name: a.name, poseHash: a.poseHash, pngEqual: a.pngHash === b.pngHash });
    }
    assert(!candidate.pass, 'never relabel original failure as success');
  }
  const launch = byName(bounded, 'takeoff-3').corridors;
  const trap = launch.witnesses.find(w => w.counts.wings && w.framing && w.lensSweepCorrection < 1e-5 &&
    launch.nodes[w.a].pass && launch.nodes[w.b].pass);
  assert(trap, 'clear endpoints and clear swept lens can still obstruct actual wing sightline');
  report.endpointOnlyCounterexample = trap;
  const flight = byName(bounded, 'flight').corridors;
  assert.equal(flight.nodes.length, 6, 'actual plus five existing shoulders');
  assert(flight.nodes.every(n => !n.pass && n.counts.wings > 0), 'none of the bounded flight endpoints is clear');
  report.flightEndpoints = flight.nodes;
  const samples = byName(swept, 'flight').flightSweep;
  assert.equal(samples.length, 4, 'actual intermediate states, not forecast');
  report.lanes = Array.from({ length: 5 }, (_, lane) => {
    const checks = samples.map(s => ({ time: s.time, fraction: s.fraction, ...s.nodes[lane + 1] }));
    assert(checks.some(c => !c.pass), `bounded lane ${lane} must retain its failure`);
    return { lane, checks };
  });
  report.cpuMs = { frozen: bounded.rows.flatMap(r => r.corridors.cpuMs),
    actualIntermediate: samples.flatMap(s => s.cpuMs) };
  report.pass = true;
  console.log('PASS: unchanged original12, actual29 negative control, endpoint-only counterexample, five failed bounded flight lanes');
} finally {
  writeFileSync(outputPath, JSON.stringify(report, null, 2));
}
