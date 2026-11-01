/** Transport-only reuse of the maintained independent compact-fold adapter. */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const kind=process.argv[2],out=resolve(process.argv[3]);
assert(['exact12','shape'].includes(kind));mkdirSync(out,{recursive:true});
const facility=new URL(kind==='shape'?'compactfold45-shape.mjs':'compactfold45-run.mjs',import.meta.url);
const bytes=readFileSync(facility);
let source=bytes.toString().replaceAll('5289','5290')
  .replace("JSON.stringify(import.meta.resolve('puppeteer-core'))",
    `JSON.stringify(${JSON.stringify(import.meta.resolve('puppeteer-core'))})`)
  .replaceAll('import.meta.url','facilityURL')
  .replaceAll("from './atrium36-browser.mjs'",`from ${JSON.stringify(new URL('atrium36-browser.mjs',import.meta.url).href)}`);
source=`const facilityURL=${JSON.stringify(facility.href)};\n`+source;
writeFileSync(resolve(out,'executed-adapter.mjs'),source);
writeFileSync(resolve(out,'adapter-provenance.json'),JSON.stringify({facility:facility.href,
  sha256:createHash('sha256').update(bytes).digest('hex'),note:'Port5290 and absolute module resolution only. Assertions and target constants unchanged.'},null,2));
process.env.ORIGIN='http://127.0.0.1:5290';
process.argv=['node','independent-fold-adapter',...(kind==='shape'?[out]:['exact12',out]),
  ...(process.argv.includes('--candidate')?['--candidate']:[])];
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
