/** Recheck immutable real-game evidence. Passing this test is not a scene pass. */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const out = resolve(process.argv[2]);
const read = p => JSON.parse(readFileSync(`${out}/${p}`));
const sha = b => createHash('sha256').update(b).digest('hex');
const data = read('dynamic.json'), [original, trial] = data.runs;
const result = { pass: false, meaning: 'Evidence integrity, not CG acceptance', runs: [] };
try {
  assert.equal(data.regressionPass, true); assert.deepEqual(data.errors, []);
  assert.equal(original.name, 'original'); assert.equal(trial.name, 'trial');
  assert(original.steps.length >= 120); assert.equal(original.steps.length, trial.steps.length);
  for (const r of data.runs) {
    assert.equal(r.poses.length, 12); assert(r.pngs.length >= 8 && r.pngs.length <= 12);
    assert.equal(r.summary.membraneBlockedSteps, r.steps.filter(s => s.visibility.wingWorldBlocked).length);
    assert.equal(r.summary.crownBlockedSteps, r.steps.filter(s => s.visibility.worldBlocked).length);
    assert.equal(r.summary.visibilityPass,
      r.steps.every(s => !s.visibility.wingWorldBlocked && !s.visibility.worldBlocked));
    const intervals = [];
    for (let i = 0; i < r.steps.length; i++) {
      const s = r.steps[i];
      assert.equal(s.index, i); assert.equal(s.mode, 'cinematic');
      assert.equal(s.visibility.wingSamples, 124); assert.equal(s.visibility.crownSamples, 284);
      if (i) assert(Math.abs(s.time - r.steps[i - 1].time - 1 / 120) < 1e-10);
      if (s.visibility.wingWorldBlocked) {
        if (!i || !r.steps[i - 1].visibility.wingWorldBlocked)
          intervals.push({ start: i, end: i, startTime: s.time, endTime: s.time });
        else Object.assign(intervals.at(-1), { end: i, endTime: s.time });
      }
    }
    for (const png of r.pngs) {
      const b = readFileSync(`${out}/${png.png}`);
      assert.equal(sha(b), png.sha256); assert.equal(b.readUInt32BE(16), 1600); assert.equal(b.readUInt32BE(20), 900);
      for (const k of ['time', 'position', 'controls', 'camera', 'visibility'])
        assert.deepEqual(png[k], r.steps[png.index][k]);
    }
    result.runs.push({ name: r.name, ...r.summary, membraneBlockedIntervals: intervals,
      distanceRange: [Math.min(...r.steps.map(s => s.distance)), Math.max(...r.steps.map(s => s.distance))] });
  }
  for (let i = 0; i < original.steps.length; i++)
    for (const k of ['time', 'flightTime', 'position', 'controls', 'perched', 'landing'])
      assert.deepEqual(original.steps[i][k], trial.steps[i][k]);
  assert.equal(original.poses.find(s => s.name === 'flight').visibility.wingWorldBlocked, 29);
  assert.equal(original.summary.visibilityPass, false);
  assert.equal(original.steps.length, 244, 'unchanged exact takeoff/departure interval');
  assert.equal(original.summary.membraneBlockedSteps, 43, 'original intermediate failure retained');
  assert.equal(original.summary.maxMembraneBlocked, 49, 'worse than the four-frame maximum48');
  assert.equal(original.steps.find(s => s.visibility.wingWorldBlocked).index, 201);
  assert.deepEqual(original.endpoints.slice(-4).map(s => s.visibility.wingWorldBlocked), [0, 0, 48, 29]);
  assert.deepEqual(trial.endpoints.slice(-4).map(s => s.visibility.wingWorldBlocked), [0, 0, 0, 0]);
  const predecessor = read('continuity-predecessor.json');
  for (const k of ['time', 'position', 'controls', 'camera'])
    assert.deepEqual(predecessor[k], original.steps[predecessor.index][k]);
  assert.equal(sha(readFileSync(`${out}/${predecessor.png}`)), predecessor.sha256);
  const jump = original.steps[predecessor.index + 1];
  assert(jump.continuity.stepDistance > 19 && jump.continuity.rotationRadians > 1.5,
    'reproduced original discontinuity remains visible despite clear sampled sightlines');
  result.originalContinuityWitness = { before: predecessor.index, after: jump.index, ...jump.continuity };
  result.pass = true;
  console.log(JSON.stringify(result, null, 2));
} finally { writeFileSync(`${out}/dynamic-regression.json`, JSON.stringify(result, null, 2)); }
