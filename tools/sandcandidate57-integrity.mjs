import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,readdirSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,relative} from 'node:path';
const root=new URL('..',import.meta.url).pathname,out=resolve(process.argv[2]);
const base='42405e4e613077c420a4f081265f2dc18241ac5f';
const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
const hash=b=>createHash('sha256').update(b).digest('hex');
assert.equal(git('merge-base',base,'HEAD'),base);
assert.equal(git('branch','--show-current'),'cg/sandcandidate57-20261101');
const permitted=p=>p==='src/main.js'||p==='src/assettrial/shorematerial56.js'||
  p==='src/assettrial/sandcandidate57.js'||p.startsWith('public/sandcandidate57/')||/^tools\/sandcandidate57[-.]/.test(p);
assert(git('diff','--name-only',base).split('\n').filter(Boolean).every(permitted));
const original=execFileSync('git',['-C',root,'show',base+':src/main.js'],{encoding:'utf8'});
const main=readFileSync(resolve(root,'src/main.js'),'utf8');
const insertion="if (import.meta.env.DEV && params.get('sceneAsset') === 'sandcandidate57' && dragon) {\n  import('./assettrial/sandcandidate57.js').then(async ({ createSandCandidate57 }) => {\n    await collision.assetsReady;\n    window.__sandCandidate57 = createSandCandidate57({ scene, renderer, dragon, map, collision, ocean, marks, rocks });\n    import.meta.hot?.dispose(() => window.__sandCandidate57.dispose());\n  });\n}\n";
assert(main.includes(insertion+'\n'));assert.equal(main.replace(insertion+'\n',''),original);
assert(git('ls-files','--others','--exclude-standard').split('\n').filter(Boolean)
  .every(p=>p==='node_modules'||permitted(p)));
assert.equal(git('diff',base,'--','public/shorematerial56'), '');
const assets=[];
const boulder=JSON.parse(readFileSync(resolve(root,'src/world/assets/namaqualand_boulder_02/PROVENANCE.json')));
const coast=JSON.parse(readFileSync(resolve(root,'public/asset-trial-env1/PROVENANCE.json')))
  .candidates.find(c=>c.id==='coast_rocks_02');
const candidate=JSON.parse(readFileSync(resolve(root,'public/sandcandidate57/sand_03/PROVENANCE.json')));
assert.equal(candidate.asset,'sand_03');assert.equal(candidate.author,'Charlotte Baglioni');
assert.equal(candidate.license,'CC0-1.0');assert.equal(candidate.tileMeters,2);
const sand=JSON.parse(readFileSync(resolve(root,'public/shorematerial56/sand_01/PROVENANCE.json')));
for(const [downloads,pathOf] of [
  [boulder.downloads,d=>'src/world/assets/namaqualand_boulder_02/'+d.path],
  [coast.downloads,d=>'public/'+d.path.split('/public/')[1]],
  [sand.downloads,d=>'public/shorematerial56/sand_01/'+d.file],
  [candidate.downloads,d=>'public/sandcandidate57/sand_03/'+d.file],
])for(const d of downloads){
  const path=pathOf(d),bytes=readFileSync(resolve(root,path));
  assert.equal(bytes.length,d.bytes);assert.equal(hash(bytes),d.sha256);
  if(d.md5)assert.equal(createHash('md5').update(bytes).digest('hex'),d.md5);
  assets.push({path,bytes:bytes.length,sha256:d.sha256,url:d.url});
}
const walk=dir=>readdirSync(dir).flatMap(n=>{
  const p=resolve(dir,n);return statSync(p).isDirectory()?walk(p):[p];
});
const dist=walk(resolve(root,'dist'));
assert(!dist.some(p=>/sandcandidate57|sand_03|shorematerial56|sand_01|coastfamily55|warmcoast53|coast_rocks_02/.test(relative(resolve(root,'dist'),p))));
for(const p of dist.filter(p=>p.endsWith('.js')))
  assert(!/sandcandidate57|__sandCandidate57|sand_03|shorematerial56|__shoreMaterial56|createSandMaterial56|sand_01/.test(readFileSync(p,'utf8')));
const evidence=JSON.parse(readFileSync(resolve(out,'evidence.json')));
assert.equal(evidence.status,'PASS');assert.deepEqual(evidence.before,evidence.after);
assert.equal(evidence.loaded.asset,'sand_03');assert.equal(evidence.loaded.tileMeters,2);
assert.equal(evidence.loaded.innerMeters,55);assert.equal(evidence.loaded.outerMeters,90);
assert.deepEqual(evidence.loaded.center,[-395,455]);assert(evidence.defaultExcluded);
assert.equal(evidence.contact.passed,false,'retain the inherited feet negative');
for(const [i,path] of [
  [0,'public/asset-trial-env1/coast_rocks_02/coast_rocks_02_2k.gltf'],
  [1,'src/world/assets/namaqualand_boulder_02/namaqualand_boulder_02_2k.gltf'],
]){
  const file=resolve(root,path),json=JSON.parse(readFileSync(file)),
    bin=readFileSync(resolve(file,'..',json.buffers[0].uri)),p=json.meshes[0].primitives[0];
  for(const [name,index] of Object.entries({position:p.attributes.POSITION,
    normal:p.attributes.NORMAL,uv:p.attributes.TEXCOORD_0,index:p.indices})){
    const a=json.accessors[index],v=json.bufferViews[a.bufferView],
      width={5126:4,5125:4,5123:2}[a.componentType],components={VEC3:3,VEC2:2,SCALAR:1}[a.type],
      start=(v.byteOffset||0)+(a.byteOffset||0);
    assert.equal(hash(bin.subarray(start,start+a.count*width*components)),
      evidence.before.sources[i][name],`full native source ${i} ${name}`);
  }
}
assert.equal(evidence.captures.length,12);
for(const c of evidence.captures){
  const b=readFileSync(c.file);assert.equal(hash(b),c.sha256);
  assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);
}
for(const [p,sha] of Object.entries(evidence.sources))
  assert.equal(hash(readFileSync(resolve(root,p))),sha,`capture source exact ${p}`);
// Baseline is the actual coastfamily55 arrangement, not warmcoast's old slab.
const prior=JSON.parse(readFileSync('/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261101-2138/fresh-coast/evidence.json'));
const parity=evidence.captures.filter(c=>!c.name.endsWith('-after')).map(c=>{
  const reference=prior.captures.find(p=>p.name===c.name.replace('-rejected','-after'));
  return {name:c.name,reference:reference.file,byteEqual:c.sha256===reference.sha256};
});
assert.equal(parity.length,8);assert(parity.every(p=>p.byteEqual),'baseline and rejected originals must match fresh parent originals');
const report={status:'PASS',base,branch:git('branch','--show-current'),assets,
  nativeArrays:true,terrainAndForestExact:true,productionExcluded:true,originals:12,baselineParity:parity,
  preexistingEdits:['isolated DEV main insertion','adapter native metadata/path/author scale parameter only'],
  visualAcceptance:'REJECT; repetition, radius boundary, root and style gaps remain; no CG award'};
writeFileSync(resolve(out,'integrity.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));
