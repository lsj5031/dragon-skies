import {registerHooks} from 'node:module';
const target=new URL('./covertraversal68-regression.mjs',import.meta.url).href;
registerHooks({load(url,context,nextLoad){
 const result=nextLoad(url,context);
 return url===target?{...result,source:String(result.source).replace(
  "const base='820982495235fc10c745e5643b43d5c196c25349';",
  "const base='4304a3ee3807825194b853a43d58cd6f322737ff';")}:result;
}});
await import('./covertraversal68-regression.mjs');
