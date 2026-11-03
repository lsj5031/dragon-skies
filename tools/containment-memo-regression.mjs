// CPU-only: node tools/containment-memo-regression.mjs OUTPUT_DIR ORIGINAL_DIR [--memoize] [--timing-only] [--safety]
// Same production response/budget, with actual ray work counted separately from replayed charges.
import {registerHooks} from 'node:module';
import fs,{readFileSync,writeFileSync} from 'node:fs';
import {syncBuiltinESMExports} from 'node:module';
import {Vector3} from 'three';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const main=process.argv[1]===new URL(import.meta.url).pathname;
if(main){
 process.env.CONTAINMENT_MEMOIZATION_MODE=process.argv.includes('--memoize')?'on':'off';
 process.env.CONTAINMENT_MEMO_SAFETY=process.argv.includes('--safety')?'on':'off';
 process.env.NODE_OPTIONS=[process.env.NODE_OPTIONS,'--import='+import.meta.url].filter(Boolean).join(' ');
}
const enabled=process.env.CONTAINMENT_MEMOIZATION_MODE==='on';
const safety=process.env.CONTAINMENT_MEMO_SAFETY==='on';
if(safety){
 const read=fs.readFileSync,target=new URL('../src/world/collision.js',import.meta.url).pathname;
 fs.readFileSync=function(file,...args){
  const result=read.call(this,file,...args);if(String(file)!==target)return result;
  let s=String(result);
  const replace=(a,b)=>{assert.equal(s.split(a).length,2,'Unique safety probe marker');s=s.replace(a,b);};
  replace('const insideAbove = (p, spend = null) => {',
   'const insideAbove = (p, spend = null) => { if(spend)globalThis.__memoRayCalls=(globalThis.__memoRayCalls??0)+1;');
  replace('const actualContact = s => {',
   'globalThis.__memoSafety={vertex:containedVertex,reset(){containmentMemo=new WeakMap();},narrowphase};\n    const actualContact = s => {');
  return typeof result==='string'?s:Buffer.from(s);
 };syncBuiltinESMExports();
}
registerHooks({load(url,context,next){
 const result=next(url,context);let s=String(result.source);
 if(url.endsWith('/tools/world-passage-regression.mjs')){
  const marker='const collision=createCollision({sources:';
  assert.equal(s.split(marker).length,2,'Unique actual world collider factory');
  s=s.replace(marker,'const collision=createCollision({memoizeContainment:'+enabled+',sources:');
 }else if(url.endsWith('/tools/narrowphase-work-attribution.mjs')){
  s=s.replace("if(process.argv[1]===new URL(import.meta.url).pathname){",
   "if(process.argv[1]===new URL('./containment-memo-regression.mjs',import.meta.url).pathname){");
 }else if(url.endsWith('/tools/consecutive-collision-recovery.mjs')){
  const marker='const stable=Object.fromEntries(Object.entries(response)';
  assert.equal(s.split(marker).length,2,'Unique response timing capture');
  s=s.replace(marker,"(globalThis.__memoTimings??=[]).push({name,i,ms:response.ms,buildMs:response.buildMs,solveMs:response.solveMs});"+marker);
  if(safety){
   const inside='if(collision.insideAbove(v.fromBufferAttribute(p,i).applyMatrix4(n.matrixWorld)))count++;';
   assert.equal(s.split(inside).length,2,'Unique actual inside-vertex witness');
   s=s.replace(inside,'if(collision.insideAbove(v.fromBufferAttribute(p,i).applyMatrix4(n.matrixWorld))){count++;globalThis.__memoInsidePoint??=v.toArray();}');
  }
 }else return result;
 return {...result,source:s};
}});
if(main){
 const out=resolve(process.argv[2]),original=process.argv[3]?resolve(process.argv[3]):null;
 const timingOnly=process.argv.includes('--timing-only');
 await import(timingOnly?'./consecutive-collision-recovery.mjs':'./narrowphase-work-attribution.mjs');
 const report=JSON.parse(readFileSync(out+'/consecutive-recovery.json'));
 const baseline=original?JSON.parse(readFileSync(original+'/consecutive-recovery.json')):null;
 let endpoints=0,fullbuffers=0;const first={};
 for(const [name,c]of Object.entries(report.cases)){
  for(const t of c.ticks){
   endpoints++;
   if(baseline){
    const {trace,...actual}=t,{trace:ignored,...expected}=baseline.cases[name].ticks[t.i];
    assert.deepEqual(actual,expected,'Exact original response/pose/oracle '+name+'/'+t.i);
    if([0,3,15].includes(t.i)){
     assert.equal(Buffer.compare(readFileSync(out+'/'+name+'-'+t.i+'.f64'),readFileSync(original+'/'+name+'-'+t.i+'.f64')),0,'Exact original fullbuffer '+name+'/'+t.i);fullbuffers++;
    }
   }
  }
  const t=c.ticks[0];
  first[name]={position:t.position,response:t.response,passes:t.trace?.passes,firstExhaustion:t.trace?.firstExhaustion};
 }
 const result={enabled,timingOnly,endpoints,fullbuffers,firstTicks:first,timings:globalThis.__memoTimings,
  continuousFullrig:false,CPUstrict:'FAILED',fullrig:'OPEN',nativeGPU:'unknown',CGaccepted:false};
 if(safety){
  assert(enabled,'Safety memo probes require --memoize');
  const probe=globalThis.__memoSafety,state=probe.narrowphase,mesh={};
  const saved={work:state.work,exhausted:state.exhausted};
  const budget=(work=0)=>Object.assign(state,{work,exhausted:false});
  const inside=new Vector3().fromArray(globalThis.__memoInsidePoint),point=inside.clone().add(new Vector3(0,100,0));
  probe.reset();budget();
  const q0=globalThis.__memoRayCalls;
  assert.equal(probe.vertex(mesh,0,point),false,'Actual above-solid point is outside');
  const cost=state.work;assert(cost>1);
  const q1=globalThis.__memoRayCalls;
  assert.equal(q1,q0+1);
  assert.equal(probe.vertex(mesh,0,point),false);
  assert.equal(globalThis.__memoRayCalls,q1,'Completed exact point reuses expensive ray');
  assert.equal(state.work,2*cost,'Cached proof pays every original charge');
  point.copy(inside);
  assert.equal(probe.vertex(mesh,0,point),true,'Changed actual coordinates invalidate cached outside');
  assert.equal(globalThis.__memoRayCalls,q1+1);
  point.y+=100;probe.reset();budget(state.budget-1);
  assert.equal(probe.vertex(mesh,1,point),true,'Unresolved partial ray stays conservative');
  assert(state.exhausted);const q2=globalThis.__memoRayCalls;
  budget();
  assert.equal(probe.vertex(mesh,1,point),false,'Partial unresolved answer must not be memoized');
  assert.equal(globalThis.__memoRayCalls,q2+1);
  const fullCost=state.work;budget(state.budget-fullCost+1);
  const q3=globalThis.__memoRayCalls;
  assert.equal(probe.vertex(mesh,1,point),true,'Cached proof exhausting mid-replay stays conservative');
  assert(state.exhausted);assert.equal(state.work,state.budget);
  assert.equal(globalThis.__memoRayCalls,q3,'Replay exhaustion needs no repeated ray math');
  Object.assign(state,saved);
  result.safety={exactReuse:true,originalCharges:true,changedCoordinates:true,partialNotCached:true,partialReplayConservative:true};
 }
 writeFileSync(out+'/containment-memo.json',JSON.stringify(result,null,2)+'\n');
 console.log('CONTAINMENT_MEMO_PASS',enabled?'ON':'OFF',endpoints,'endpoints',fullbuffers,'exact fullbuffers');
}
