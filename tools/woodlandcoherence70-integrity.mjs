import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve,relative} from 'node:path';
const root=resolve(import.meta.dirname,'..'),out=resolve(process.argv[2]);
const base='edaf659d825c9adc3b91d312854458e96c7a25f3';
const hash=b=>createHash('sha256').update(b).digest('hex');
const checks=[],sources={};
const changed=new Set(['src/assettrial/canopysource64.js','src/assettrial/canopysource64-woodland.js',
 'src/assettrial/canopysource64-entry.js','src/assettrial/canopysource64.html']);
for(const line of execFileSync('git',['-C',root,'ls-tree','-r',base],{encoding:'utf8'}).trim().split('\n')){
 const [meta,path]=line.split('\t');if(changed.has(path))continue;
 const b=readFileSync(resolve(root,path));
 assert.equal(createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex'),meta.split(' ')[2],path);
 if(/^(public\/(canopysource64|woodlandlod69|forestasset63|ground-trial)\/|src\/(main.js|world\/|dragon\/))/.test(path))sources[path]=hash(b);
}
checks.push('every prior tracked file outside the four scoped trial owners is byte-identical, including full source, assets, license, gameplay, collision and all prior tests');
const summaries={};
for(const [name,file] of Object.entries({
 candidate:'candidate/candidate.json',placement:'placement/placement.json',
 groundFailures:'failures/failures.json',nativeFailures:'native-failures/native-failures.json',
 nativeLate:'native-late/late-decode.json',baselineLate:'baseline-late/late-decode.json',
 baseline:'baseline-checks/forest-checks.json',detail:'baseline-detail/detail-checks.json',
 play:'play/play.json',travel:'travel-final/travel.json'})){
 const d=JSON.parse(readFileSync(resolve(out,file)));assert.equal(d.pass,true,name+': '+(d.error??d.failure));
 summaries[name]={checks:d.checks.length,file};checks.push(name+' passes '+d.checks.length+' focused checks');
}
const list=d=>readdirSync(d).flatMap(n=>{const p=resolve(d,n);return statSync(p).isDirectory()?list(p):[p];});
const originals=list(out).filter(p=>p.endsWith('.png')).map(path=>{
 const b=readFileSync(path);assert.equal(b.readUInt32BE(16),1600,path);assert.equal(b.readUInt32BE(20),900,path);
 return {file:relative(out,path),sha256:hash(b),bytes:b.length,width:1600,height:900,utc:statSync(path).mtime.toISOString()};
});
checks.push('all originals retain 1600x900 dimensions and SHA256 manifest');
for(const file of list(resolve(root,'dist'))){
 assert(!/canopysource64|woodlandlod69|forestasset63|ground-trial/.test(relative(resolve(root,'dist'),file)));
 if(file.endsWith('.js'))assert(!/__canopy64|woodland70|fir_b_author_lod[12]/.test(readFileSync(file,'utf8')));
}
checks.push('production build excludes trial code and all acquired trial bundles');
const active=JSON.parse(readFileSync(resolve(out,'active.json')));
const first=originals.find(p=>p.file==='candidate/first-candidate-whole.png');
const firstArtifactSeconds=Date.parse(first.utc)/1000-active.started_at;
assert(firstArtifactSeconds>=0&&firstArtifactSeconds<480);
checks.push('first actual rendered change below eight minutes');
const sourceOwners=Object.fromEntries([...changed].map(p=>[p,hash(readFileSync(resolve(root,p)))]));
const report={pass:true,base,checks,summaries,focusedChecks:Object.values(summaries).reduce((s,d)=>s+d.checks,0),
 firstArtifactSeconds,originals,sources,sourceOwners,
 provenance:{near:'public/canopysource64/PROVENANCE.json',background:'public/woodlandlod69/PROVENANCE.json',
  ground:'public/ground-trial/',research:'research.txt',newAssetBytes:0,
  implementation:'rearrange forty native LOD2 at existing forest sites; bounded reversible subtraction; no shader/material changes'},
 limits:'No CG/release acceptance, no native GPU/FPS or no-shimmer/popping claim. Original strictoutside7max1/membrane/dense244 negatives OPEN; exact12phase0/0 distinct from historical392/373 expectedFAIL.'};
writeFileSync(resolve(out,'integrity.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({pass:true,checks,focusedChecks:report.focusedChecks,originals:originals.length,firstArtifactSeconds}));
