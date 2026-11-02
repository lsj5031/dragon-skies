import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodlandedge72-capture.mjs',import.meta.url),'utf8');
source=source.replaceAll('woodland72:true','woodland76:true').replaceAll('woodland71:true','woodland75:true')
 .replaceAll('after72','after76').replaceAll('before71','before75')
 .replace("['whole','crown','ground']","['whole','ground']")
 .replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replace("b.count!==40","b.count!==200");
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
