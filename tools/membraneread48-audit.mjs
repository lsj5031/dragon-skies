/** Retain all original complete-cover, padding and all-triangle floor gates. */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const facility=new URL('compoundcontact47-audit.mjs',import.meta.url);
const bytes=readFileSync(facility);
let source=bytes.toString().replace(
  "const bytes=readFileSync(facility),hash=",
  `const bytes=Buffer.from(readFileSync(facility).toString().replaceAll('5292','5297')
    .replaceAll('combinedflow46.html?q=high&contact=posed&advance=contact',
      'combinedflow46.html?q=high&contact=posed&advance=contact&membrane=pleat')),hash=`)
  .replace(/new URL\(([^()\n]*),\s*import\.meta\.url\)/g,'new URL($1,adapterURL)');
source=`const adapterURL=${JSON.stringify(facility.href)};\n`+source;
writeFileSync(resolve(out,'executed-adapter.mjs'),source);
writeFileSync(resolve(out,'adapter-provenance.json'),JSON.stringify({
  facility:facility.href,sha256:createHash('sha256').update(bytes).digest('hex'),
  note:'Transport5297 and membrane opt-in only. Original cover, 30mm padding, context and all-79088-triangle floor assertions unchanged.',
},null,2));
process.argv=['node','membraneread48-audit',out];
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
