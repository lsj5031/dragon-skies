import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';

const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const recovery=process.argv[3]==='recovery';
const facility=new URL('contactaccept48-physical.mjs',import.meta.url);
let source=readFileSync(facility,'utf8');
const x=" ['ascending-x-finite-edge',[4,28,0],rectangle('authored-slope-x',[8,21,0],[1,.25,0],[0,0,1],8*Math.hypot(1,.25),12)],\n";
assert(source.includes(x));source=source.replace(x,'');
if(recovery) {
  source=`import {createBlockedPerchRecovery} from ${JSON.stringify(new URL('../src/assettrial/blockedperch50.js',import.meta.url).href)};\n`+source;
  source=source.replace("const f=d.flight;","const f=d.flight,recovery=createBlockedPerchRecovery(d); recovery.setEnabled(true);");
  source=source.replace("const envelope=collision.protectObject(d.group,f);\n    if(i%20",
    "const envelope=collision.protectObject(d.group,f); recovery.observe(envelope,1/120);\n    if(i%20");
  source=source.replace("fold.dispose();exact.dispose();save();",
    "row.recovery=recovery.state; recovery.dispose(); fold.dispose();exact.dispose();save();");
}
source=source.replaceAll("from '../",`from '${new URL('../',import.meta.url).href}`)
  .replaceAll("from './",`from '${new URL('./',import.meta.url).href}`)
  .replace("from 'three'",`from ${JSON.stringify(import.meta.resolve('three'))}`)
  .replaceAll('import.meta.url',JSON.stringify(facility.href));
writeFileSync(resolve(out,'executed-physical.mjs'),source);
writeFileSync(resolve(out,'provenance.json'),JSON.stringify({
  facility:facility.href,facilitySHA256:createHash('sha256').update(readFileSync(facility)).digest('hex'),
  note:'Original z fixture and all steps/adversaries unchanged. Only unrelated x loop removed and imports resolved absolutely. No new natural-game claim.'
},null,2));
await import(new URL('file://'+resolve(out,'executed-physical.mjs')).href);
