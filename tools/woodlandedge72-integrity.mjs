import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve,relative} from 'node:path';
const root=resolve(import.meta.dirname,'..'),out=resolve(process.argv[2]);
const base='a2a8975710db5cd2ccd760ebf8bc26ca6bb2bb6c',checks=[];
const hash=b=>createHash('sha256').update(b).digest('hex');
const owners=new Set(['src/assettrial/canopysource64.js','src/assettrial/canopysource64-woodland.js','src/assettrial/canopysource64-entry.js','src/assettrial/canopysource64.html']);
let preserved=0;
for(const line of execFileSync('git',['-C',root,'ls-tree','-r',base],{encoding:'utf8'}).trim().split('\n')){
 const [meta,path]=line.split('\t');if(owners.has(path))continue;
 const b=readFileSync(resolve(root,path));
 assert.equal(createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex'),meta.split(' ')[2],path);preserved++;
}
checks.push('all baseline tracked files outside four trial owners byte-identical, including native assets, provenance, gameplay, collision, controls, camera, lighting, hero and prior tools');
const owner='src/assettrial/canopysource64-woodland.js';
const prior=execFileSync('git',['-C',root,'show',base+':'+owner],{encoding:'utf8'}),current=readFileSync(resolve(root,owner),'utf8');
const shader=s=>s.slice(s.indexOf('  const maps={};'),s.indexOf('  const hidden='));
assert.equal(shader(prior),shader(current));checks.push('ground shader, texture loading and PBR wiring unchanged');
const active=JSON.parse(readFileSync(resolve(out,'active.json')));
const firstLifecycle=JSON.parse(readFileSync(resolve(out,'lifecycle/candidate.json')));
assert.equal(firstLifecycle.pass,true);
const firstLifecycleSeconds=Date.parse(firstLifecycle.phases.at(-1).end)/1000-active.started_at;
assert(firstLifecycleSeconds>=0&&firstLifecycleSeconds<480);
checks.push('executable affected lifecycle PASS within first eight minutes of continuation');
const summaries={};
for(const [name,file] of Object.entries({
 lifecycle:'lifecycle-profile/candidate.json',placement:'placement/placement.json',travel:'travel/travel.json',
 nativeFailures:'native-failures/native-failures.json',nativeLate:'native-late/late-decode.json',
 groundFailures:'ground-failures/failures.json',baselineLate:'baseline-late/late-decode.json'
})){
 const d=JSON.parse(readFileSync(resolve(out,file)));assert.equal(d.pass,true,name+': '+d.error);
 summaries[name]={file,checks:d.checks.length};checks.push(name+' passes '+d.checks.length+' behavior checks');
}
const matchedPath='/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261102-1038/B/matched/captures.json';
const matched=JSON.parse(readFileSync(matchedPath));assert.equal(matched.pass,true);
assert.equal(matched.captures.length,6);
for(const c of matched.captures){
 const b=readFileSync(c.file);assert.equal(hash(b),c.sha256);assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);
 assert.equal(c.asset.triangles,3299576);
}
for(const view of ['whole','crown','ground']){
 const pair=matched.captures.filter(c=>c.name.startsWith(view+'-'));
 assert.equal(pair.length,2);assert.deepEqual(pair[0].state,pair[1].state);
}
checks.push('prior completed six matched game-canvas originals reused, no recapture; SHA256,1600x900,state and triangle budgets verified');
const done=resolve(out,'browser-done.json');assert.equal(JSON.parse(readFileSync(done)).pass,true);
assert(statSync(resolve(root,'dist/index.html')).mtimeMs>=statSync(done).mtimeMs);
const list=d=>readdirSync(d).flatMap(n=>{const p=resolve(d,n);return statSync(p).isDirectory()?list(p):[p];});
for(const file of list(resolve(root,'dist'))){
 assert(!/canopysource64|woodlandlod69|forestasset63|ground-trial/.test(relative(resolve(root,'dist'),file)));
 if(file.endsWith('.js'))assert(!/__canopy64|woodland72|fir_b_author_lod[12]/.test(readFileSync(file,'utf8')));
}
checks.push('all owned browser exits proven before single production build; production excludes trial code and bundles');
const report={pass:true,base,preserved,checks,summaries,firstLifecycleSeconds,
 focusedChecks:Object.values(summaries).reduce((s,d)=>s+d.checks,0),matchedEvidence:matchedPath,
 sourceOwners:Object.fromEntries([...owners].map(p=>[p,hash(readFileSync(resolve(root,p)))])),
 limits:'Visual rejection OPEN: pale wedges, root-ground transition, dragon-material coherence. strictoutside7max1, membrane, dense244 OPEN. No CG/native GPU/FPS acceptance or candidate73.'};
writeFileSync(resolve(out,'integrity.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
