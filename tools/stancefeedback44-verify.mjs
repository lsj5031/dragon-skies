import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const out=resolve(process.argv[2]),root=new URL('../',import.meta.url).pathname;
const read=p=>JSON.parse(readFileSync(resolve(out,p),'utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const r=read('final/stancefeedback44.json'),g=read('geometry.json'),unit=read('unit.json');
assert.equal(r.status,'FAIL');assert.equal(r.contactBand.maximum,.03);assert(!r.contactBand.passed);
assert(r.acquired&&r.visibleChange);assert.equal(r.errors.length,0);
assert.deepEqual(r.pairs[0].pose.matched,r.pairs[1].pose.matched);
assert(r.pairs[1].pose.feet.every(v=>v>.03));assert(r.pairs[1].pose.minimum>=0);
assert(r.pairs[1].pose.orientation.flat().every(o=>o.upDot>.999999&&Math.abs(o.forwardDot)<1e-6));
assert(r.authoredFloorSafety&&r.observations.length>1200);
assert(r.observations.every(o=>o.minimum>=0&&o.triangles===79088));
assert(r.lifecycle.exactTakeoff&&r.lifecycle.exactArrival&&r.lifecycle.exactDispose);
assert(!r.lifecycle.lost&&r.lifecycle.restored&&r.lifecycle.disposed&&!r.lifecycle.enabled);
assert.deepEqual(r.captures.map(c=>c.name),['00-entry','01-approach','02-descent','02-touchdown',
  '02-landing','03-perch','04-takeoff','05-departure']);
const images=[...r.captures,...r.pairs].map(c=>{
  const b=readFileSync(c.path);
  assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);assert.equal(sha(b),c.sha256);
  return {path:c.path,width:1600,height:900,sha256:c.sha256};
});
for(const [p,h] of Object.entries(r.sources))assert.equal(sha(readFileSync(root+p)),h,'captured source exact '+p);
assert.equal(unit.status,'PASS');assert.equal(g.status,'EXPECTED_FAIL');
assert(g.legs.every(l=>l.requiredVisibleGap>.03));
const h=read('head-owner/actual-head.json');
assert(h.cases.find(c=>c.enabled).envelope.poseRejected);
assert(h.translationCases.every(c=>c.safe));
assert(h.secondWall.triangles===79088&&h.secondWall.envelope.accepted&&!h.secondWall.envelope.recovering);
const fold=read('fold12-original/results.json');
assert.equal(fold.length,12);
assert(fold.every(r=>r.intersections.every(n=>n.count===0)));
assert(fold.every(r=>r.geometry.flat().every(g=>g.minDomain>-1e-6&&g.area>.01&&g.vertices>200&&g.faces>400)));
assert([0,1].every(p=>fold.some(r=>r.geometry.every(w=>w[p].maxBow>.005&&w[p].maxLag>1e-7))));
const natural=r.observations.filter(o=>o.perched);
const last=natural.at(-1);
const summary={status:'PASS_EVIDENCE_RETAINS_CONTACT_FAIL',acceptance:false,images,
  sourceHashesExact:true,observations:r.observations.length,minimum:Math.min(...r.observations.map(o=>o.minimum)),
  finalNaturalFeet:last.feet,finalNaturalCover:last.cover,
  geometricVisibleGapLowerBounds:g.legs.map(l=>l.requiredVisibleGap),
  lifecycle:r.lifecycle,pairedFeet:r.contactBand.feet,
  naturalPoseRejections:natural.filter(o=>o.poseRejected).length,
  headAndSecondWall:true,unit:true,currentFold:{phases:12,cuts:[0,0],originalGates:true},
  openNegatives:r.openNegatives,warning:r.warning};
writeFileSync(resolve(out,'verification.json'),JSON.stringify(summary,null,2)+'\n');
console.log(JSON.stringify({...summary,images:images.length}));
