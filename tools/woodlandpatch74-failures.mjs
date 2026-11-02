import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodlandlod69-native-failures.mjs',import.meta.url),'utf8');
source=source.replaceAll('5343','5349').replaceAll('woodland69:true','woodland74:true')
 .replace("'./atrium36-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href));
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
