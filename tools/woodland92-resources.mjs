import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodland91-resources.mjs',import.meta.url),'utf8');
source=source.replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replace('[90,91,90]','[91,92,91]');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
