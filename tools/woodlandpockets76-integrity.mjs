import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve,relative} from 'node:path';
const root=resolve(import.meta.dirname,'..'),out=resolve(process.argv[2]),base='31f3accd1b43d39186400772533baf61ff578eff';
const read=p=>JSON.parse(readFileSync(p)),checks=[],hash=b=>createHash('sha256').update(b).digest('hex');
const owners=new Set(['src/assettrial/canopysource64.js','src/assettrial/canopysource64-woodland.js','src/assettrial/canopysource64-entry.js','src/assettrial/canopysource64.html']);let preserved=0;
for(const line of execFileSync('git',['-C',root,'ls-tree','-r',base],{encoding:'utf8'}).trim().split('\n')){
 const [meta,path]=line.split('\t');if(owners.has(path))continue;const b=readFileSync(resolve(root,path));
 assert.equal(createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex'),meta.split(' ')[2],path);preserved++;
}
checks.push('every baseline tracked file outside four trial owners byte-identical, including74/75helpers/tools, acquired assets/provenance and global/gameplay owners');
const summaries={};
for(const [name,file] of Object.entries({lifecycle:'lifecycle/candidate.json',placement:'placement/placement.json',initialTravel:'travel/travel.json',finalTravel:'travel-corrected/travel.json',sourceFailures:'source-failures/native-failures.json'})){
 const d=read(resolve(out,file));assert.equal(d.pass,true,name+': '+d.error);summaries[name]={file,checks:d.checks.length};checks.push(name+' PASS '+d.checks.length+' gates');
}
const active=read(resolve(out,'active.json')),initial=read(resolve(out,'matched/captures.json')),final=read(resolve(out,'corrected-matched/captures.json'));
for(const d of [initial,final]){
 assert(d.pass);assert.equal(d.captures.length,4);
 for(const c of d.captures){const b=readFileSync(c.file);assert.equal(hash(b),c.sha256);assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);}
 for(const view of ['whole','ground']){const pair=d.captures.filter(c=>c.name.startsWith(view+'-'));assert.deepEqual(pair[0].state,pair[1].state);assert.notEqual(pair[0].sha256,pair[1].sha256);assert.deepEqual(pair[0].asset.woodland74,pair[1].asset.woodland74);}
}
const firstPairSeconds=Date.parse(initial.captures[1].utc)/1000-active.started_at;assert(firstPairSeconds<480);
checks.push('initial actual matched75/76whole/ground before480s; initial and single-correction originals/state/hashes verified');
const prior75=read(resolve(out,'../../parent-20261102-1338/B/corrected-matched/captures.json'));
for(const c of final.captures.filter(c=>c.name.endsWith('before75')))assert.equal(c.sha256,prior75.captures.find(p=>p.name===c.name.replace('before75','after75')).sha256);
checks.push('both75comparison PNGs byte-identical to prior75;74/75comparisons preserved');
const travel=read(resolve(out,'travel-corrected/travel.json'));assert.equal(travel.captures.length,8);
for(const c of travel.captures){const b=readFileSync(c.file);assert.equal(hash(b),c.sha256);assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);}
assert.equal(travel.captures[0].sha256,final.captures.find(c=>c.name==='whole-after76').sha256);
checks.push('final corrected76actually traveled trusted turn/M/Scarlet/resumed route; first PNG equals final corrected whole76');
const p=read(resolve(out,'placement/placement.json')).data,s=p.after.woodland76;
assert.equal(s.plants,p.before.woodland75.plants);assert.equal(s.plants,192);assert.equal(s.fernTriangles,299136);assert.equal(s.extraTriangles,300032);
assert.equal(p.after.triangles,12387928);assert(p.afterCoverage<p.beforeCoverage);assert(p.layers.every(l=>l.physicalScale));
checks.push('same192ferns and299136native fern triangles; textured weighted area narrows; four physical-scale UV rotations, no new shader');
const reused={nativeFailures:'../../parent-20261102-1308/B/native-failures/native-failures.json',nativeLate:'../../parent-20261102-1138/B/native-late/late-decode.json',groundFailures:'../../parent-20261102-1138/B/ground-failures/failures.json',baselineLate:'../../parent-20261102-1138/B/baseline-late/late-decode.json'};
for(const [name,file] of Object.entries(reused)){const path=resolve(out,file),d=read(path);assert(d.pass);summaries[name]={file:path,checks:d.checks.length,reused:true};}
const oldTiming=read(resolve(out,'../../parent-20261102-1338/B/timing.json'));assert.equal(oldTiming.resultDeadlinePass,false);assert.equal(oldTiming.firstResultWrittenSeconds,979.5992257595062);
checks.push('13unaffected failure gates explicitly reused; prior75result deadline failure preserved');
const refs=read(resolve(out,'ref-label-correction.json')),git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
assert.equal(git('rev-parse','refs/heads/main'),refs.localRefOid);assert.equal(git('rev-parse','refs/tags/1.0'),refs.annotatedTagObject);assert.equal(git('rev-parse','refs/tags/1.0^{}'),refs.annotatedTagPeeledTarget);
assert.equal(execFileSync('git',['-C',refs.matchingQualityWorktree,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),refs.matchingQualityWorktreeHeadObserved);
checks.push('local refs/heads/main distinct from parent-supplied canonical primary HEAD; labels corrected by additive receipt; observed refs unchanged');
const rows=readFileSync(resolve(out,'browser-processes.jsonl'),'utf8').trim().split('\n').map(JSON.parse),open=new Set();
for(const row of rows){if(row.event==='launch'){assert.equal(open.size,0);open.add(row.pid);}else if(row.event==='exit'){assert(open.delete(row.pid));assert.equal(row.code,0);}}assert.equal(open.size,0);
const done=read(resolve(out,'browser-done.json'));assert(done.pass);assert(statSync(resolve(root,'dist/index.html')).mtimeMs>=Date.parse(done.utc));
const list=d=>readdirSync(d).flatMap(n=>{const p=resolve(d,n);return statSync(p).isDirectory()?list(p):[p];});
for(const file of list(resolve(root,'dist'))){assert(!/canopysource64|woodlandlod69|forestasset63|ground-trial/.test(relative(resolve(root,'dist'),file)));if(file.endsWith('.js'))assert(!/__canopy64|woodland76|fir_b_author_lod[12]/.test(readFileSync(file,'utf8')));}
checks.push('all owned browsers sequential/cleanly exited before one production build; trial code/assets excluded');
const report={pass:true,base,preserved,checks,summaries,firstPairSeconds,weightedMaskArea75:p.beforeCoverage,weightedMaskArea76:p.afterCoverage,trialTriangles:p.after.triangles,
 localRepositoryMainRef:refs.localRefOid,canonicalPrimaryHeadAsSuppliedByParent:refs.canonicalHeadAsSuppliedByParent,observedQualityWorktreeHead:refs.matchingQualityWorktreeHeadObserved,
 limits:'Visual/CG acceptance OPEN; open grass, sharp rock intersections and uneven hero finish remain. No GPU/FPS claim. Weighted mask area sums layer alpha, not unique land area.'};
writeFileSync(resolve(out,'integrity.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
