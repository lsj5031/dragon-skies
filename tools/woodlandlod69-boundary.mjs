import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodlanddepth68-boundary.mjs',import.meta.url),'utf8');
source=source.replaceAll('5341','5343')
 .replace("'./atrium36-browser.mjs'",JSON.stringify(new URL('./atrium36-browser.mjs',import.meta.url).href))
 .replace('candidate?{woodland68:true}:{woodland67:true}','candidate?{woodland69:true}:{woodland68:true}')
 .replaceAll('after68','after69').replaceAll('before67','before68');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
