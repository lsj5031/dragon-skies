import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const [baseline,profile,out]=process.argv.slice(2).map(p=>resolve(p));
const names=['00-entry','00a-approach','01-natural-red','02-sustained','03-departure','04-turn','05-second-approach'];
function pin(p){
 return {root:p.root,perched:p.perched,landing:p.landing,heading:p.heading,pitch:p.pitch,roll:p.roll,
  controls:p.controls,objects:p.objects,meshes:p.meshes,coverProof:p.coverProof,
  physical:p.physical,otherWorld:p.otherWorld,paws:p.paws,allInBand:p.allInBand,support:p.support,
  spheres:p.envelope.spheres};
}
function check(a,b){
 assert.equal(b.physical.triangles,79088);assert.equal(b.physical.hidden,0);
 assert.equal(b.meshes.length,70);assert.equal(b.physical.crossings,0);assert.equal(b.physical.clear,true);
 assert.deepEqual(pin(b),pin(a),'all stored behavior/geometry/cover components must remain exact');
}
const rows=[];
for(const name of names){
 const a=JSON.parse(readFileSync(resolve(baseline,name+'-pose.json')));
 const b=JSON.parse(readFileSync(resolve(profile,name+'-pose.json')));check(a,b);
 const mutant=structuredClone(b);mutant.meshes[0].position[0]+=.001;
 assert.throws(()=>check(a,mutant),'single actual vertex mutation must be rejected');
 const omitted=structuredClone(b);omitted.meshes.pop();
 assert.throws(()=>check(a,omitted),'omitted actual mesh must be rejected');
 rows.push({name,triangles:79088,meshes:70,spheres:b.envelope.spheres,exact:true});
}
const r=JSON.parse(readFileSync(resolve(profile,'adapter.json')));
assert.equal(r.status,'BOUNDED_DIAGNOSTIC_STOP');
assert.equal(r.originalGate,'FAIL_NOT_VERIFIED');
const phases=JSON.parse(readFileSync(resolve(profile,'owners.json'))).phases;
assert.deepEqual(phases.map(p=>p.phase),['first-approach','first-contact-descent','first-settle','first-departure','turn','second-approach','second-settle']);
assert.deepEqual(phases.slice(0,-1).map(p=>p.steps),[12,480,120,6,72,30]);
const last=phases.at(-1);assert(last.steps>=32);assert(last.steps<480);
assert(last.owners['protectObject:proposal'].calls>0);
const mapped=JSON.parse(readFileSync(resolve(profile,'source-ranked-stacks.json')));
assert(mapped.sourceHashesVerified);
assert(mapped.self.some(s=>s.function==='ensure'&&s.source==='src/world/collision.js'&&s.line===857));
const result={passed:true,rows,vertexMutantKilled:true,omittedMeshMutantKilled:true,
 actualFromBootSequencePinned:true,profiledSecondSettleSteps:last.windowSteps??last.steps,
 sourceLineMappingVerified:true,scope:'Exact actual retained CPU route checkpoints, not sparse replay. Profile mutation tests alter complete observations; no production mutation/fix or browser equivalence claim.'};
writeFileSync(out,JSON.stringify(result,null,2));console.log(result);
