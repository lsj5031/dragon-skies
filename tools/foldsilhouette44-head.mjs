/** Independent existing actual-head continuity adversary, with pose opt-in. */
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const bytes=readFileSync(new URL('posetransaction41-head.mjs',import.meta.url));
let source=bytes.toString().replace("from 'puppeteer-core'",
  `from ${JSON.stringify(import.meta.resolve('puppeteer-core'))}`).replaceAll('5280','5287');
source=source.replace("const results = [];",
  "const {createFoldSilhouetteTrial}=await import('/src/assettrial/foldsilhouette44.js'); const results = [];");
source=source.replaceAll('const f = d.flight;',
  'createFoldSilhouetteTrial(d).setEnabled(true); const f = d.flight;');
source=source.replace('d.repose(0);c.beginStep(f);',
  'createFoldSilhouetteTrial(d).setEnabled(true);d.repose(0);c.beginStep(f);');
process.env.ORIGIN='http://127.0.0.1:5287';
writeFileSync(resolve(out,'provenance.json'),JSON.stringify({source:'tools/posetransaction41-head.mjs',
  sha256:createHash('sha256').update(bytes).digest('hex'),
  note:'Port and trial installation only; original independent continuity assertions unchanged.'},null,2));
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
