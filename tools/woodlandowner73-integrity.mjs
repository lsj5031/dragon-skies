import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve,relative} from 'node:path';
const root=resolve(import.meta.dirname,'..'),out=resolve(process.argv[2]),base='ac80cafcf70955901115d20bb1a3f86554010bef';
const checks=[],hash=b=>createHash('sha256').update(b).digest('hex'),owners=new Set([
 'src/assettrial/canopysource64.js','src/assettrial/canopysource64-woodland.js',
 'src/assettrial/canopysource64-entry.js','src/assettrial/canopysource64.html']);
let preserved=0;
for(const line of execFileSync('git',['-C',root,'ls-tree','-r',base],{encoding:'utf8'}).trim().split('\n')){
 const [meta,path]=line.split('\t');if(owners.has(path))continue;const b=readFileSync(resolve(root,path));
 assert.equal(createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex'),meta.split(' ')[2],path);preserved++;
}
checks.push('all prior tracked files outside four source owners byte-identical: assets/provenance, gameplay, physics, hero, camera/light and all72 tools');
const path='src/assettrial/canopysource64-woodland.js',old=execFileSync('git',['-C',root,'show',base+':'+path],{encoding:'utf8'}),now=readFileSync(resolve(root,path),'utf8');
const shader=s=>s.slice(s.indexOf('  const maps={};'),s.indexOf('  const hidden='));
assert.equal(shader(old),shader(now));checks.push('ground shader/PBR/loading unchanged; no soil/rock or hero repair claimed');
const files={matched:'matched-final/captures.json',
 lifecycle:'lifecycle/candidate.json',travel:'travel/travel.json',unit:'unit/unit.json'},summaries={};
for(const [name,file] of Object.entries(files)){
 const d=JSON.parse(readFileSync(resolve(out,file)));assert.equal(d.pass,true,name+': '+d.error);
 summaries[name]={file,checks:d.checks.length};checks.push(name+' passes '+d.checks.length+' affected checks');
}
const matched=JSON.parse(readFileSync(resolve(out,files.matched)));
for(const c of matched.captures){
 const b=readFileSync(c.file);assert.equal(hash(b),c.sha256);assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);assert.equal(c.asset.triangles,3299576);
}
for(const view of ['whole','crown','ground']){
 const pair=matched.captures.filter(c=>c.name.startsWith(view+'-'));assert.equal(pair.length,2);assert.deepEqual(pair[0].state,pair[1].state);
}
checks.push('final six original1600x900 canvas PNG hashes, same camera/time/hero/body/light/collision/terrain pairs and native triangle budget verified');
const active=JSON.parse(readFileSync(resolve(out,'active.json'))),initial=JSON.parse(readFileSync(resolve(out,'matched/captures.json')));
const firstArtifactSeconds=Date.parse(initial.captures.find(c=>c.name==='whole-after73').utc)/1000-active.started_at;
assert(firstArtifactSeconds>=0&&firstArtifactSeconds<480);assert(initial.captures.every(c=>Date.parse(c.utc)/1000-active.started_at<480));
checks.push('initial executable matched whole/crown/ground evidence below480seconds; rejected broad-policy evidence preserved');
const reused={};
for(const file of ['native-failures/native-failures.json','native-late/late-decode.json','ground-failures/failures.json','baseline-late/late-decode.json']){
 const p=resolve('/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261102-1138/B',file),b=readFileSync(p),d=JSON.parse(b);
 assert.equal(d.pass,true);reused[file]={file:p,sha256:hash(b),checks:d.checks.length};
}
checks.push('four unaffected72 failure/late-decode receipts reused read-only, not rerun');
const done=resolve(out,'browser-done.json');assert.equal(JSON.parse(readFileSync(done)).pass,true);assert(statSync(resolve(root,'dist/index.html')).mtimeMs>=statSync(done).mtimeMs);
const list=d=>readdirSync(d).flatMap(n=>{const p=resolve(d,n);return statSync(p).isDirectory()?list(p):[p];});
for(const p of list(resolve(root,'dist'))){
 assert(!/canopysource|woodlandlod69|forestasset63|ground-trial/.test(relative(resolve(root,'dist'),p)));
 if(p.endsWith('.js'))assert(!/__canopy64|woodland73|fir_b_author_lod/.test(readFileSync(p,'utf8')));
}
checks.push('all owned browsers closed cleanly before single build; production excludes inspection code and acquired trial bundles');
const ownership=JSON.parse(readFileSync(resolve(out,'ownership-checks/ownership-checks.json')));
const report={pass:ownership.pass===true,technicalPass:true,ownershipGate:{pass:ownership.pass,checks:ownership.checks,error:ownership.error},base,preserved,checks,summaries,reused,firstArtifactSeconds,
 affectedChecks:Object.values(summaries).reduce((s,d)=>s+d.checks,0),
 sourceOwners:Object.fromEntries([...owners,'src/assettrial/canopysource73-ownership.js'].map(p=>[p,hash(readFileSync(resolve(root,p)))])),
 limits:'No visual/CG/GPU/FPS acceptance. Distant projected wedges, root/soil/rock seams and dragon finish OPEN; no further appearance iteration.'};
writeFileSync(resolve(out,'integrity.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
if(!report.pass)process.exitCode=1;
