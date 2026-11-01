import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
const [fixture,out]=process.argv.slice(2).map(p=>resolve(p));
const root=new URL('../',import.meta.url).pathname;
const base='8028a8f020a7a3f92f37011d78e6289c07131271';
const run=(name,extra={})=>{
 const result=out+'.'+name+'.json',orders=out+'.'+name+'-orders.json';
 execFileSync(process.execPath,[resolve(root,'tools/settleowner72-repro.mjs'),fixture,result],{
  cwd:root,env:{...process.env,SETTLE72_BASE:'',SETTLE72_CPU:'',SETTLE72_MUTANT:'',
   SETTLE72_ORDERS:orders,...extra},timeout:120000,maxBuffer:1024*1024});
 return {result:JSON.parse(readFileSync(result)),orders:JSON.parse(readFileSync(orders))};
};
const old=run('baseline',{SETTLE72_BASE:base}),current=run('current');
assert.deepEqual(current.orders,old.orders,'every consumed candidate index, including early-exit prefixes, preserves exact order');
assert.deepEqual(current.result.warmRows,old.result.warmRows,'persistent warm cover counts remain exact');
assert.deepEqual(current.result.transactions,old.result.transactions,
 'complete retained79088 roots, envelopes, geometry and cover hashes remain exact');
assert(current.result.transactions.every(r=>r.envelope.poseRejected));
const mutant=run('reversed-children',{SETTLE72_MUTANT:'1'});
assert.notDeepEqual(mutant.orders,old.orders,'unsafe candidate-order mutant must be killed');
const result={passed:true,base,fixture,triangles:79088,meshes:70,
 failedProposals:current.result.transactions.length,candidateTraversals:current.orders.length,
 candidateIndicesCompared:current.orders.reduce((n,a)=>n+a.length,0),
 exactCandidateOrder:true,exactWarmCoverCounts:true,exactTransactions:true,
 reversedChildOrderMutantKilled:true,
 retainedSecondApproachCovers:current.result.warmRows.at(-1).retainedSpheres,
 reconstructedSecondApproachCovers:current.result.warmRows.at(-1).spheres,
 scope:'Exact baseline71 parity of a bounded retained actor fixture. Sparse saved poses do not reconstruct original continuous partition/rig/world history. Original floor180000ms gate remains FAIL/unverified.'};
writeFileSync(out,JSON.stringify(result,null,2));console.log(result);
