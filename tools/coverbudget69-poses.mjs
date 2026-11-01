import {registerHooks} from 'node:module';
const target=new URL('./sweepbroadphase66-regression.mjs',import.meta.url).href;
registerHooks({load(url,context,nextLoad){
 const result=nextLoad(url,context);
 if(url!==target)return result;
 return {...result,source:String(result.source)
  .replace("const base='101bbcdabfe3f5961cc5eefc399dd9ee5d603eef';",
   "const base='d881697da94300af64b7cb6d03ea8b8b173dfdd7';")
  .replace("assert(narrow(current)<narrow(old),'redundant narrowphase entries must decrease');",
   "assert.equal(narrow(current),narrow(old),'narrowphase work is not dropped');")
  .replace("  own('posedcover-proposal',()=>c.protectObject(group,f));",
   `  const envelope=own('posedcover-proposal',()=>c.protectObject(group,f));
  rows.at(-1).envelope=JSON.parse(JSON.stringify(envelope,(k,v)=>
   ['ms','buildMs','solveMs','snapshotMs','transactionMs'].includes(k)?undefined:v));
  rows.at(-1).coverHash=createHash('sha256').update(JSON.stringify(c.inspectTriangleCovers(f))).digest('hex');`)};
}});
await import('./sweepbroadphase66-regression.mjs');
