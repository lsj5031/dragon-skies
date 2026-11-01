import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve,relative} from 'node:path';
const root=resolve(import.meta.dirname,'..'),out=resolve(process.argv[2]);
const base='81c79a4b5886d8f78e82d895657601ef43176e2d';
const hash=b=>createHash('sha256').update(b).digest('hex'),checks=[],sources={};
const owners=new Set(['src/assettrial/canopysource64.js','src/assettrial/canopysource64-woodland.js',
 'src/assettrial/canopysource64-entry.js','src/assettrial/canopysource64.html']);
for(const line of execFileSync('git',['-C',root,'ls-tree','-r',base],{encoding:'utf8'}).trim().split('\n')){
 const [meta,path]=line.split('\t');if(owners.has(path))continue;
 const b=readFileSync(resolve(root,path));
 assert.equal(createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex'),meta.split(' ')[2],path);
 if(/^(public\/(canopysource64|woodlandlod69|forestasset63|ground-trial)\/|src\/(main.js|world\/|dragon\/))/.test(path))
  sources[path]=hash(b);
}
checks.push('all prior tracked files outside four trial owners byte-identical, including assets, licenses, gameplay, collision and prior tests');
const owner='src/assettrial/canopysource64-woodland.js';
const prior=execFileSync('git',['-C',root,'show',base+':'+owner],{encoding:'utf8'});
const current=readFileSync(resolve(root,owner),'utf8');
const shader=s=>s.slice(s.indexOf('  const maps={};'),s.indexOf('  const hidden='));
assert.equal(shader(current),shader(prior));
checks.push('ground texture loading, PBR wiring and shader assembly byte-identical to 70, no shader tuning');
const summaries={};
for(const [name,file] of Object.entries({
 candidate:'candidate-final/candidate.json',placement:'placement/placement.json',
 travel:'travel/travel.json',groundFailures:'failures/failures.json',
 nativeFailures:'native-failures/native-failures.json',nativeLate:'native-late/late-decode.json',
 baselineLate:'baseline-late/late-decode.json'})){
 const d=JSON.parse(readFileSync(resolve(out,file)));assert.equal(d.pass,true,name+': '+(d.error??d.failure));
 summaries[name]={checks:d.checks.length,file};checks.push(name+' passes '+d.checks.length+' focused checks');
}
const list=d=>readdirSync(d).flatMap(n=>{const p=resolve(d,n);return statSync(p).isDirectory()?list(p):[p];});
const originals=list(out).filter(p=>p.endsWith('.png')).map(path=>{
 const b=readFileSync(path);assert.equal(b.readUInt32BE(16),1600,path);assert.equal(b.readUInt32BE(20),900,path);
 return {file:relative(out,path),sha256:hash(b),bytes:b.length,width:1600,height:900,utc:statSync(path).mtime.toISOString()};
});
checks.push('all recovery originals retain 1600x900 dimensions and SHA256 manifest');
const donePath=resolve(out,'browser-done.json'),done=JSON.parse(readFileSync(donePath));
assert.equal(done.pass,true);
assert(statSync(resolve(root,'dist/index.html')).mtimeMs>=statSync(donePath).mtimeMs);
checks.push('browser exit-proof marker passes and predates the final production build');
for(const file of list(resolve(root,'dist'))){
 assert(!/canopysource64|woodlandlod69|forestasset63|ground-trial/.test(relative(resolve(root,'dist'),file)));
 if(file.endsWith('.js'))assert(!/__canopy64|woodland71|fir_b_author_lod[12]/.test(readFileSync(file,'utf8')));
}
checks.push('production build excludes trial code and acquired trial bundles');
const active=JSON.parse(readFileSync(resolve(out,'active.json')));
const first=originals.find(p=>p.file==='candidate/first-candidate-whole.png');assert(first);
const firstArtifactSeconds=Date.parse(first.utc)/1000-active.started_at;
assert(firstArtifactSeconds>=0&&firstArtifactSeconds<480);
checks.push('first actual recovered rendered change below eight minutes');
for(const view of ['whole','ground','crown'])for(const suffix of ['before70','after']){
 const frame=originals.find(p=>p.file===`candidate-final/${view}-${suffix}.png`);assert(frame);
 assert(Date.parse(frame.utc)/1000-active.started_at<480,frame.file);
}
checks.push('all final matched whole/ground/crown originals captured within eight minutes of recovery start');
const report={pass:true,base,checks,summaries,
 focusedChecks:Object.values(summaries).reduce((s,d)=>s+d.checks,0),firstArtifactSeconds,originals,sources,
 sourceOwners:Object.fromEntries([...owners].map(p=>[p,hash(readFileSync(resolve(root,p)))])),
 provenance:{near:'public/canopysource64/PROVENANCE.json',background:'public/woodlandlod69/PROVENANCE.json',
  research:'tools/woodlanddepth71-research.json',newAssetBytes:0},
 limits:'No CG acceptance, native GPU/FPS or no-shimmer/popping claim. Original strictoutside7max1/membrane/dense244 negatives OPEN; exact12phase0/0 distinct from historical392/373 expectedFAIL.'};
writeFileSync(resolve(out,'integrity.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({pass:true,checks,focusedChecks:report.focusedChecks,originals:originals.length,firstArtifactSeconds}));
