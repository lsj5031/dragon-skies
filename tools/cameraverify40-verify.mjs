import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const evidence = resolve(process.argv[2]);
const sha = b => createHash('sha256').update(b).digest('hex');
const load = name => JSON.parse(readFileSync(resolve(evidence, name)));
const release = load('release-exact/regression.json');
const candidate = load('candidate-final/framing.json');
assert.equal(release.status, 'PASS');
assert.equal(candidate.status, 'PASS');
assert.equal(release.steps.length, 244);
assert.equal(release.sourceSHA256, sha(readFileSync(root + 'src/main.js')));
assert.equal(candidate.sources['src/main.js'], release.sourceSHA256);
assert.equal(execFileSync('git', ['-C', root, 'diff', '323c4dd6028cafb6c529864e81ec39f3ceb80bf7',
  '--name-only', '--', 'src', 'public', 'package.json', 'package-lock.json'], {encoding:'utf8'}), '');
assert(release.parity.position < 1e-9 && release.parity.quaternion < 1e-12 && release.parity.fov < 1e-9);
assert(release.steps.every(s => s.visibility.crownSamples === 284 && s.visibility.wingSamples === 124));
// This expected failure stays distinct from camera source parity.
assert.equal(release.strictVisibilityPass, false, 'retain strict original visibility negative');
const run = candidate.runs.find(r => r.mode === 'candidate');
assert.equal(run.fixture.enabled,true);
assert.equal(candidate.runs.find(r=>r.mode==='baseline').fixture.enabled,false);
assert(run.trace.every(s=>s.near>0&&Number.isFinite(s.fov)&&s.aspect===1600/900));
assert(run.candidate40.geometry.control.detected, 'authored triangle negative control');
assert.equal(run.candidate40.geometry.samples, run.trace.length);
assert.equal(run.candidate40.geometry.skippedReset, 1);
const steps = run.trace.slice(1).flatMap((s,i) => i+1===run.resetIndex ? [] :
  [Math.hypot(...s.p.map((v,j)=>v-run.trace[i].p[j]))]);
assert(Math.max(...steps) <= .500001, 'original 60m/s fixed-step lens bound');
const pngs = [];
for(const directory of ['candidate-final','release-exact']) {
  for(const name of readdirSync(resolve(evidence,directory)).filter(n=>n.endsWith('.png'))) {
    const path=resolve(evidence,directory,name), b=readFileSync(path);
    assert.equal(b.readUInt32BE(16),1600); assert.equal(b.readUInt32BE(20),900);
    pngs.push({path,sha256:sha(b),width:1600,height:900});
  }
}
assert.equal(pngs.length,22);
for(const capture of candidate.captures) {
  assert.equal(sha(readFileSync(capture.path)),capture.sha256);
  if(capture.mode==='candidate') assert.equal(capture.poseSHA256,
    candidate.captures.find(c=>c.mode==='baseline'&&c.name===capture.name).poseSHA256);
}
const report = {
  status:'PASS', meaning:'Evidence integrity and test execution, not camera safety or CG promotion',
  releaseParity:release.parity,
  strictVisibility:{status:'EXPECTED_FAIL',steps:244,crownRays:284,membraneRays:124,
    blockedFrames:release.steps.filter(s=>s.visibility.worldBlocked||s.visibility.wingWorldBlocked).length,
    maximumCrownBlocked:Math.max(...release.steps.map(s=>s.visibility.worldBlocked)),
    maximumMembraneBlocked:Math.max(...release.steps.map(s=>s.visibility.wingWorldBlocked))},
  nearplane:run.candidate40.geometry,
  lens:{samples:run.trace.length,maxWorldStep:Math.max(...steps),maxRelativeStep:run.lensPath.maxRelativeStep,
    centrelineCrossings:run.lensPath.crossings.length},
  interfaces:run.candidate40, pngs,
  sourceSHA256:release.sourceSHA256,
  openNegatives:['strictoutside7max1','membrane','dense244'],
  fold:'No rerun: current exact12phase 0/0 is distinct from historical392/373 expected FAIL',
  claimsExcluded:['CG acceptance','GPU/FPS','global safety','cold load reliability'],
};
writeFileSync(resolve(evidence,'verification.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({status:report.status,releaseParity:report.releaseParity,
  strictVisibility:report.strictVisibility,lens:report.lens,
  nearplane:{pass:report.nearplane.pass,hits:report.nearplane.hits.length,
    testedSegments:report.nearplane.testedSegments},pngs:pngs.length}));
