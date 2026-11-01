import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..'),out=resolve(process.argv[2]);
const original=resolve(out,'../canopysource64');
const provenance=JSON.parse(readFileSync(resolve(root,'public/canopysource64/PROVENANCE.json')));
const recorded=JSON.parse(readFileSync(resolve(original,'texture-acquisition.json')));
const hash=(b,kind='sha256')=>createHash(kind).update(b).digest('hex');
assert.equal(recorded.files.length,18);assert.deepEqual(provenance.textureFiles,recorded.files);
for(const f of [...provenance.files,...provenance.textureFiles]){
 const b=readFileSync(resolve(original,f.file));
 assert.equal(b.length,f.bytes);assert.equal(hash(b),f.sha256);assert.equal(hash(b,'md5'),f.md5);
}
const b=readFileSync(resolve(root,'public/canopysource64/fir_b_author_lod1.glb'));
assert.equal(hash(b),provenance.derivative.sha256);
const correspondence=JSON.parse(readFileSync(resolve(original,'roundtrip-correspondence.json')));
assert(correspondence.pass_);assert(correspondence.alphaMaxError<=1/255+1e-6);
mkdirSync(out,{recursive:true});
writeFileSync(resolve(out,'source-verified.json'),JSON.stringify({pass:true,utc:new Date().toISOString(),
 checks:['same raw 18 PNG dependencies, sizes, SHA256, official MD5; same author Blend',
 'unchanged full B LOD1 GLB and source position/UV/alpha roundtrip'],provenance,correspondence},null,2));
console.log('PASS same raw18PNG + Blend + exact fullLOD1 + retained UV/alpha correspondence');
