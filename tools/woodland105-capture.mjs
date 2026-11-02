import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodland104-capture.mjs',import.meta.url),'utf8').replace("new URL('./woodland102-capture.mjs',import.meta.url)",JSON.stringify(new URL('./woodland102-capture.mjs',import.meta.url).pathname));
for(const file of ['woodland88-capture.mjs','woodlandedge72-capture.mjs','woodlanddepth71-browser.mjs']){
 const suffix=file==='woodlanddepth71-browser.mjs'?'.href':'.pathname',key=`new URL('./${file}',import.meta.url)${suffix}`,value=file==='woodlanddepth71-browser.mjs'?new URL('./'+file,import.meta.url).href:new URL('./'+file,import.meta.url).pathname;
 const i=source.lastIndexOf(key);if(i<0)throw Error('Missing105 capture URL');source=source.slice(0,i)+JSON.stringify(value)+source.slice(i+key.length);
}
source=source.replaceAll('woodland104:true','woodland105:true').replaceAll('after104','after105');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
