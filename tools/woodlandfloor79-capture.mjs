import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
let source=readFileSync(new URL('./woodlandedge72-capture.mjs',import.meta.url),'utf8');
source=source.replaceAll('5349','5351').replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(pathToFileURL(resolve(process.argv[2],'../transport-browser.mjs')).href))
 .replace("['whole','crown','ground']","['whole','ground']")
 .replace('candidate?{woodland72:true}:{woodland71:true}','candidate?{woodland79:true}:{woodland78:true}')
 .replace('batches.length!==4||batches.some(b=>b.count!==40)','batches.length!==72||batches.reduce((s,b)=>s+b.count,0)!==800')
 .replaceAll('after72','after79').replaceAll('before71','before78');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
