import {registerHooks} from 'node:module';
// Reuse the existing actual-pose differential unchanged except for the trusted
// local comparator and the measured metric (all function entries, not just
// narrowphase, which the preceding broadphase already discharged).
const target=new URL('./sweepbroadphase66-regression.mjs',import.meta.url).href;
registerHooks({load(url,context,nextLoad){
 const result=nextLoad(url,context);
 if(url!==target)return result;
 return {...result,source:String(result.source)
  .replace("const base='101bbcdabfe3f5961cc5eefc399dd9ee5d603eef';",
   "const base='820982495235fc10c745e5643b43d5c196c25349';")
  .replace("assert(narrow(current)<narrow(old),'redundant narrowphase entries must decrease');",
   "assert(entries(current)<entries(old),'redundant exhaustive traversal entries must decrease');")};
}});
await import('./sweepbroadphase66-regression.mjs');
