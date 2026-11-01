import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, relative } from 'node:path';
const root=new URL('..',import.meta.url).pathname;
const out=resolve(process.argv[2]);
const base='830273174ee76a783fd40ca1b913e556d4c030ce';
const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
const hash=b=>createHash('sha256').update(b).digest('hex');
assert.equal(git('merge-base',base,'HEAD'),base);
assert.equal(git('branch','--show-current'),'cg/coastfamily55-20261101');
const permitted=new Set(['src/main.js','src/assettrial/coastfamily55.js',
  'tools/coastfamily55-trial.mjs','tools/coastfamily55-lifecycle.mjs',
  'tools/coastfamily55-integrity.mjs','tools/coastfamily55.md']);
assert(git('diff','--name-only',base).split('\n').filter(Boolean).every(p=>permitted.has(p)));
const original=execFileSync('git',['-C',root,'show',base+':src/main.js'],{encoding:'utf8'});
const main=readFileSync(resolve(root,'src/main.js'),'utf8');
const insertion=`
if (import.meta.env.DEV && params.get('sceneAsset') === 'coastfamily55' && dragon) {
  import('./assettrial/coastfamily55.js').then(async ({ createCoastFamily55 }) => {
    await collision.assetsReady;
    window.__coastFamily55 = createCoastFamily55({ scene, renderer, dragon, map, collision, ocean, marks, rocks });
    import.meta.hot?.dispose(() => window.__coastFamily55.dispose());
  });
}
`;
assert(main.includes(insertion));
assert.equal(main.replace(insertion,''),original,'only isolated development insertion');
const allowed=new Set(['node_modules','src/assettrial/coastfamily55.js',
  'tools/coastfamily55-trial.mjs','tools/coastfamily55-lifecycle.mjs',
  'tools/coastfamily55-integrity.mjs','tools/coastfamily55.md']);
const untracked=git('ls-files','--others','--exclude-standard').split('\n').filter(Boolean);
assert(untracked.every(p=>allowed.has(p)),'no unexpected new paths');
const assets=[];
const boulder=JSON.parse(readFileSync(resolve(root,'src/world/assets/namaqualand_boulder_02/PROVENANCE.json')));
const provenance=JSON.parse(readFileSync(resolve(root,'public/asset-trial-env1/PROVENANCE.json')));
const scan=provenance.candidates.find(c=>c.id==='coast_rocks_02');
for(const [owner,downloads,dir] of [
  ['boulder',boulder.downloads,'src/world/assets/namaqualand_boulder_02/'],
  ['warm-owned shared coast scan',scan.downloads,'public/'],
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
assert(!dist.some(p=>/coastfamily55|warmcoast53|coast_rocks_02|asset-trial-env1/.test(relative(resolve(root,'dist'),p))));
for(const p of dist.filter(p=>p.endsWith('.js')))
  assert(!/coastfamily55|__coastFamily55|createCoastFamily55/.test(readFileSync(p,'utf8')));
const evidence=JSON.parse(readFileSync(resolve(out,'evidence.json')));
assert.equal(evidence.status,'PASS');
for(const [source,path] of [
  ['boulder','src/world/assets/namaqualand_boulder_02/namaqualand_boulder_02_2k.gltf'],
  ['coast','public/asset-trial-env1/coast_rocks_02/coast_rocks_02_2k.gltf'],
]){
  const file=resolve(root,path),json=JSON.parse(readFileSync(file)),
    bin=readFileSync(resolve(file,'..',json.buffers[0].uri)),
    primitive=json.meshes[0].primitives[0];
  for(const [name,index] of Object.entries({position:primitive.attributes.POSITION,
    normal:primitive.attributes.NORMAL,uv:primitive.attributes.TEXCOORD_0,index:primitive.indices})){
    const a=json.accessors[index],v=json.bufferViews[a.bufferView],
      width={5126:4,5125:4,5123:2}[a.componentType],
      components={VEC3:3,VEC2:2,SCALAR:1}[a.type],
      start=(v.byteOffset||0)+(a.byteOffset||0);
    assert.equal(hash(bin.subarray(start,start+a.count*width*components)),
      evidence.nativeAndInstances.sources[source][name],`complete authored ${source} ${name}`);
  }
}
assert.equal(evidence.captures.length,8);
for(const c of evidence.captures){
  const bytes=readFileSync(c.file);assert.equal(hash(bytes),c.sha256);
  assert.equal(bytes.readUInt32BE(16),1600);assert.equal(bytes.readUInt32BE(20),900);
}
for(const [path,sha] of Object.entries(evidence.sources))
  assert.equal(hash(readFileSync(resolve(root,path))),sha,'capture source still exact: '+path);
const report={status:'PASS',base,branch:git('branch','--show-current'),
  unchangedTrackedFiles:git('ls-tree','-r','--name-only',base).split('\n').length-1,onlyTrackedEdit:'main isolated dev insertion',
  assets:{license:'CC0-1.0',authors:boulder.authors,files:assets},
  originals:evidence.captures.length,productionExcluded:true,untracked};
writeFileSync(resolve(out,'integrity.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));
