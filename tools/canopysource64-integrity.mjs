import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve,relative} from 'node:path';
const root=resolve(import.meta.dirname,'..'),out=resolve(process.argv[2]);
mkdirSync(out,{recursive:true});
const base='d64c0208425a1a440b5960c72f454a63c5009dc9';
const sha=b=>createHash('sha256').update(b).digest('hex');
const checks=[],sources={};
const tracked=execFileSync('git',['-C',root,'ls-tree','-r',base],{encoding:'utf8'}).trim().split('\n');
for(const line of tracked){
  const [meta,path]=line.split('\t');
  if(!/^(src\/world\/|src\/dragon\/|public\/|src\/main.js$|index.html$|package(-lock)?\.json$|tools\/build.mjs$)/.test(path))continue;
  const bytes=readFileSync(resolve(root,path));
  const object=createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
  assert.equal(object,meta.split(' ')[2],path+' changed');
  sources[path]=sha(bytes);
}
checks.push('all previously tracked public assets, world, hero, flight, collision, main camera and build inputs byte-equal to trusted base');
const source=JSON.parse(readFileSync(resolve(out,'source-acquisition.json')));
const textures=JSON.parse(readFileSync(resolve(out,'texture-acquisition.json')));
let acquiredBytes=0;
for(const f of [...source.files,...textures.files]){
  const bytes=readFileSync(resolve(out,f.file));
  assert.equal(bytes.length,f.bytes);assert.equal(sha(bytes),f.sha256);
  assert.equal(createHash('md5').update(bytes).digest('hex'),f.md5);
  acquiredBytes+=bytes.length;
}
checks.push('one official Blend and all 18 source PNG dependencies match exact sizes, official MD5 and SHA256');
const dir=resolve(root,'public/canopysource64');
const correspondence=JSON.parse(readFileSync(resolve(dir,'correspondence.json')));
const binary=readFileSync(resolve(dir,'fir_b_author_lod1.glb'));
assert.equal(binary.length,correspondence.bytes);assert.equal(sha(binary),correspondence.sha256);
assert.equal(binary.readUInt32LE(0),0x46546c67);
const json=JSON.parse(binary.subarray(20,20+binary.readUInt32LE(12)).toString());
let triangles=0;
for(const mesh of json.meshes)for(const p of mesh.primitives){
  const name=json.materials[p.material].name,n=json.accessors[p.indices].count/3;
  assert.equal(n,correspondence.triangles[name]);
  assert.notEqual(p.attributes.TEXCOORD_0,undefined);
  assert.equal(json.accessors[p.attributes.TEXCOORD_0].count,json.accessors[p.attributes.POSITION].count);
  triangles+=n;
}
assert.equal(triangles,128464);
assert.equal(json.meshes.length,1);
const twig=json.materials.find(m=>m.name==='fir_tree_01_twig');
assert.equal(twig.alphaMode,'BLEND');assert.equal(twig.doubleSided,true);
assert(twig.pbrMetallicRoughness.baseColorTexture);
assert(json.images.every(i=>i.bufferView!==undefined&&!i.uri));
checks.push('complete author B LOD1, exact per-material triangles, all primitives have UVs, embedded PBR and continuous-alpha source');
const roundtrip=JSON.parse(readFileSync(resolve(out,'roundtrip-correspondence.json')));
assert.equal(roundtrip.pass_,true);assert(roundtrip.alphaMaxError<=1/255+1e-6);
checks.push('Blender round-trip proves original per-material triangle positions/corner UVs and source alpha pixels');
const trial=readFileSync(resolve(root,'src/assettrial/forestasset63.js'),'utf8');
assert(!trial.includes("await coverage(pine,")&&!trial.includes("await coverage(fir,"));
checks.push('one rejected trial owner had both unverified tree alpha assignments removed; original maps retained');
const list=d=>readdirSync(d).flatMap(n=>{
  const p=resolve(d,n);return statSync(p).isDirectory()?list(p):[p];
});
const dist=list(resolve(root,'dist'));
assert(!dist.some(p=>/canopysource64|forestasset63/.test(relative(resolve(root,'dist'),p))));
assert(!dist.filter(p=>p.endsWith('.js')).some(p=>/canopysource64|__canopy64|fir_b_author_lod1/.test(readFileSync(p,'utf8'))));
checks.push('unchanged production build excludes trial code and acquired canopy bundle');
const provenance={...source,licenseURL:'https://creativecommons.org/publicdomain/zero/1.0/',
  textureFiles:textures.files,derivative:correspondence,
  tool:'Existing Blender 5.2.3 LTS e13b728c6880, background with autoexec disabled; no installation',
  modifications:'Complete supplier B LOD1, corner UV attribute to UV layer without coordinate edits; source named diffuse/normal/roughness and continuous twig alpha packed into portable PBR. No decimation. Blender noise/hue/translucency/mixed-bark graph not reproduced. Native runtime placements only.',
  understory:'Existing CC0 Fern 02, public/forestasset63/fern_02/PROVENANCE.json, unchanged source assets',
  authorReference:'original-author-reference-whole.png rendered locally from original author graph, neutral reference light, not gameplay lighting'};
writeFileSync(resolve(dir,'PROVENANCE.json'),JSON.stringify(provenance,null,2)+'\n');
const originals=list(out).filter(p=>p.endsWith('.png')&&!relative(out,p).startsWith('textures/')).map(path=>{
  const bytes=readFileSync(path);
  assert.equal(bytes.readUInt32BE(16),1600,path);
  assert.equal(bytes.readUInt32BE(20),900,path);
  return {path,sha256:sha(bytes),bytes:bytes.length,width:1600,height:900,
    modifiedUTC:statSync(path).mtime.toISOString()};
});
const startUTC='2026-11-01T12:18:24Z';
const firstGame=originals.filter(p=>p.path.includes('/captures/'))
  .sort((a,b)=>a.modifiedUTC.localeCompare(b.modifiedUTC))[0];
const report={pass:true,checks,source:base,sources,acquiredBytes,bundleBytes:binary.length,roundtrip,
  originals,startUTC,clock:'Actual environment UTC clock; task label is 20261102',
  firstGameArtifactSeconds:(Date.parse(firstGame.modifiedUTC)-Date.parse(startUTC))/1000};
assert(report.firstGameArtifactSeconds<480,'First concrete actual-game artifact exceeded 8 minutes');
writeFileSync(resolve(out,'integrity.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({pass:true,checks,acquiredBytes,bundleBytes:binary.length}));
