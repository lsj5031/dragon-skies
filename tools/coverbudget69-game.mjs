import {registerHooks} from 'node:module';
const target=new URL('./covertraversal68-game.mjs',import.meta.url).href;
registerHooks({load(url,context,nextLoad){
 const result=nextLoad(url,context);
 return url===target?{...result,source:String(result.source).replace(
  "'http://127.0.0.1:5340']","'http://127.0.0.1:5340','http://127.0.0.1:5342']")}:result;
}});
await import('./covertraversal68-game.mjs');
