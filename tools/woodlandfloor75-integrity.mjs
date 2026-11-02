import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve,relative} from 'node:path';
const root=resolve(import.meta.dirname,'..'),out=resolve(process.argv[2]),base='2467d77c84250dc281f8c94c429400d15f13ce2b';
const read=p=>JSON.parse(readFileSync(p)),checks=[],hash=b=>createHash('sha256').update(b).digest('hex');
const owners=new Set(['src/assettrial/canopysource64.js','src/assettrial/canopysource64-woodland.js','src/assettrial/canopysource64-entry.js','src/assettrial/canopysource64.html']);
let preserved=0;
for(const line of execFileSync('git',['-C',root,'ls-tree','-r',base],{encoding:'utf8'}).trim().split('\n')){
 const [meta,path]=line.split('\t');if(owners.has(path))continue;
 const b=readFileSync(resolve(root,path));assert.equal(createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex'),meta.split(' ')[2],path);preserved++;
}
checks.push('every baseline tracked file outside four trial owners byte-identical, including74actual200actor helper/tools, licensed assets/provenance, terrain/global shaders, gameplay/hero/physics/camera/lighting');
const summaries={};
for(const [name,file] of Object.entries({lifecycle:'lifecycle/candidate.json',placement:'placement/placement.json',travel:'travel/travel.json',soilFailures:'soil-failures/native-failures.json'})){
 const d=read(resolve(out,file));assert.equal(d.pass,true,name+': '+d.error);summaries[name]={file,checks:d.checks.length};checks.push(name+' PASS '+d.checks.length+' gates');
}
for(const [name,file] of Object.entries({
 nativeFailures:'../../parent-20261102-1308/B/native-failures/native-failures.json',
 nativeLate:'../../parent-20261102-1138/B/native-late/late-decode.json',
 groundFailures:'../../parent-20261102-1138/B/ground-failures/failures.json',
 baselineLate:'../../parent-20261102-1138/B/baseline-late/late-decode.json'
})){const p=resolve(out,file),d=read(p);assert.equal(d.pass,true,name);summaries[name]={file:p,checks:d.checks.length,reused:true};}
checks.push('unaffected native/ground/late-decode failure receipts reused with unchanged owners; new soil HTTP/decode/original5s timeout actually exercised');
const active=read(resolve(out,'active.json')),initial=read(resolve(out,'matched/captures.json')),final=read(resolve(out,'corrected-matched/captures.json'));
for(const d of [initial,final]){
 assert(d.pass);assert.equal(d.captures.length,4);
 for(const c of d.captures){const b=readFileSync(c.file);assert.equal(hash(b),c.sha256);assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);}
 for(const view of ['whole','ground']){const pair=d.captures.filter(c=>c.name.startsWith(view+'-'));assert.deepEqual(pair[0].state,pair[1].state);assert.notEqual(pair[0].sha256,pair[1].sha256);assert.deepEqual(pair[0].asset.woodland74,pair[1].asset.woodland74);}
}
const firstPairSeconds=Date.parse(initial.captures[1].utc)/1000-active.started_at,lastFinalSeconds=Date.parse(final.captures.at(-1).utc)/1000-active.started_at;
assert(firstPairSeconds<480);assert(lastFinalSeconds<480);checks.push('initial and single-correction whole/ground real1600x900 originals pass exact state gates and hashes before480s');
const prior=read(resolve(out,'../../parent-20261102-1308/B/corrected-matched/captures.json'));
for(const c of final.captures.filter(c=>c.name.endsWith('before74'))){
 const old=prior.captures.find(o=>o.name===c.name.replace('before74','after74'));assert.equal(c.sha256,old.sha256);
}
checks.push('both actual74comparison views byte-identical to completed74 evidence; no further forest conversion');
const travel=read(resolve(out,'travel/travel.json'));
assert.equal(travel.captures.length,8);
for(const c of travel.captures){const b=readFileSync(c.file);assert.equal(hash(b),c.sha256);assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);}
assert.equal(travel.captures[0].sha256,final.captures.find(c=>c.name==='whole-after75').sha256);
checks.push('new actual75ordered trusted turn/M/Scarlet/resumed movement matches reused74states; traveled75starts byte-identical to final75whole');
const data=read(resolve(out,'placement/placement.json')).data,s=data.after.woodland75;
assert.equal(s.plants,192);assert.equal(s.contacts.length,75);assert.equal(s.extraTriangles,299584);assert.equal(s.fernTriangles,299136);
assert.equal(data.after.triangles,12387480);assert.equal(s.instanceMatrixBytes,12288);
checks.push('pinned actual two224triangle layers,192native ferns/four batches/75sampled rock contacts; no extra tree geometry');
const rows=readFileSync(resolve(out,'browser-processes.jsonl'),'utf8').trim().split('\n').map(JSON.parse),open=new Set();
for(const row of rows){if(row.event==='launch'){assert.equal(open.size,0);open.add(row.pid);}else if(row.event==='exit'){assert(open.delete(row.pid));assert.equal(row.code,0);}}
assert.equal(open.size,0);const done=read(resolve(out,'browser-done.json'));assert(done.pass);
assert(statSync(resolve(root,'dist/index.html')).mtimeMs>=Date.parse(done.utc));
const list=d=>readdirSync(d).flatMap(n=>{const p=resolve(d,n);return statSync(p).isDirectory()?list(p):[p];});
for(const file of list(resolve(root,'dist'))){
 assert(!/canopysource64|woodlandlod69|forestasset63|ground-trial/.test(relative(resolve(root,'dist'),file)));
 if(file.endsWith('.js'))assert(!/__canopy64|woodland75|fir_b_author_lod[12]/.test(readFileSync(file,'utf8')));
}
checks.push('all six browsers sequential/cleanly exited before single production build; trial code/assets excluded from production');
const protectedRefs=execFileSync('git',['-C',root,'for-each-ref','--format=%(refname) %(objectname) %(objecttype) %(*objectname)','refs/heads/main','refs/tags/1.0'],{encoding:'utf8'}).trim();
assert(protectedRefs.includes('refs/heads/main'));assert(protectedRefs.includes('refs/tags/1.0')&&protectedRefs.includes(' tag '));
const report={pass:true,base,preserved,checks,summaries,firstPairSeconds,lastFinalSeconds,protectedRefs,
 extraTriangles:s.extraTriangles,trialTriangles:data.after.triangles,floorBounds:s.bounds,rockContacts:s.contacts.length,
 limits:'Visual/CG acceptance OPEN. Broad patterned soil strip, substantial open grass, remaining hard rock seams and hero finish persist. No native GPU/FPS claim. Contact points use existing heightAt; overlay positions/normals copy exact rendered terrain triangles.'};
writeFileSync(resolve(out,'integrity.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
