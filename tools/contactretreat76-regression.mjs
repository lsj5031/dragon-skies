import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import * as T from 'three';
import {actorTriangles,verifyRetreatSweep} from './contactretreat76-sweep.mjs';
const root=new URL('../',import.meta.url).pathname,out=resolve(process.argv[2]);
const reuse=process.argv.includes('--reuse');
mkdirSync(out,{recursive:true});
function run(name,base='',steps=34){
 const dir=resolve(out,name);
 try{if(!reuse)execFileSync(process.execPath,[resolve(root,'tools/fromstart73.mjs'),dir,'--route'],{
  cwd:root,env:{...process.env,CONTACT76_STEPS:String(steps),CONTACT76_BASE:base},timeout:180000,stdio:'pipe'});}
 catch(e){if(e.status!==2)throw e;}
 const r=JSON.parse(readFileSync(resolve(dir,'adapter.json')));
 assert.equal(r.status,'BOUNDED_CONTACT_REPRO',r.error);return {r,dir};
}
if(process.argv.includes('--route-check')){
 const r=JSON.parse(readFileSync(resolve(out,'../route/adapter.json')));
 const e=JSON.parse(readFileSync(resolve(out,'extended-regression.json')));
 assert.equal(r.status,'PARTIAL_CPU_ROUTE_COMPLETED_NOT_ORIGINAL_GATE');
 assert.deepEqual(r.segments.map(s=>[s.phase,s.completedSteps]),[
  ['first-approach',12],['first-contact-descent',480],['first-settle',120],
  ['first-departure',6],['turn',72],['second-approach',30],['second-settle',480],
  ['second-sustained',120],['edge-departure',24],['outside',180]]);
 assert(r.segments.every(s=>s.status==='completed'&&s.boundMs===180000&&s.elapsedMs<=s.boundMs));
 assert.equal(r.observations.length,11);
 for(const p of r.observations){
  assert.equal(p.physical.triangles,79088);assert.equal(p.physical.hidden,0);
  assert(p.physical.clear&&p.otherWorld.clear);assert.equal(p.physical.crossings,0);
  assert.equal(p.coverProof.length,70);assert(p.coverProof.every(c=>c.complete&&c.maximumExcess<1e-7));
 }
 const named=name=>r.observations.find(p=>p.name===name);
 for(const name of ['01-natural-red','02-sustained','06-second-settle','07-second-sustained']){
  const p=named(name);assert(p.perched&&p.allInBand&&!p.envelope.recovering&&p.envelope.accepted);
 }
 const outside=named('09-outside');
 assert(!outside.perched&&outside.physical.covered===0&&outside.paws.every(p=>p.covered===0));
 assert.equal(named('03-departure').perched,false);assert.equal(named('08-edge-transition').perched,false);
 assert(Math.abs(named('04-turn').heading-named('02-sustained').heading)>.01);
 assert.equal(r.setup.rebuiltTriangles,r.setup.originalTriangles+4);assert.equal(r.setup.coast.status,'loaded');
 assert.equal(r.sourceHashes['src/world/collision.js'],e.sourceHash);
 assert.equal(e.completeContinuousRetreats.length,r.segments.reduce((n,s)=>n+s.contourRetreats,0));
 const extended=JSON.parse(readFileSync(resolve(out,'extended/adapter.json')));
 assert.deepEqual(extended.segments.at(-1).rejectionExamples,r.segments.find(s=>s.phase==='second-settle').rejectionExamples);
 const result={passed:true,scope:'CPU route gates only; original browser trusted-input/render/presentation gates unverified.',
  executed:r.segments.map(s=>({phase:s.phase,steps:s.completedSteps,elapsedMs:s.elapsedMs})),
  completeCheckpoints:11,trianglesPerCheckpoint:79088,meshesPerCheckpoint:70,
  everyChangedRetreatIndependentlyAudited:e.completeContinuousRetreats.length,
  secondNaturalSettle:true,outsideNoContact:true,fullGeometryAndCoverSafety:true,
  originalGate:r.originalGate,sourceHash:e.sourceHash};
 writeFileSync(resolve(out,'route-check.json'),JSON.stringify(result,null,2));console.log(result);process.exit(0);
}
if(process.argv.includes('--extended')){
 const {r,dir}=run('extended','',70),proofs=r.segments.flatMap(s=>s.retreatProofs);
 const p=JSON.parse(readFileSync(resolve(dir,'contact76-stop-pose.json')));
 assert.equal(r.segments.at(-1).completedSteps,70);
 assert(proofs.length>2);assert.equal(proofs.length,r.segments.reduce((n,s)=>n+s.contourRetreats,0));
 assert(proofs.every(p=>p.triangles===79088&&p.continuousIntersections===0&&p.maxError<1e-9));
 assert(p.physical.clear&&p.otherWorld.clear);assert.equal(p.physical.crossings,0);
 assert(p.coverProof.every(c=>c.complete&&c.maximumExcess<1e-7));
 const result={passed:true,actualSecondSettleSteps:70,completeContinuousRetreats:proofs,
  physical:p.physical,otherWorld:p.otherWorld,root:p.root,allInBand:p.allInBand,
  sourceHash:r.sourceHashes['src/world/collision.js'],scope:'Independent full triangle CCD for every changed retreat in the actual from-boot prefix.'};
 writeFileSync(resolve(out,'extended-regression.json'),JSON.stringify(result,null,2));console.log(result);process.exit(0);
}
const baseline=run('baseline','b908df9'),candidate=run('candidate');
assert.equal(candidate.r.sourceHashes['src/world/collision.js'],
 createHash('sha256').update(readFileSync(resolve(root,'src/world/collision.js'))).digest('hex'));
const phase=r=>r.segments.find(s=>s.phase==='second-settle');
const a=phase(baseline.r),b=phase(candidate.r);
assert.equal(a.completedSteps,34);assert.equal(b.completedSteps,34);
const original=JSON.parse(readFileSync('/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261102-1308/A/corrected-route/adapter.json'));
assert.deepEqual(a.rejectionExamples,phase(original).rejectionExamples,'reproduce actual uninterrupted 33/34 counterexample exactly');
function requireProgress(row){
 const roots=[33,34].map(step=>row.rejectionExamples.find(r=>r.step===step).root);
 assert(Math.hypot(...roots[1].map((v,i)=>v-roots[0][i]))>.1,
  'consecutive rejected proposals must make safe accepted-presentation progress');
}
assert.throws(()=>requireProgress(a),'actual repeated rollback is the red behavior gate');
requireProgress(b);
const proofs=candidate.r.segments.flatMap(s=>s.retreatProofs);
assert(proofs.length>0,'changed policy must produce safe progress, not merely retain the blocked pose');
assert.equal(baseline.r.segments.reduce((n,s)=>n+s.contourRetreats,0),0);
assert.equal(proofs.length,candidate.r.segments.reduce((n,s)=>n+s.contourRetreats,0),'independently check every changed retreat');
assert(proofs.every(p=>p.continuousIntersections===0&&p.triangles===79088));
for(const name of ['baseline','candidate']){
 const p=JSON.parse(readFileSync(resolve(out,name,'contact76-stop-pose.json')));
 assert.equal(p.physical.triangles,79088);assert.equal(p.physical.hidden,0);
 assert.equal(p.physical.crossings,0);assert(p.physical.clear);assert(p.otherWorld.clear);
 assert(p.coverProof.every(c=>c.complete&&c.maximumExcess<1e-7));
}
const stopped=name=>JSON.parse(readFileSync(resolve(out,name,'contact76-stop-pose.json')));
assert.deepEqual(stopped('candidate').controls,stopped('baseline').controls,'current control intent is not restored or rewritten');
assert.equal(candidate.r.counts['flight.update'],baseline.r.counts['flight.update']);
assert.equal(candidate.r.counts['rig.applyPose'],baseline.r.counts['rig.applyPose']);
const group=new T.Group();
for(const m of stopped('candidate').meshes){
 const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(m.position,3));
 if(m.index)g.setIndex(m.index);
 const o=new T.Mesh(g);o.matrixAutoUpdate=false;o.matrix.fromArray(m.matrix);group.add(o);
}
const all=actorTriangles(group),move=[0,-100,0],through=all.map((v,i)=>v+move[i%3]);
const surfaces=candidate.r.setup.triangles;
const checkOracle=api=>assert.throws(()=>api.verifyRetreatSweep(all,through,move,surfaces),
 /intersects fixture/,'clear endpoints must not excuse a complete actor crossing the floor');
checkOracle({verifyRetreatSweep});
const oracleSource=readFileSync(resolve(root,'tools/contactretreat76-sweep.mjs'),'utf8')
 .replace("from 'three'",`from ${JSON.stringify(import.meta.resolve('three'))}`)
 .replace('function intersects(a,b,move){','function intersects(a,b,move){return false;');
const unsafeOracle=await import('data:text/javascript;base64,'+Buffer.from(oracleSource).toString('base64'));
assert.throws(()=>checkOracle(unsafeOracle),'a disabled continuous oracle must fail the behavior gate');
const result={passed:true,baselineActualCounterexampleExact:true,baselineNoProgressRed:true,
 candidateSafeProgressGreen:true,currentControlsAndUpdateCountsExact:true,
 unsafeContinuousOracleMutantKilled:true,completeContinuousRetreats:proofs,
 candidateSecondSettle:b,scope:'Actual uninterrupted boot prefix, full actor continuous translation oracle; not a full route acceptance pass.'};
writeFileSync(resolve(out,reuse?'hardened-regression.json':'regression.json'),JSON.stringify(result,null,2));console.log(result);
