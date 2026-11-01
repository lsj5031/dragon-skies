import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const suite=process.argv[3];assert(['failures','late'].includes(suite));
let source=readFileSync(new URL(`./woodlandlod69-native-${suite}.mjs`,import.meta.url),'utf8');
source=source.replaceAll('5343','5345').replaceAll('woodland69:true','woodland70:true');
if(suite==='failures')source=source.replace("'./atrium36-browser.mjs'",
 JSON.stringify(new URL('./atrium36-browser.mjs',import.meta.url).href));
source=source.replaceAll('import.meta.url',JSON.stringify(import.meta.url));
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
