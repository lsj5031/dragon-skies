import assert from 'node:assert/strict';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const root=new URL('../',import.meta.url).pathname,evidence=resolve(process.argv[2]);
const read=p=>JSON.parse(readFileSync(resolve(evidence,p),'utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const r=read('natural-lifecycle-final/natural.json');
assert.equal(r.status,'SCOPED_CONTACT_PASS_STRICT_ROOT_FAIL');
for(const [p,h] of Object.entries(r.sources))assert.equal(sha(readFileSync(root+p)),h,p);
const images=[];
for(const run of r.runs) {
  assert.equal(run.captures.length,8);
  for(const capture of [...run.captures,run.inspection]) {
    const bytes=readFileSync(capture.path);
    assert.equal(sha(bytes),capture.sha256);assert.equal(bytes.readUInt32BE(16),1600);
    assert.equal(bytes.readUInt32BE(20),900);images.push({path:capture.path,sha256:capture.sha256});
  }
  assert.equal(run.observations.length,1268);
  assert(run.observations.every(o=>o.triangles===79088&&o.minimum>=0));
  assert.equal(run.strictRoot.status,'FAIL');assert.equal(run.strictRoot.threshold,3.39);
  assert.equal(run.trusted.filter(e=>e.key==='e'&&e.trusted).length,2);
}
assert.equal(r.runs[0].captures[0].sha256,r.runs[1].captures[0].sha256,'actual entry pixel parity');
assert(!r.runs[0].contactBand.passed);assert(r.runs[0].contactBand.feet.every(y=>y>.03));
assert(r.runs[1].contactBand.passed);assert(r.runs[1].contactBand.feet.every(y=>y>=0&&y<.03));
const lifecycle=r.runs[1].lifecycle;
assert(lifecycle.exactTakeoff&&lifecycle.exactArrival&&lifecycle.exactDispose);
assert(!lifecycle.lost&&!lifecycle.restored&&lifecycle.disposed&&!lifecycle.enabled);
assert(lifecycle.sceneDisposed&&lifecycle.unavailable==='collision registration changed');
const regression=read('regression-final.json'),geometry=read('geometry-final.json');
assert.equal(regression.status,'PASS');assert.equal(geometry.status,'PASS');
const head=read('adversaries-final/actual-head.json');
assert(head.cases[1].envelope.poseRejected&&head.cases[1].envelope.exactLimbSupport);
assert(head.translationCases.every(c=>c.safe&&c.envelope.accepted&&c.envelope.exactLimbSupport));
assert(head.secondWall.envelope.accepted&&head.secondWall.envelope.exactLimbSupport);
assert(head.secondWall.max[0]<-.04&&head.secondWall.min[1]>0);
const started=read('active.json').started_at*1000;
const firstOrdered=(statSync(resolve(evidence,'game/00-entry.png')).mtimeMs-started)/1000;
const firstPair=(statSync(resolve(evidence,'game/paired-after.png')).mtimeMs-started)/1000;
assert(firstOrdered<480&&firstPair<480);
const report={status:'SCOPED_PASS_WITH_RETAINED_FAILURES',images,sourceIdentity:true,
  observations:2536,trianglesPerObservation:79088,lifecycle,
  firstOrderedSeconds:firstOrdered,firstPairedSeconds:firstPair,
  baselineFeet:r.runs[0].contactBand.feet,candidateFeet:r.runs[1].contactBand.feet,
  strictRoot:r.runs.map(x=>x.strictRoot),
  preservedFailures:['game/exactpaw45.json','geometry.json','natural-final/natural.json'],
  openNegatives:r.openNegatives,
  scope:'Exact registered support plane only. No release/default safety, CG or GPU/FPS acceptance.'};
writeFileSync(resolve(evidence,'verification.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));
