/** Exact game evidence only. A clear final flight frame cannot excuse a blocked launch. */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const [beforeDir, afterDir, focusedDir, output] = process.argv.slice(2).map(p => resolve(p));
const read = (dir, file) => JSON.parse(readFileSync(`${dir}/${file}`, 'utf8'));
const before = read(beforeDir, 'trace.json'), after = read(afterDir, 'trace.json');
const focused = read(focusedDir, 'report.json');
const samePose = (a, b) => !!b && ['time', 'position', 'controls', 'poseHash', 'perched', 'landing']
  .every(key => JSON.stringify(a[key]) === JSON.stringify(b[key]));
const pairs = before.rows.map(row => ({ name: row.name,
  matched: samePose(row, after.rows.find(other => other.name === row.name)) }));
const flight = after.rows.find(row => row.name === 'flight');
const clockOffset = flight.flightTime - flight.time;
const changes = (focused.planning || []).filter((row, i, rows) =>
  !i || rows[i - 1].targetYaw !== row.targetYaw || rows[i - 1].targetElevation !== row.targetElevation)
  .map(row => ({ ...row, simulationTime: row.time == null ? null : row.time - clockOffset }));
const timing = rows => {
  const samples = rows.map(row => row.cpuMs).sort((a, b) => a - b);
  return { count: samples.length, medianMs: samples[Math.floor(samples.length / 2)],
    p95Ms: samples[Math.floor(samples.length * .95)], maxMs: samples.at(-1) };
};
const report = { beforeDir, afterDir, pairs, changes,
  flight: { blocked: flight.visibility.wingWorldBlocked, samples: flight.visibility.wingSamples },
  obstructions: after.rows.filter(row => row.worldRayHits || row.visibility.worldBlocked ||
    row.visibility.wingWorldBlocked).map(row => ({ name: row.name, root: row.worldRayHits,
    crown: row.visibility.worldBlocked, wing: row.visibility.wingWorldBlocked })),
  planningCpu: timing(focused.planning || []), updateCpu: focused.cpu,
  checks: {
    exactOriginalTwelve: pairs.length === 12 && after.rows.length === 12 && pairs.every(row => row.matched),
    originalSampling: flight.visibility.wingSamples === 124,
    retainedFlightGate: flight.visibility.wingWorldBlocked <= 29,
    allOriginalBodyAndCrown: after.rows.every(row => !row.worldRayHits && !row.visibility.worldBlocked),
    unchangedLanding: after.rows.find(row => row.name === 'approach-2').distance >= 21.9,
    wholeBody: after.rows.every(row => !row.ndc.behind &&
      Math.max(Math.abs(row.ndc.minX), Math.abs(row.ndc.maxX), Math.abs(row.ndc.minY), Math.abs(row.ndc.maxY)) <= .9),
    lens: after.rows.every(row => row.lensCorrection < 1e-5 && row.cameraGroundClearance >= .8),
    focusedContinuityAndBehavior: focused.pass === true,
    noErrors: !after.errors.length && !focused.errors.length,
  },
  fullOriginalMembraneGate: after.rows.every(row => !row.visibility.wingWorldBlocked),
};
report.pass = Object.values(report.checks).every(Boolean);
writeFileSync(output, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report));
assert(report.pass, 'preemptive flight visibility cannot sacrifice earlier original states');
