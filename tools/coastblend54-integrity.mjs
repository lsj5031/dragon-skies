import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, relative } from 'node:path';
const root=new URL('..',import.meta.url).pathname;
const out=resolve(process.argv[2]);
const base='45965177c756b4a5039e17d523f63ea3e72b059e';
const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
const hash=b=>createHash('sha256').update(b).digest('hex');
assert.equal(git('rev-parse','HEAD'),base);
assert.equal(git('branch','--show-current'),'cg/coastblend54-20261101');
assert.deepEqual(git('diff','--name-only',base).split('\n'),['src/main.js']);
const original=execFileSync('git',['-C',root,'show',base+':src/main.js'],{encoding:'utf8'});
const main=readFileSync(resolve(root,'src/main.js'),'utf8');
const insertion=`
if (import.meta.env.DEV && params.get('sceneAsset') === 'coastblend54' && dragon) {
  import('./assettrial/coastblend54.js').then(async ({ createCoastBlend54 }) => {
    await collision.assetsReady;
    window.__coastBlend54 = createCoastBlend54({ scene, renderer, dragon, map, collision, ocean, marks, rocks });
    import.meta.hot?.dispose(() => window.__coastBlend54.dispose());
  });
}
`;
assert(main.includes(insertion));
assert.equal(main.replace(insertion,''),original,'only isolated development insertion');
const allowed=new Set(['node_modules','src/assettrial/coastblend54.js',
  'tools/coastblend54-trial.mjs','tools/coastblend54-lifecycle.mjs',
  'tools/coastblend54-integrity.mjs','tools/coastblend54.md']);
const untracked=git('ls-files','--others','--exclude-standard').split('\n').filter(Boolean);
assert(untracked.every(p=>allowed.has(p)),'no unexpected new paths');
const assets=[];
const boulder=JSON.parse(readFileSync(resolve(root,'src/world/assets/namaqualand_boulder_02/PROVENANCE.json')));
const provenance=JSON.parse(readFileSync(resolve(root,'public/asset-trial-env1/PROVENANCE.json')));
const scan=provenance.candidates.find(c=>c.id==='coast_rocks_02');
for(const [owner,downloads,dir] of [
  ['boulder',boulder.downloads,'src/world/assets/namaqualand_boulder_02/'],
  ['before-only scan',scan.downloads,'public/'],
]){
  for(const d of downloads){
    const path=dir+(owner==='boulder'?d.path:d.path.split('/public/')[1]);
    const bytes=readFileSync(resolve(root,path));
    assert.equal(bytes.length,d.bytes);assert.equal(hash(bytes),d.sha256);
    assets.push({owner,path,bytes:bytes.length,sha256:d.sha256,url:d.url});
  }
}
const walk=dir=>readdirSync(dir).flatMap(name=>{
  const path=resolve(dir,name);return statSync(path).isDirectory()?walk(path):[path];
});
const dist=walk(resolve(root,'dist'));
assert(!dist.some(p=>/coastblend54|warmcoast53|coast_rocks_02|asset-trial-env1/.test(relative(resolve(root,'dist'),p))));
for(const p of dist.filter(p=>p.endsWith('.js')))
  assert(!/coastblend54|__coastBlend54|createCoastBlend54/.test(readFileSync(p,'utf8')));
const evidence=JSON.parse(readFileSync(resolve(out,'evidence.json')));
assert.equal(evidence.status,'PASS');
assert.equal(evidence.captures.length,8);
for(const c of evidence.captures){
  const bytes=readFileSync(c.file);assert.equal(hash(bytes),c.sha256);
  assert.equal(bytes.readUInt32BE(16),1600);assert.equal(bytes.readUInt32BE(20),900);
}
for(const [path,sha] of Object.entries(evidence.sources))
  assert.equal(hash(readFileSync(resolve(root,path))),sha,'capture source still exact: '+path);
const report={status:'PASS',base,branch:git('branch','--show-current'),
  unchangedTrackedFiles:git('ls-files').split('\n').length-1,onlyTrackedEdit:'main isolated dev insertion',
  assets:{license:'CC0-1.0',authors:boulder.authors,files:assets},
  originals:evidence.captures.length,productionExcluded:true,untracked};
writeFileSync(resolve(out,'integrity.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));
