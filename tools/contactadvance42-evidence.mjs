import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const out=resolve(process.argv[2]),hash=b=>createHash('sha256').update(b).digest('hex');
const load=p=>JSON.parse(readFileSync(resolve(out,p),'utf8'));
const runs={};
for(const name of ['baseline','disabled','candidate-final']){
  const report=load(name+'/posetransaction41.json');
  assert.equal(report.status,'FAIL');
  assert.match(report.error,/strict body clearance gate/);
  assert.equal(report.teardown,'closed');
  assert(report.trusted.every(k=>k.trusted));
  const captures=report.captures.map(c=>{
    const bytes=readFileSync(c.path),dimensions=[bytes.readUInt32BE(16),bytes.readUInt32BE(20)];
    assert.deepEqual(dimensions,[1600,900]);assert.equal(hash(bytes),c.sha256);
    return {name:c.name,path:c.path,dimensions,sha256:c.sha256};
  });
  assert.equal(captures.length,9);
  assert(Math.abs(report.transaction.motion.simTimeAdvanced-.7)<1e-9);
  runs[name]={motion:report.transaction.motion,status:report.status,teardown:report.teardown,
    sampledPoseRejections:report.transaction.rejections,sourceHashes:report.sources,captures};
}
assert.equal(runs.baseline.motion.displacement,0);
assert.equal(runs.disabled.motion.displacement,8.237205436523357);
assert(runs['candidate-final'].motion.displacement>0);
const candidate=load('candidate-final/posetransaction41.json'),rows=candidate.physical42.rows;
assert.equal(rows.length,805);
assert(rows.every(r=>r.triangles===79088&&r.minimum>0));
assert.equal(candidate.calibration.independent.uncoveredTriangles,0);
const stand=candidate.samples.find(s=>s.name==='01-natural-perch').time;
const takeoff=rows.filter(r=>r.time>stand);
assert.equal(takeoff.length,84);
assert(takeoff.every(r=>r.accepted));
assert(new Set(takeoff.map(r=>r.wingChecksum)).size>1);
const source=readFileSync(new URL('../src/world/collision.js',import.meta.url));
assert.equal(hash(source),candidate.sources['src/world/collision.js']);
const active=load('active.json'),first=statSync(resolve(out,'baseline/00-entry.png'));
const firstArtifactSeconds=(first.birthtimeMs/1000)-active.started_at;
assert(firstArtifactSeconds<480);
const evidence={scope:'Bounded linear posed-cover experiment, not release, nonlinear continuous, global geometry or CG acceptance.',
  firstArtifactSeconds,originalPNGs:27,runs,physical:{
    floor:candidate.physical42.plane,fixedStepStates:rows.length,trianglesPerState:79088,
    minimumSignedFloorGap:Math.min(...rows.map(r=>r.minimum)),
    takeoffStates:takeoff.length,distinctTakeoffWingChecksums:new Set(takeoff.map(r=>r.wingChecksum)).size,
    actualTakeoffRollbacks:takeoff.filter(r=>r.rejected),
    staticCoverContainment:candidate.calibration.independent,
    limitation:'All vertices witnessed against the authored floor plane at every fixed step; walls/roof tested separately in actual-head fixtures. Not every authored world triangle was independently measured during the game sequence.'}};
writeFileSync(resolve(out,'contactadvance42-evidence.json'),JSON.stringify(evidence,null,2)+'\n');
console.log(JSON.stringify({passed:true,originalPNGs:27,firstArtifactSeconds,
  candidateDisplacement:runs['candidate-final'].motion.displacement,
  minimumSignedFloorGap:evidence.physical.minimumSignedFloorGap,
  actualTakeoffRollbacks:evidence.physical.actualTakeoffRollbacks.length}));
