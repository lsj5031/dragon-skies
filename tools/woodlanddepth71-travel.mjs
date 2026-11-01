import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodlandcoherence70-travel.mjs',import.meta.url),'utf8');
source=source.replaceAll('5345','5349')
 .replaceAll("'#vista'","'#compact'").replaceAll("'#lod'","'#vista'")
 .replaceAll('after70','after71').replaceAll('before69','before70')
 .replace("(vista?'70':'69')","(vista?'71':'70')")
 .replace("'./atrium36-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href));
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
