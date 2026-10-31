/** Pin both negatives. A clear variant endpoint never closes either failure. */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const out = resolve(process.argv[2]), read = p => JSON.parse(readFileSync(`${out}/${p}`, 'utf8'));
const original = read('original-ordered/trace.json'), trial = read('trial-ordered/trace.json');
const paired = read('matched-exact/trace.json'), placement = read('placement.json');
const row = (r,n) => r.rows.find(x => x.name === n);
const report = { pass: false, decision: 'REJECT default-off trial, both original and ordered variant negatives retained' };
try {
  assert.equal(original.rows.length,12); assert.equal(trial.rows.length,12);
  assert(!original.pass); assert.equal(trial.pass,true,'only the existing twelve-pose gate passes in the variant');
  assert.equal(row(original,'flight').visibility.wingWorldBlocked,29);
  assert.equal(row(original,'flight').visibility.wingSamples,124);
  const originalOrdered = row(original,'flight').flightSweep, trialOrdered = row(trial,'flight').flightSweep;
  assert.deepEqual(originalOrdered.map(s=>s.visibility.wingWorldBlocked),[0,0,48,29]);
  assert.deepEqual(trialOrdered.map(s=>s.visibility.wingWorldBlocked),[7,6,1,0]);
  for (const r of [original,trial]) {
    assert(row(r,'approach-2').distance >=21.9);
    for (const s of row(r,'flight').flightSweep) {
      assert.equal(s.visibility.crownSamples,284); assert.equal(s.visibility.worldBlocked,0);
      assert.equal(s.visibility.wingSamples,124);
    }
  }
  for (let i=0;i<12;i++) for (const key of ['name','time','flightTime','position','controls','perched','landing','poseHash'])
    assert.deepEqual(trial.rows[i][key],original.rows[i][key],`same actual ${key}`);
  assert.equal(paired.pass,true); assert.equal(paired.rows.length,11);
  for (const s of paired.rows) {
    assert.deepEqual(s.before.camera,s.after.camera); assert.deepEqual(s.before.position,s.after.position);
    const ref = row(original,s.name);
    if (ref) {
      assert.equal(s.poseHash,ref.poseHash); assert.deepEqual(s.camera,ref.camera); assert.equal(s.time,ref.time);
    } else {
      const frame = originalOrdered.find(x=>`flight-${String(x.fraction*100).padStart(3,'0')}`===s.name);
      assert(frame); assert.equal(s.time,frame.time); assert.deepEqual(s.camera,frame.camera);
    }
  }
  assert(placement.pass); report.original = originalOrdered.map(s=>s.visibility);
  report.variant = trialOrdered.map(s=>s.visibility);
  report.matched = paired.rows.map(s=>({name:s.name,time:s.time,before:s.before.visibility,after:s.after.visibility}));
  report.pass=true; console.log('PASS: original29, ordered variant7/6/1 negative, identical-camera pairs and placement lifecycle pinned');
} finally { writeFileSync(`${out}/regression.json`,JSON.stringify(report,null,2)); }
