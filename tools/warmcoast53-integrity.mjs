import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, relative } from 'node:path';
const root=new URL('..',import.meta.url).pathname;
const base='000b544f6c5882bfc5cf0d587cfdad107c2f717e';
const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
const hash=b=>createHash('sha256').update(b).digest('hex');
assert.equal(git('rev-parse','HEAD'),base);
assert.equal(git('branch','--show-current'),'cg/warmcoast53-20261101');
assert.deepEqual(git('diff','--name-only',base).split('\n'),['src/main.js']);
const original=execFileSync('git',['-C',root,'show',base+':src/main.js'],{encoding:'utf8'});
const main=readFileSync(resolve(root,'src/main.js'),'utf8');
const insertion=main.slice(main.indexOf("if (import.meta.env.DEV && params.get('sceneAsset') === 'warmcoast53'"));
const suffix="requestAnimationFrame((t) => { last = t; frame(t); });\n";
assert(insertion.endsWith(suffix));
assert.equal(main.replace(insertion,suffix),original,'only isolated development insertion');
const provenance=JSON.parse(readFileSync(resolve(root,'public/asset-trial-env1/PROVENANCE.json')));
const scan=provenance.candidates.find(c=>c.id==='coast_rocks_02');
const files=scan.downloads.map(d=>{
  const path='public/'+d.path.split('/public/')[1], bytes=readFileSync(resolve(root,path));
  assert.equal(bytes.length,d.bytes);assert.equal(hash(bytes),d.sha256);
  return {path,bytes:bytes.length,sha256:d.sha256,url:d.url};
});
const walk=dir=>readdirSync(dir).flatMap(name=>{
  const path=resolve(dir,name);return statSync(path).isDirectory()?walk(path):[path];
});
const dist=walk(resolve(root,'dist'));
assert(!dist.some(p=>/warmcoast53|coast_rocks_02|asset-trial-env1/.test(relative(resolve(root,'dist'),p))));
for(const path of dist.filter(p=>p.endsWith('.js')))
  assert(!/warmcoast53|__warmCoast53|createWarmCoast53/.test(readFileSync(path,'utf8')));
const evidence=JSON.parse(readFileSync(resolve(process.argv[2],'evidence.json')));
for(const c of [...evidence.captures,...(evidence.shadowNegative?[evidence.shadowNegative]:[])]){
  const bytes=readFileSync(c.file);
  assert.equal(hash(bytes),c.sha256);
  assert.equal(bytes.readUInt32BE(16),1600);assert.equal(bytes.readUInt32BE(20),900);
}
for(const [path,sha] of Object.entries(evidence.sources))
  assert.equal(hash(readFileSync(resolve(root,path))),sha,'capture source still exact: '+path);
const report={status:'PASS',base,unchangedTrackedFiles:git('ls-files').split('\n').length-1,
  onlyTrackedEdit:'src/main.js dev insertion',assets:{license:provenance.license,authors:scan.authors,files},
  originals:evidence.captures.length+Number(!!evidence.shadowNegative),productionExcluded:true,
  untracked:git('ls-files','--others','--exclude-standard').split('\n').filter(Boolean)};
writeFileSync(resolve(process.argv[2],'integrity.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({status:report.status,unchangedTrackedFiles:report.unchangedTrackedFiles,
  assetHashes:files.length,originals:report.originals,productionExcluded:true}));
