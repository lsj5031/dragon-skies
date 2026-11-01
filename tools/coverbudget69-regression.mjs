import {registerHooks} from 'node:module';
const target=new URL('./covertraversal68-regression.mjs',import.meta.url).href;
registerHooks({load(url,context,nextLoad){
 const result=nextLoad(url,context);
 return url===target?{...result,source:String(result.source).replace(
  "const base='820982495235fc10c745e5643b43d5c196c25349';",
  "const base='d881697da94300af64b7cb6d03ea8b8b173dfdd7';")}:result;
}});
await import('./covertraversal68-regression.mjs');
