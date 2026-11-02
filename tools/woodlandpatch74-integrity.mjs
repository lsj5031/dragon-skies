import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve,relative} from 'node:path';
const root=resolve(import.meta.dirname,'..'),out=resolve(process.argv[2]),base='882ba4dd3783b58c3f4cb001d4f581985efd9c06';
const read=p=>JSON.parse(readFileSync(p)),checks=[],hash=b=>createHash('sha256').update(b).digest('hex');
const owners=new Set(['src/assettrial/canopysource64.js','src/assettrial/canopysource64-woodland.js','src/assettrial/canopysource64-entry.js','src/assettrial/canopysource64.html']);
let preserved=0;
for(const line of execFileSync('git',['-C',root,'ls-tree','-r',base],{encoding:'utf8'}).trim().split('\n')){
 const [meta,path]=line.split('\t');if(owners.has(path))continue;
 const b=readFileSync(resolve(root,path));
 assert.equal(createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex'),meta.split(' ')[2],path);preserved++;
}
checks.push('every baseline tracked file outside four trial owners byte-identical, including72/73 tools, native licensed assets/provenance, gameplay/physics/hero/camera/lighting');
const owner='src/assettrial/canopysource64-woodland.js',prior=execFileSync('git',['-C',root,'show',base+':'+owner],{encoding:'utf8'}),current=readFileSync(resolve(root,owner),'utf8');
const shader=s=>s.slice(s.indexOf('  const maps={};'),s.indexOf('  const hidden='));
assert.equal(shader(prior),shader(current));checks.push('complete existing terrain shader/texture/PBR path unchanged');
const summaries={};
for(const [name,file] of Object.entries({lifecycle:'lifecycle/candidate.json',occupancy:'occupancy/occupancy.json',travel:'travel/travel.json',nativeFailures:'native-failures/native-failures.json'})){
 const d=read(resolve(out,file));assert.equal(d.pass,true,name+': '+d.error);
 summaries[name]={file,checks:d.checks.length};checks.push(name+' PASS '+d.checks.length+' focused gates');
}
const reusedRoot=resolve(out,'../../parent-20261102-1138/B');
for(const [name,file] of Object.entries({nativeLate:'native-late/late-decode.json',groundFailures:'ground-failures/failures.json',baselineLate:'baseline-late/late-decode.json'})){
 const p=resolve(reusedRoot,file),d=read(p);assert.equal(d.pass,true,name);
 summaries[name]={file:p,checks:d.checks.length,reused:true};checks.push(name+' unaffected existing receipt PASS');
}
const active=read(resolve(out,'active.json')),first=read(resolve(out,'matched/captures.json')),final=read(resolve(out,'corrected-matched/captures.json'));
for(const d of [first,final]){
 assert.equal(d.pass,true);assert.equal(d.captures.length,6);
 for(const c of d.captures){const b=readFileSync(c.file);assert.equal(hash(b),c.sha256);assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);}
 for(const view of ['whole','crown','ground']){
  const pair=d.captures.filter(c=>c.name.startsWith(view+'-'));assert.deepEqual(pair[0].state,pair[1].state);assert.notEqual(pair[0].sha256,pair[1].sha256);
 }
}
const firstPairSeconds=Date.parse(first.captures[1].utc)/1000-active.started_at;
assert(firstPairSeconds<480);checks.push('initial three real1600x900 state-matched PNG pairs before480s; all original and single-correction hashes verified; every72/74 view visibly changes');
const occupancy=read(resolve(out,'occupancy/occupancy.json')).states[1],n=occupancy.state.woodland74.backgroundTrees;
for(const c of final.captures.filter(c=>c.name.endsWith('after74'))){
 assert.equal(c.asset.woodland74.backgroundTrees,n);assert.deepEqual(c.asset.woodland74.indices,occupancy.expected);
 assert.equal(c.asset.triangles,1102496+n*54927);
}
const travel=read(resolve(out,'travel/travel.json'));
for(const c of travel.captures){const b=readFileSync(c.file);assert.equal(hash(b),c.sha256);assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);}
for(const vista of [false,true]){
 const start=travel.captures.find(c=>c.vista===vista&&c.name==='01-start'),whole=final.captures.find(c=>c.name==='whole-'+(vista?'after74':'before72'));
 assert.equal(start.sha256,whole.sha256);
}
checks.push('ordered trusted turn/M/Scarlet travel starts byte-identical to final whole72/74, proving final corrected geometry was traveled, not stale initial74');
const done=read(resolve(out,'browser-done.json'));assert.equal(done.pass,true);
const rows=readFileSync(resolve(out,'browser-processes.jsonl'),'utf8').trim().split('\n').map(JSON.parse),open=new Set();
for(const row of rows){if(row.event==='launch'){assert.equal(open.size,0);open.add(row.pid);}else if(row.event==='exit'){assert(open.delete(row.pid));assert.equal(row.code,0);}}
assert.equal(open.size,0);checks.push('one owned browser at a time, all exited cleanly before production build');
assert(statSync(resolve(root,'dist/index.html')).mtimeMs>=Date.parse(done.utc));
const list=d=>readdirSync(d).flatMap(n=>{const p=resolve(d,n);return statSync(p).isDirectory()?list(p):[p];});
for(const file of list(resolve(root,'dist'))){
 assert(!/canopysource64|woodlandlod69|forestasset63|ground-trial/.test(relative(resolve(root,'dist'),file)));
 if(file.endsWith('.js'))assert(!/__canopy64|woodland74|fir_b_author_lod[12]/.test(readFileSync(file,'utf8')));
}
checks.push('single production build after browser exits; no inspection/native trial assets or runtime in production');
const report={pass:true,base,preserved,checks,summaries,firstPairSeconds,backgroundTrees:n,trialTriangles:1102496+n*54927,
 instanceMatrixBytes:n*256,patch:occupancy.state.woodland74.bounds,sourceActorIDs:occupancy.expected,
 limits:'Parent visual acceptance OPEN. Distant coarse forest outside world parcel and near ground/root/hero seams remain. No CG, GPU or FPS acceptance. Candidate73 remains rejected.'};
writeFileSync(resolve(out,'integrity.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
