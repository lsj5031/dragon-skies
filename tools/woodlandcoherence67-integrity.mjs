import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {resolve,relative} from 'node:path';
const root=resolve(import.meta.dirname,'..'),out=resolve(process.argv[2]);
const sha=b=>createHash('sha256').update(b).digest('hex');
const base='2597a2ec6395479ecca169a971fbe300098039a9';
const tracked=execFileSync('git',['diff','--name-only',base],{cwd:root,encoding:'utf8'}).trim().split('\n').filter(Boolean);
assert(tracked.every(p=>p.startsWith('src/assettrial/canopysource64')||p.startsWith('tools/woodlandcoherence67-')),JSON.stringify(tracked));
const packages=[];
for(const asset of ['grass001','forest_floor','grass_path_2']){
 const provenance=JSON.parse(readFileSync(resolve(root,`public/ground-trial/${asset}/provenance.json`)));
 for(const f of provenance.downloads)assert.equal(sha(readFileSync(resolve(root,`public/ground-trial/${asset}`,f.file))),f.sha256);
 packages.push({asset,provenance,disposition:asset==='grass_path_2'?
  'Inspected actual diffuse; rejected for this clearing: mostly pale gravel, not grass-to-litter coverage':
  'Inspected actual diffuse; trialed unchanged source diffuse/GL normal/ARM, no tint'});
}
packages.push({asset:'fir B author LOD1',source:'public/canopysource64/PROVENANCE.json',
 disposition:'Trialed complete acquired author geometry/source alpha/PBR, native size, yaw/translation only'});
packages.push({asset:'Fern 02',source:'public/forestasset63/fern_02/PROVENANCE.json',
 disposition:'Trialed 48 unchanged native plants in six separated root-bed pockets, not increased density'});
const captures=[];
const inspected=new Map();
const fullPageHashMatches=[];
for(const dir of ['candidate','final']){
 const r=JSON.parse(readFileSync(resolve(out,dir,'candidate.json')));assert(r.pass,dir);assert.equal(r.captures.length,7);
 for(const c of r.captures){
  const b=readFileSync(c.file);assert.equal(sha(b),c.sha256);assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);
  captures.push({set:dir,name:c.name,sha256:c.sha256,utc:c.utc});
  if(dir==='candidate')inspected.set(c.name,c.sha256);
  else fullPageHashMatches.push({name:c.name,identical:c.sha256===inspected.get(c.name)});
 }
}
const suites=[['baseline-checks/forest-checks.json',18],['baseline-detail/detail-checks.json',5],
 ['baseline-late/late-decode.json',2],['failures/failures.json',5],['play/play.json',3]];
for(const [p,n] of suites){const r=JSON.parse(readFileSync(resolve(out,p)));assert(r.pass,p);assert.equal(r.checks.length,n,p);}
assert(JSON.parse(readFileSync(resolve(out,'source-verified.json'))).pass);
const repeatability=JSON.parse(readFileSync(resolve(out,'final/pixel-change.json'))).repeatability;
assert.equal(repeatability.length,7);
assert(repeatability.every(r=>r.gameExact),'exact game-region pixels match inspected first set');
const walk=d=>readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(resolve(d,e.name)):[resolve(d,e.name)]);
const dist=walk(resolve(root,'dist'));
assert(!dist.some(p=>/forest_floor|grass001|woodlandcoherence67|canopysource64|forestasset63/.test(relative(resolve(root,'dist'),p))));
for(const p of dist.filter(p=>p.endsWith('.js')))assert(!/woodland67|createCanopy64|forest_floor/.test(readFileSync(p,'utf8')));
const result={pass:true,base,trackedChanges:tracked,packages,captures,suites,
 acquiredThisRun:[],research:{method:'Tinyfish fetch content get only',
 urls:['https://docs.ambientcg.com/license/','https://polyhaven.com/a/forest_floor'],
 result:'ambientCG explicitly permits redistribution including raw game files under CC0; Poly Haven confirms eye-candy.xyz author. CLI outdated notice preserved; no upgrade/install.'},
 protectedTrackedFilesUnchanged:true,productionExcluded:true,
 fullPageHashMatches,repeatability,finalGamePixelsIdenticalToInspectedOriginals:true};
writeFileSync(resolve(out,'integrity.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify({pass:true,captures:captures.length,suites,packages:packages.map(p=>({asset:p.asset,disposition:p.disposition}))}));
