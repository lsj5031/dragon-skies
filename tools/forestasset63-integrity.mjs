import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve,relative} from 'node:path';
const root=resolve(import.meta.dirname,'..'),out=resolve(process.argv[2]);
const sha=b=>createHash('sha256').update(b).digest('hex');
const checks=[],sources={};
for(const path of ['index.html','package.json','package-lock.json','tools/build.mjs','src/main.js',
  'src/dragon/dragon.js','src/dragon/flight.js','src/world/collision.js','src/world/map.js']){
  const local=readFileSync(resolve(root,path));
  const base=execFileSync('git',['-C',root,'show','298419081682ec6eb99b288b484aeba919fa8f1f:'+path]);
  assert(local.equals(base),path+' changed');sources[path]=sha(local);
}
checks.push('main camera, flight, original dragon, coast, collision and build entry byte-equal to authorized base');
const base=resolve(root,'public/forestasset63/fern_02');
const p=JSON.parse(readFileSync(resolve(base,'PROVENANCE.json')));
let acquiredBytes=0,acquiredFiles=0;
for(const folder of ['fern_02','pine_alpha','fir_alpha']){
const dir=resolve(root,'public/forestasset63',folder);
const provenance=JSON.parse(readFileSync(resolve(dir,'PROVENANCE.json')));
for(const f of provenance.files){
  const b=readFileSync(resolve(dir,f.file));
  assert.equal(b.length,f.bytes);assert.equal(sha(b),f.sha256);
  assert.equal(createHash('md5').update(b).digest('hex'),f.md5);
  acquiredBytes+=b.length;acquiredFiles++;
}
}
assert.equal(p.totalBytes,1260950);assert(p.totalBytes<60_000_000);
assert.equal(acquiredBytes,1791872);assert.equal(acquiredFiles,8);
checks.push('all eight downloaded official files match size, official MD5 and retained SHA256; 1,791,872 bytes');
for(const folder of ['pine_sapling_small','fir_tree_01']){
  const dir=resolve(root,'src/world/assets',folder);
  for(const path of listBorrowed(dir)){
    const name=relative(root,path),local=readFileSync(path);
    const original=execFileSync('git',['-C',root,'show','298419081682ec6eb99b288b484aeba919fa8f1f:'+name],{maxBuffer:30*1024*1024});
    assert(local.equals(original),name+' changed');sources[name]=sha(local);
  }
}
function listBorrowed(d){return readdirSync(d).flatMap(n=>{
  const p=resolve(d,n);return statSync(p).isDirectory()?listBorrowed(p):[p];
});}
checks.push('all existing borrowed pine/fir source, geometry, textures and provenance byte-equal to authorized base');
const list=d=>readdirSync(d).flatMap(n=>{
  const p=resolve(d,n);return statSync(p).isDirectory()?list(p):[p];
});
const dist=list(resolve(root,'dist'));
assert(!dist.some(p=>/forestasset63|fern_02|pine_sapling_small/.test(relative(resolve(root,'dist'),p))));
assert(!dist.filter(p=>p.endsWith('.js')).some(p=>/forestasset63|fern_02|__forest63/.test(readFileSync(p,'utf8'))));
checks.push('production output excludes forest trial code, entry and acquired assets');
const result={pass:true,checks,sources,assetBytes:acquiredBytes,
  mainPassGeometryBudget:'One fir c LOD 83,014 + one pine b LOD 46,524 + twelve ferns 18,696 = 148,234 triangles; isolated foliage uses cutout adaptation',
  caveats:'No GPU/FPS, motion, collision or CG acceptance claim; strictoutside7max1, membrane and dense244 remain OPEN; exact12phase fold0/0 distinct from historical392/373 expectedFAIL'};
writeFileSync(resolve(out,'integrity.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify(result,null,2));
