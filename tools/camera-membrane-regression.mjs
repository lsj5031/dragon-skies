/** Compare exact real-game captures; supplements, never replaces, the full gate. */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const [beforePath, afterPath, outputPath] = process.argv.slice(2).map(p => resolve(p));
const before = JSON.parse(readFileSync(beforePath)), after = JSON.parse(readFileSync(afterPath));
const pairs = before.rows.map(a => {
  const b = after.rows.find(r => r.name === a.name);
  return { name: a.name, matched: !!b && ['time', 'position', 'controls', 'poseHash', 'perched', 'landing']
    .every(key => JSON.stringify(a[key]) === JSON.stringify(b[key])) };
});
const flight = after.rows.find(r => r.name === 'flight');
const report = { beforePath, afterPath, pairs,
  flight: { blocked: flight?.visibility.wingWorldBlocked, samples: flight?.visibility.wingSamples },
  checks: {
    twelveIdenticalPoses: pairs.length === 12 && after.rows.length === 12 && pairs.every(p => p.matched),
    originalSampling: flight?.visibility.wingSamples === 124,
    noRegressionFromOriginal: flight?.visibility.wingWorldBlocked <= 29,
    improvesCamera13: flight?.visibility.wingWorldBlocked <
      before.rows.find(r => r.name === 'flight')?.visibility.wingWorldBlocked,
    wholeMesh: after.rows.every(r => !r.ndc.behind &&
      Math.max(Math.abs(r.ndc.minX), Math.abs(r.ndc.maxX), Math.abs(r.ndc.minY), Math.abs(r.ndc.maxY)) <= .9),
    bodyAndCrown: after.rows.every(r => !r.worldRayHits && !r.visibility.worldBlocked),
    landing: after.rows.find(r => r.name === 'approach-2')?.distance >= 21.9,
    lens: after.rows.every(r => r.lensCorrection < 1e-5 && r.cameraGroundClearance >= .8),
    noErrors: !after.errors.length,
  } };
report.pass = Object.values(report.checks).every(Boolean);
writeFileSync(outputPath, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report));
assert(report.pass, 'matched membrane visibility without continuity/framing concessions');
