import { readFileSync,writeFileSync,mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
let source=readFileSync(new URL('membraneread48-self.mjs',import.meta.url),'utf8')
 .replaceAll('5297','5299').replaceAll('createMembraneReadTrial','createWingReferenceTrial')
 .replaceAll("'pleat'","'reference'")
 .replace("from './atrium36-browser.mjs'",`from ${JSON.stringify(new URL('atrium36-browser.mjs',import.meta.url).href)}`);
writeFileSync(resolve(out,'executed-self.mjs'),source);
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
