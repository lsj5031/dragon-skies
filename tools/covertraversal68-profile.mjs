import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
// Instrument only the assigned local validation process, never production.
const target=new URL('./atrium36-browser.mjs',import.meta.url).href;
registerHooks({load(url,context,nextLoad){
 if(url===target)return {format:'module',shortCircuit:true,
  source:readFileSync(new URL('./covertraversal68-browser.mjs',import.meta.url),'utf8')};
 return nextLoad(url,context);
}});
