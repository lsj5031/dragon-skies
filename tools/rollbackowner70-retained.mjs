import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const [before,after,out]=process.argv.slice(2).map(p=>resolve(p));
const game=JSON.parse(readFileSync(resolve(after,'game.json')));
const timing=new Set(['ms','buildMs','solveMs','snapshotMs','transactionMs']);
const rows=game.captures.map(({name})=>{
 const a=JSON.parse(readFileSync(resolve(before,name+'-pose.json')));
 const b=JSON.parse(readFileSync(resolve(after,name+'-pose.json')));
 const counts={},examples=[];
 function compare(a,b,path=''){
  if(timing.has(path.split('.').at(-1)))return;
  if(a&&b&&typeof a==='object'&&typeof b==='object'){
   for(const k of new Set([...Object.keys(a),...Object.keys(b)]))compare(a[k],b[k],path?path+'.'+k:k);
  }else if(a!==b){
   const owner=path.split('.')[0];counts[owner]=(counts[owner]??0)+1;
   if(examples.length<12)examples.push({path,before:a,after:b});
  }
 }
 compare(a,b);
 return {name,fullNonTimingParity:Object.keys(counts).length===0,counts,examples};
});
const fullNonTimingParity=rows.every(r=>r.fullNonTimingParity);
const result={status:fullNonTimingParity?'PASS':'FAIL',before,after,fullNonTimingParity,rows,
 scope:'All retained pose JSON fields except timing, no ignored world/asset differences. FAIL is retained when asset retention differs. Not missing route observations.'};
writeFileSync(out,JSON.stringify(result,null,2));console.log(JSON.stringify(result));
if(!fullNonTimingParity)process.exitCode=1;
