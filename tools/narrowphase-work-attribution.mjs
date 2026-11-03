// CPU-only: node tools/narrowphase-work-attribution.mjs OUTPUT_DIR [ORIGINAL_DIR]
// Diagnostic only. Count the actual bounded work without changing contact or spending.
import fs from 'node:fs';
import {syncBuiltinESMExports,registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const root=new URL('../',import.meta.url).pathname,target=root+'src/world/collision.js';
const read=fs.readFileSync,out=resolve(process.argv[2]),original=read(target);fs.readFileSync=function(file,...args){
 const value=read.call(this,file,...args);if(String(file)!==target)return value;let s=String(value);
 const rep=(a,b)=>{if(s.split(a).length!==2)throw Error('Attribution marker not unique: '+a);s=s.replace(a,b);};
 rep('const insideAbove = (p, spend = null) => {',`const insideAbove = (p, spend = null) => {
 const stat=spend?.stat;if(stat){stat.containsCalls++;spend.point=p.toArray();const k=spend.point.join(',');if(stat.vertexKeys.has(k))stat.repeatedVertices++;stat.vertexKeys.add(k);spend.kind='containment';}`);
 rep('if (t[12] < 0) continue; // an open surface has no contained volume',`if (t[12] < 0) {if(stat)stat.openSkips++;continue;} // an open surface has no contained volume`);
 rep('if (Math.abs(t[10]) < 1e-10) continue; // ray parallel to vertical face',`if (Math.abs(t[10]) < 1e-10) {if(stat)stat.verticalSkips++;continue;} // ray parallel to vertical face`);
 rep('const spendNarrowphase = () => {',`const workTrace={passes:[],current:null};const spendNarrowphase = () => {`);
 rep('narrowphase.work++; return true;',`if(workTrace.current)workTrace.current[spendNarrowphase.kind]++;narrowphase.work++; return true;`);
 rep('if (narrowphase.work >= narrowphase.budget) { narrowphase.exhausted = true; return false; }',`if (narrowphase.work >= narrowphase.budget) {workTrace.firstExhaustion??={pass:workTrace.passes.length-1,kind:spendNarrowphase.kind,context:{...workTrace.context},point:spendNarrowphase.kind==='containment'?spendNarrowphase.point:undefined};narrowphase.exhausted = true; return false; }`);
 rep('const actualContact = s => {',`const actualContact = s => {workTrace.context={mesh:s.meshName,start:s.source.start,end:s.source.end};workTrace.current.calls++;`);
 rep('if (!spendNarrowphase()) return true;\n        const start = faces',`spendNarrowphase.kind='faces';if (!spendNarrowphase()) return true;\n        const start = faces`);
 rep('const start = faces ? faces[face] : source.start + face * 3;',`const start = faces ? faces[face] : source.start + face * 3;
 workTrace.context.face=start;const stat=workTrace.current,faceKey=mesh.uuid+':'+start;if(stat.faceKeys.has(faceKey))stat.repeatedFaces++;stat.faceKeys.add(faceKey);`);
 const oldCall='if ([actorTriangle.a, actorTriangle.b, actorTriangle.c].some(v => insideAbove(v, spendNarrowphase))) return true;';
 const memoCall='if ([actorTriangle.a, actorTriangle.b, actorTriangle.c].some((v, i) =>\n          containedVertex(mesh, idx ? idx.getX(start + i) : start + i, v))) return true;';
 const hasMemo=s.includes(memoCall);
 rep(hasMemo?memoCall:oldCall,`if ([actorTriangle.a, actorTriangle.b, actorTriangle.c].some((v,i) => {stat.vertexQueries++;const k=mesh.uuid+':'+(idx?idx.getX(start+i):start+i);if(stat.indexKeys.has(k))stat.repeatedIndexedVertices++;stat.indexKeys.add(k);spendNarrowphase.kind='memoized';return ${hasMemo?'containedVertex(mesh,idx?idx.getX(start+i):start+i,v)':'insideAbove(v,spendNarrowphase)'};})) return true;`);
 rep('const stamp = ++query;\n        for (const [grid, size] of localGrids)',`const stamp = ++query;spendNarrowphase.kind='cells';\n        for (const [grid, size] of localGrids)`);
 rep('for (const t of grid.get(key(x,z)) ?? []) {\n                if (!spendNarrowphase()) return true;',`for (const t of grid.get(key(x,z)) ?? []) {
                spendNarrowphase.kind='candidates';if (!spendNarrowphase()) return true;spendNarrowphase.kind='cells';`);
 rep('if (t[15] === stamp) continue;\n                t[15] = stamp;',`if (t[15] === stamp) {workTrace.current.repeatedCandidates++;continue;}\n                t[15] = stamp;`);
 rep('const solidCorrection = () => {',`const solidCorrection = () => {
 const stat={offset:offset.toArray(),calls:0,faces:0,containment:0,memoized:0,vertexQueries:0,cells:0,candidates:0,containsCalls:0,repeatedVertices:0,repeatedFaces:0,repeatedCandidates:0,openSkips:0,verticalSkips:0,repeatedIndexedVertices:0,vertexKeys:new Set(),faceKeys:new Set(),indexKeys:new Set()};workTrace.current=stat;workTrace.passes.push(stat);spendNarrowphase.stat=stat;`);
 rep('return { ms: performance.now() - started, buildMs: built - started, solveMs:',`globalThis.__collisionWorkTrace={passes:workTrace.passes.map(({vertexKeys,faceKeys,indexKeys,...p})=>p),firstExhaustion:workTrace.firstExhaustion};\n    return { ms: performance.now() - started, buildMs: built - started, solveMs:`);
 return typeof value==='string'?s:Buffer.from(s);
};syncBuiltinESMExports();
registerHooks({load(url,ctx,next){const x=next(url,ctx);if(!url.endsWith('/tools/consecutive-collision-recovery.mjs'))return x;
 const from='ticks.push({i,start,proposal,position:',to='ticks.push({trace:globalThis.__collisionWorkTrace,i,start,proposal,position:';
 assert.equal(String(x.source).split(from).length,2,'Unique real endpoint trace marker');
 const source=String(x.source).replace(from,to);
 const call='const proposal=f.position.toArray(),response=collision.protectObject(actor.group,f);';
 assert.equal(source.split(call).length,2,'Unique protectObject marker');
 return {...x,source:source.replace(call,'globalThis.__collisionWorkTrace=undefined;'+call)};
}});
if(process.argv[1]===new URL(import.meta.url).pathname){
// The existing fixture bundles its world in a CPU bootstrap process.
process.env.NODE_OPTIONS=[process.env.NODE_OPTIONS,'--import='+import.meta.url].filter(Boolean).join(' ');
await import('./consecutive-collision-recovery.mjs');
const report=JSON.parse(read(out+'/consecutive-recovery.json'));
const baseline=process.argv[3]?JSON.parse(read(resolve(process.argv[3])+'/consecutive-recovery.json')):null;
const first={};let endpoints=0;
for(const [name,c]of Object.entries(report.cases)){
 for(const t of c.ticks){
  endpoints++;let sum=0;
  const trace=t.trace??{passes:[]};
  for(const p of trace.passes){
   sum+=p.faces+p.containment+p.cells+p.candidates+p.memoized;
   assert(p.repeatedIndexedVertices<=p.vertexQueries);
   assert(p.repeatedVertices<=p.containsCalls);
   assert(p.repeatedCandidates<=p.candidates);
  }
  assert.equal(sum,t.response.narrowphase?.work??0,'Every spent work unit attributed '+name+'/'+t.i);
  assert.equal(!!trace.firstExhaustion,!!t.response.narrowphase?.exhausted,'Conservative exhaustion retained '+name+'/'+t.i);
  if(trace.firstExhaustion)assert(t.response.recovering,'Unresolved contact must remain recovering');
  if(baseline){
   const old=baseline.cases[name].ticks[t.i],{trace,...actual}=t,{trace:ignored,...expected}=old;
   assert.deepEqual(actual,expected,'All original geometry, oracle, pose and response unchanged '+name+'/'+t.i);
   if([0,3,15].includes(t.i))assert.equal(Buffer.compare(read(out+'/'+name+'-'+t.i+'.f64'),read(resolve(process.argv[3])+'/'+name+'-'+t.i+'.f64')),0,'Original full buffer '+name+'/'+t.i);
  }
 }
 first[name]={position:c.ticks[0].position,response:c.ticks[0].response,trace:c.ticks[0].trace};
}
const result={status:'PRECISE_WORK_ATTRIBUTION_NOT_A_RUNTIME_IMPROVEMENT',endpoints,firstTicks:first,
 sourceSha256:createHash('sha256').update(original).digest('hex'),baselineCompared:!!baseline,
 continuousFullrig:false,CPUstrict:'FAILED',fullrig:'OPEN',nativeGPU:'unknown',CGaccepted:false};
fs.writeFileSync(out+'/work-attribution.json',JSON.stringify(result,null,2)+'\n');
console.log('NARROWPHASE_WORK_ATTRIBUTION_PASS',endpoints,'endpoints; no runtime improvement claimed');
}
