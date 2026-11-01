/** Reuse the pinned existing facilities; only transport, selection and batching. */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const kind=process.argv[2],out=resolve(process.argv[3]);
assert(['trial','exact12','lifecycle','audit'].includes(kind));mkdirSync(out,{recursive:true});
const facility=new URL(kind==='audit'?'membraneread48-audit.mjs':'membraneread48-run.mjs',import.meta.url);
let source=readFileSync(facility,'utf8').replaceAll('5297','5299')
 .replaceAll("JSON.stringify(import.meta.resolve('puppeteer-core'))",JSON.stringify(JSON.stringify(import.meta.resolve('puppeteer-core'))))
 .replaceAll('membrane=pleat','wing=reference')
 .replaceAll('createMembraneReadTrial','createWingReferenceTrial')
 .replace(/new URL\(([^()\n]*),\s*import\.meta\.url\)/g,'new URL($1,adapterURL)');
if(kind==='trial'){
 const mode=process.env.MODE,group=process.env.GROUP;
 assert(['baseline','candidate'].includes(mode));assert(['early','late'].includes(group));
 source=source.replace('source = `const facilityURL=',`
  source=source
   .replace("for (const mode of ['baseline','candidate'])",${JSON.stringify("for (const mode of ["+JSON.stringify(mode)+"])")})
   .replace("for(const view of ['side','back'])",${JSON.stringify("if("+JSON.stringify(group==='early')+" ? ['unfold-070','unfold-120'].includes(phase) : !['unfold-070','unfold-120'].includes(phase))continue; for(const view of ['side','back'])")})
   .replace("for(const a of report.captures.filter(c=>c.name.startsWith('baseline')))", "for(const a of [])")
   .replace("assert.deepEqual(report.baselineTrustedE,[true,true]);assert.deepEqual(report.candidateTrustedE,[true,true]);",
     ${JSON.stringify("assert.deepEqual(report."+mode+"TrustedE,[true,true]);")});
  source = \`const facilityURL=`);
}
source=`const adapterURL=${JSON.stringify(facility.href)};\n`+source;
writeFileSync(resolve(out,'executed-adapter.mjs'),source);
process.argv=['node','wingreference49',...(kind==='audit'?[out]:[kind,out]),...(process.argv.includes('--candidate')?['--candidate']:[])];
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
