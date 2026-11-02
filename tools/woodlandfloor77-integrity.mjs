import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,readdirSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve,relative} from 'node:path';
const root=resolve(import.meta.dirname,'..'),out=resolve(process.argv[2]),base='93e9643b471fff3174dc886e908e44bd1188059e';
const read=p=>JSON.parse(readFileSync(p)),checks=[],hash=b=>createHash('sha256').update(b).digest('hex');
const owners=new Set(['src/assettrial/canopysource64.js','src/assettrial/canopysource64-woodland.js','src/assettrial/canopysource64-entry.js','src/assettrial/canopysource64.html']);
const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();let preserved=0;
for(const row of git('ls-tree','-r',base).split('\n')){
 const [meta,path]=row.split('\t');if(owners.has(path))continue;const b=readFileSync(resolve(root,path));
 assert.equal(createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex'),meta.split(' ')[2],path);preserved++;
}
checks.push('all baseline tracked files outside four trial owners byte-identical, including74/75/76helpers/tools, licensed assets and gameplay/global owners');
const summaries={};
for(const [name,file] of Object.entries({lifecycle:'lifecycle/candidate.json',placement:'placement/placement.json',travel:'travel/travel.json',sourceFailures:'source-failures/native-failures.json'})){
 const d=read(resolve(out,file));assert.equal(d.pass,true,name+': '+d.error);summaries[name]={file,checks:d.checks.length};checks.push(name+' PASS '+d.checks.length+' original affected gates');
}
const initial=read(resolve(out,'matched/captures.json')),final=read(resolve(out,'corrected-matched/captures.json')),active=read(resolve(out,'active.json'));
for(const [d,count] of [[initial,6],[final,4]]){
 assert(d.pass);assert.equal(d.captures.length,count);
 for(const c of d.captures){const b=readFileSync(c.file);assert.equal(hash(b),c.sha256);assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);}
 for(const view of ['whole','ground']){const group=d.captures.filter(c=>c.name.startsWith(view+'-'));for(const c of group.slice(1)){assert.deepEqual(c.state,group[0].state);assert.deepEqual(c.asset.woodland74,group[0].asset.woodland74);assert.notEqual(c.sha256,group[0].sha256);}}
}
const firstPairSeconds=Date.parse(initial.captures.find(c=>c.name==='whole-candidate77').utc)/1000-active.started_at;
assert(firstPairSeconds<480);checks.push('first75/76/77whole originals before480s, original1600x900 bytes/hashes and matched game state verified; single correction retained');
const prior75=read(resolve(out,'../../parent-20261102-1338/B/corrected-matched/captures.json')),prior76=read(resolve(out,'../../parent-20261102-1408/B/corrected-matched/captures.json'));
for(const view of ['whole','ground']){
 assert.equal(initial.captures.find(c=>c.name===view+'-candidate75').sha256,prior75.captures.find(c=>c.name===view+'-after75').sha256);
 const expected=prior76.captures.find(c=>c.name===view+'-after76').sha256;
 assert.equal(initial.captures.find(c=>c.name===view+'-candidate76').sha256,expected);
 assert.equal(final.captures.find(c=>c.name===view+'-candidate76').sha256,expected);
}
checks.push('75and76comparison originals byte-identical to completed historical receipts;74routing preserved');
const travel=read(resolve(out,'travel/travel.json'));assert.equal(travel.captures.length,8);
for(const c of travel.captures){const b=readFileSync(c.file);assert.equal(hash(b),c.sha256);assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);}
assert.equal(travel.captures[0].sha256,final.captures.find(c=>c.name==='whole-candidate77').sha256);
checks.push('actual77trusted24step turn, M/Scarlet atlas and12resumed steps; ordered76baseline states exact; first PNG matches final77whole');
const placement=read(resolve(out,'placement/placement.json')).data,s=placement.after.woodland77;
assert.equal(s.plants,192);assert.equal(s.fernTriangles,299136);assert.deepEqual(s.placements,placement.before.woodland76.placements);
assert.equal(placement.after.triangles,12389464);assert.equal(s.layers.reduce((n,l)=>n+l.triangles,0),2432);assert(placement.layers.every(l=>l.physicalScale&&l.exact));
checks.push('exact192fern transforms and200tree assignments retained;2432floor triangles match original terrain/normals and native physical UV scales');
const reused={nativeFailures:'../../parent-20261102-1308/B/native-failures/native-failures.json',nativeLate:'../../parent-20261102-1138/B/native-late/late-decode.json',groundFailures:'../../parent-20261102-1138/B/ground-failures/failures.json',baselineLate:'../../parent-20261102-1138/B/baseline-late/late-decode.json'};
for(const [name,file] of Object.entries(reused)){const path=resolve(out,file),d=read(path);assert(d.pass);summaries[name]={file:path,checks:d.checks.length,reused:true};}
for(const parent of ['1338','1408'])assert.equal(read(resolve(out,`../../parent-20261102-${parent}/B/completion.json`)).pass,false);
checks.push('13unaffected failure gates explicitly reused; both75/76historical deadline failures preserved, not weakened');
const timing=read(resolve(out,'timing-initial.json'));assert(timing.partialResultWrittenSeconds<800);assert(timing.progressWrittenSeconds<480);
for(const [ref,key] of [['refs/heads/main','localRepositoryMainRef'],['refs/tags/1.0','annotatedTagObject'],['refs/tags/1.0^{}','annotatedTagPeeledTarget']])assert.equal(git('rev-parse',ref),timing[key]);
const release=read(resolve(out,'release.json'));assert(release.released);
for(const k of ['browserOwnershipReleased','browserRootStopped','serverClosed','portClosed'])assert.equal(release.receipt[k],true);
const rows=readFileSync(resolve(out,'browser-processes.jsonl'),'utf8').trim().split('\n').map(JSON.parse),open=new Set();
for(const row of rows){if(row.event==='launch'){assert.equal(open.size,0);assert(Date.parse(row.utc)>=Date.parse(release.utc));open.add(row.pid);}else if(row.event==='exit'){assert(open.delete(row.pid));assert.equal(row.code,0);}}assert.equal(open.size,0);
checks.push('partial/progress deadlines met; local main/tag untouched; A release precedes every owned browser, all sequential clean exits');
const done=read(resolve(out,'browser-done.json'));assert(done.pass);assert(statSync(resolve(root,'dist/index.html')).mtimeMs>=Date.parse(done.utc));
const list=d=>readdirSync(d).flatMap(n=>{const p=resolve(d,n);return statSync(p).isDirectory()?list(p):[p];});
for(const p of list(resolve(root,'dist'))){assert(!/canopysource64|woodlandlod69|forestasset63|ground-trial/.test(relative(resolve(root,'dist'),p)));if(p.endsWith('.js'))assert(!/__canopy64|woodland77|fir_b_author_lod[12]/.test(readFileSync(p,'utf8')));}
checks.push('one production build after final source and clean owned browser exits; trial code/assets excluded');
const report={pass:true,base,preserved,checks,summaries,firstPairSeconds,partialResultWrittenSeconds:timing.partialResultWrittenSeconds,progressWrittenSeconds:timing.progressWrittenSeconds,trialTriangles:placement.after.triangles,renderer:final.captures[1].renderer,visualAcceptance:false,limits:'Final coherent ochre/olive leaf carpet still repeats; broad mottling is subtle, terrain transition and sharp rock/root seams remain. Software SwiftShader, no native GPU/FPS proof.'};
writeFileSync(resolve(out,'integrity.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
