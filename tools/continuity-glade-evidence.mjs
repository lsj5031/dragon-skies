/** Evidence integrity only. A passing check does not close visibility failures. */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const out = resolve(process.argv[2]);
const read = p => JSON.parse(readFileSync(`${out}/${p}`));
const sha = b => createHash('sha256').update(b).digest('hex');
const data = read('combined.json'), [original, trial] = data.runs;
const result = { pass: false, meaning: 'Bounded evidence integrity, not CG acceptance' };
try {
  assert(data.evidencePass); assert.deepEqual(data.errors, []);
  assert.equal(original.steps.length, 244); assert.equal(trial.steps.length, 244);
  assert.equal(original.summary.visibilityPass, false, 'original negative scene stays red');
  assert.equal(trial.summary.visibilityPass, false, 'ordered glade passes do not close its intermediate failure');
  if (data.resumed) {
    const bytes = readFileSync(data.resumed.path), prior = JSON.parse(bytes);
    assert.equal(sha(bytes), data.resumed.sha256);
    assert.equal(prior.head, data.head); assert.deepEqual(prior.source, data.source);
    for (const run of data.runs)
      for (const s of run.steps.filter(s => s.reusedRayIndex !== undefined)) {
        const old = prior.runs.find(r => r.name === run.name).steps[s.reusedRayIndex];
        for (const k of ['time', 'flightTime', 'position', 'controls', 'input', 'perched', 'landing', 'tour', 'camera', 'visibility'])
          assert.deepEqual(s[k], old[k], `exact inherited rays ${run.name}/${s.index}/${k}`);
      }
  }
  for (const run of data.runs) {
    assert.equal(run.summary.membraneBlockedSteps, run.steps.filter(s => s.visibility.wingWorldBlocked).length);
    assert.equal(run.summary.crownBlockedSteps, run.steps.filter(s => s.visibility.worldBlocked).length);
    assert.equal(run.summary.visibilityPass, run.steps.every(s => !s.visibility.wingWorldBlocked && !s.visibility.worldBlocked));
    assert.equal(run.summary.maxStep, Math.max(...run.steps.map(s => s.stepDistance || 0)));
    assert.equal(run.summary.maxRotation, Math.max(...run.steps.map(s => s.rotationRadians || 0)));
    assert(run.summary.maxStep < 1, 'unchanged bounded continuity distance gate');
    assert(run.summary.maxRotation < .1, 'unchanged bounded continuity rotation gate');
    for (let i = 0; i < run.steps.length; i++) {
      const s = run.steps[i]; assert.equal(s.index, i); assert.equal(s.mode, 'cinematic');
      assert.equal(s.visibility.wingSamples, 124); assert.equal(s.visibility.crownSamples, 284);
      if (i) assert(Math.abs(s.time - run.steps[i - 1].time - 1 / 120) < 1e-10);
      if (s.png) {
        const b = readFileSync(`${out}/${s.png}`);
        assert.equal(sha(b), s.pngHash); assert.equal(b.readUInt32BE(16), 1600); assert.equal(b.readUInt32BE(20), 900);
      }
    }
  }
  for (let i = 0; i < 244; i++)
    for (const k of ['time', 'flightTime', 'position', 'controls', 'input', 'perched', 'landing', 'tour'])
      assert.deepEqual(trial.steps[i][k], original.steps[i][k], `${i}/${k}`);
  for (let i = 0; i < 244; i++) {
    assert(original.steps[i].poseHash);
    assert.equal(trial.steps[i].poseHash, original.steps[i].poseHash, `full actor mesh ${i}`);
  }
  for (const run of data.runs) {
    const old = read(`../glade18/${run === original ? 'original' : 'trial'}-ordered/trace.json`);
    const maintained = run.poses.filter(p => !['flight-0.25', 'flight-0.5', 'flight-0.75'].includes(p.name));
    assert.equal(maintained.length, 12);
    for (let i = 0; i < 12; i++)
      for (const k of ['time', 'flightTime', 'position', 'controls', 'perched', 'landing', 'poseHash'])
        assert.deepEqual(maintained[i][k], old.rows[i][k], `unchanged maintained pose ${run.name}/${i}/${k}`);
  }
  assert(read('semantics.json').pass);
  const archived = readFileSync(`${out}/before-served-main.js`, 'utf8');
  const rebound = readFileSync(`${out}/semantics-rebound-main.js`, 'utf8');
  const normalize = s => s.replace(/(\/node_modules\/[^"?]+)\?v=[^" ]+/g, '$1');
  assert.equal(normalize(rebound), normalize(archived), 'only Vite dependency versions rebound');
  assert.equal(read('semantics.json').runs[0].archivedHash, sha(archived));
  assert.equal(read('semantics.json').runs[0].executedHash, sha(rebound));
  assert(read('lifecycle.json').pass);
  result.runs = data.runs.map(r => ({ name: r.name, ...r.summary }));
  result.pass = true; console.log(JSON.stringify(result, null, 2));
} finally { writeFileSync(`${out}/evidence-regression.json`, JSON.stringify(result, null, 2)); }
