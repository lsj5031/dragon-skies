// Focused serial owner samples, not a route, throughput or hardware benchmark.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const [fixture,out]=process.argv.slice(2).map(p=>resolve(p));
const root=new URL('../',import.meta.url).pathname;
const base='8028a8f020a7a3f92f37011d78e6289c07131271';
const rows=[];
for(let i=0;i<3;i++)for(const owner of i%2?['current','baseline']:['baseline','current']){
 const path=out+'.'+i+'-'+owner+'.json';
 execFileSync(process.execPath,[resolve(root,'tools/settleowner72-repro.mjs'),fixture,path],{
  cwd:root,env:{...process.env,SETTLE72_BASE:owner==='baseline'?base:'',
   SETTLE72_CPU:'',SETTLE72_ORDERS:'',SETTLE72_MUTANT:''},
  timeout:120000,maxBuffer:1024*1024});
 const r=JSON.parse(readFileSync(path));
 rows.push({sample:i,owner,times:r.times});
}
const median=xs=>xs.toSorted((a,b)=>a-b)[Math.floor(xs.length/2)];
const medians=Object.fromEntries(['baseline','current'].map(owner=>[owner,
 Object.fromEntries(Object.keys(rows[0].times).map(name=>[name,median(rows.filter(r=>r.owner===owner)
  .map(r=>r.times[name].ms))]))]));
const result={base,fixture,samplesPerSource:3,rows,medians,
 scope:'Serial instrumented owner wall times for8 bounded failed proposals. Not original480-step second-settle, FPS/GPU, total180000ms closure or statistical performance acceptance.'};
writeFileSync(out,JSON.stringify(result,null,2));console.log({medians});
