import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {deserialize} from 'node:v8';
import {writeBoundary} from './fromstart73-boundary.mjs';
const root=new URL('../',import.meta.url).pathname,out=resolve(process.argv[2]);
mkdirSync(out,{recursive:true});
function run(name,mutant){
 const dir=resolve(out,name);
 execFileSync(process.execPath,[resolve(root,'tools/fromstart73.mjs'),dir],{
  cwd:root,env:{...process.env,FROMSTART73_MUTANT:mutant??''},timeout:60000,stdio:'pipe'});
 return JSON.parse(readFileSync(resolve(dir,'adapter.json')));
}
function check(r){
 assert.equal(r.status,'PARTIAL_ADAPTER_NO_RENDERING_EQUIVALENCE');
 assert.equal(r.originalGate,'FAIL_NOT_VERIFIED');assert.equal(r.checkpointComplete,false);
 assert.equal(r.counts['main.step'],13);
 for(const owner of ['flight.update','rig.applyPose','collision.resolve'])assert.equal(r.counts[owner],52);
 for(const owner of ['collision.beginStep','collision.protectObject','input.update','tour.update',
  'ocean.update','clouds.update','surf.update','map.update','marks.update','actions.update','eggs.update'])
  assert.equal(r.counts[owner],13,owner);
 assert.equal(r.boundary.actorTriangles,79088);assert.equal(r.boundary.actorMeshes,70);
 assert.equal(r.boundary.coast.status,'loaded');assert.equal(r.boundary.worldTriangles,340933);
 assert(Math.hypot(...r.boundary.root.map((v,i)=>v-[60,145,820][i]))>2,'real movement, not just counters');
 assert(r.checkpoints[0].bytes>1000000);
 assert(r.unsupportedOwners.length>0);assert.equal(r.checkpoints[0].resumable,false);
}
const a=run('one'),b=run('two');check(a);check(b);
assert.deepEqual(a.counts,b.counts);assert.deepEqual(a.boundary,b.boundary);
assert.equal(a.physicsDigest,b.physicsDigest,'every visible vertex and mesh matrix repeat exactly');
const data=deserialize(readFileSync(resolve(out,'one/startup-boundary.bin')));
assert.equal(data.clocks.simTime,a.boundary.simTime);
assert.equal(data.dragon.instance.flight.position.z,a.boundary.root[2]);
assert(data.collision.cells instanceof Map);
assert.equal(data.dragon.instance.flight.collision.triCount,data.collision.triCount);
const mutant=run('zero-step','zero-step');
let killed=false;try{check(mutant);}catch{ killed=true; }
assert(killed,'zero-dt production step mutant must fail movement, even with every counter present');
assert.notEqual(mutant.physicsDigest,a.physicsDigest);
const weak=new WeakMap(),fn=()=>{},fixture={weak,alias:weak,fn,fnAlias:fn};
fixture.self=fixture;
writeBoundary(resolve(out,'identity.bin'),fixture);
const copied=deserialize(readFileSync(resolve(out,'identity.bin')));
assert.equal(copied.self,copied);assert.equal(copied.weak,copied.alias);
assert.equal(copied.fn,copied.fnAlias);
const report={passed:true,checks:['two independent deterministic startup runs','all real step/flight/rig/collision/world owner counts',
 '79088 actual triangles and loaded original world','binary boundary identity/data readback including unsupported owner aliases','zero-dt no-gameplay mutant killed'],
 physicsDigest:a.physicsDigest,mutantKilled:killed,originalGate:'FAIL_NOT_VERIFIED',
 scope:'CPU startup replay only. No GPU, trusted-input, restart or original route equivalence claim.'};
writeFileSync(resolve(out,'regression.json'),JSON.stringify(report,null,2));console.log(report);
