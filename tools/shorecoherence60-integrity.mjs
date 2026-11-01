import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,readdirSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,relative} from 'node:path';
const root=new URL('..',import.meta.url).pathname,out=resolve(process.argv[2]);
const base='2babd40c57fb89540e03ce3a9478d2ca3f6bb0a2';
const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
const hash=b=>createHash('sha256').update(b).digest('hex');
assert.equal(git('merge-base',base,'HEAD'),base);
assert.equal(git('branch','--show-current'),'cg/shorecoherence60-20261101');
const permitted=p=>['src/main.js','src/assettrial/shoreground58.js','src/assettrial/shorematerial56.js','src/assettrial/shorecoherence60.js'].includes(p)||/^tools\/shorecoherence60[-.]/.test(p);
assert(git('diff','--name-only',base).split('\n').filter(Boolean).every(permitted));
assert(git('ls-files','--others','--exclude-standard').split('\n').filter(Boolean)
  .every(p=>p==='node_modules'||permitted(p)));
const original=execFileSync('git',['-C',root,'show',base+':src/main.js'],{encoding:'utf8'});
const main=readFileSync(resolve(root,'src/main.js'),'utf8');
const insertion="if (import.meta.env.DEV && params.get('sceneAsset') === 'shoreground58' && dragon) {\n  import('./assettrial/shoreground58.js').then(async ({ createShoreGround58 }) => {\n    await collision.assetsReady;\n    window.__shoreGround58 = createShoreGround58({ scene, renderer, dragon, map, collision, ocean, marks, rocks });\n    import.meta.hot?.dispose(() => window.__shoreGround58.dispose());\n  });\n}\n";
assert(main.includes(insertion+'\n'));assert.equal(main,original.replace("if (params.get('dragon') !== '0') {", "if (params.get('dragon') !== '0') {\n  // Solid assets have an unchanged five-second load/decode deadline. Finish\n  // that prerequisite before synchronous hero construction and first render\n  // can starve their image-decode completion callbacks on the main thread.\n  await collision.assetsReady;"));
const dir=resolve(root,'public/shoreground58/coast_land_rocks_03');
const provenance=JSON.parse(readFileSync(resolve(dir,'PROVENANCE.json')));
assert.equal(provenance.license,'CC0-1.0');assert.equal(provenance.cost,0);
assert.deepEqual(Object.keys(provenance.authors),['Rob Tuytel','Rico Cilliers']);
for(const f of provenance.files){
  const bytes=readFileSync(resolve(dir,f.file));
  assert.equal(bytes.length,f.bytes);assert.equal(hash(bytes),f.sha256);
  assert.equal(createHash('md5').update(bytes).digest('hex'),f.md5);
  assert(f.url.startsWith('https://dl.polyhaven.org/file/ph-assets/Models/'));
}
const sandDir=resolve(root,'public/shorematerial56/sand_01');
const sandProvenance=JSON.parse(readFileSync(resolve(sandDir,'PROVENANCE.json')));
assert.equal(sandProvenance.license,'CC0-1.0');assert.equal(sandProvenance.cost,0);
for(const f of sandProvenance.downloads){
  const bytes=readFileSync(resolve(sandDir,f.file));
  assert.equal(bytes.length,f.bytes);assert.equal(hash(bytes),f.sha256);
  assert.equal(createHash('md5').update(bytes).digest('hex'),f.md5);
}
const evidence=JSON.parse(readFileSync(resolve(out,'evidence.json')));
assert.equal(evidence.status,'PASS');assert.deepEqual(evidence.before,evidence.after);
assert(evidence.defaultExcluded);assert(evidence.surface.registered);
assert.equal(evidence.loaded.triangles,1096655);
assert.equal(evidence.loaded.seating.rimVertices,2487);
assert(evidence.loaded.seating.maximumRimGap<=-.119999);
const rim=JSON.parse(readFileSync(resolve(dir,'RIM59.json')));
assert.equal(rim.sha256,hash(readFileSync(resolve(dir,rim.source))));
assert.equal(rim.rim.length,2487);assert.equal(new Set(rim.rim).size,2487);
assert.equal(evidence.loaded.addedTriangles,1096652);
assert.deepEqual(evidence.loaded.degenerateTriangles,[934192,934329,960849]);
const arrays=[];
for(const [i,file] of [
  [0,resolve(dir,'coast_land_rocks_03_1k.gltf')],
  [1,resolve(root,'public/asset-trial-env1/coast_rocks_02/coast_rocks_02_2k.gltf')],
  [2,resolve(root,'src/world/assets/namaqualand_boulder_02/namaqualand_boulder_02_2k.gltf')],
]){
  const json=JSON.parse(readFileSync(file)),bin=readFileSync(resolve(file,'..',json.buffers[0].uri)),
    p=json.meshes[0].primitives[0];
  for(const [name,index] of Object.entries({position:p.attributes.POSITION,normal:p.attributes.NORMAL,
    uv:p.attributes.TEXCOORD_0,index:p.indices})){
    const a=json.accessors[index],v=json.bufferViews[a.bufferView],
      width={5126:4,5125:4,5123:2}[a.componentType],components={VEC3:3,VEC2:2,SCALAR:1}[a.type],
      start=(v.byteOffset||0)+(a.byteOffset||0);
    const sha=hash(bin.subarray(start,start+a.count*width*components));
    assert.equal(sha,evidence.before.sources[i][name],`full native source ${i} ${name}`);
    arrays.push({source:i,name,sha256:sha});
  }
}
// Independent raw-binary face analysis, not a relaxed registration tolerance.
const bin=readFileSync(resolve(dir,'coast_land_rocks_03.bin'));
const positions=new Float32Array(bin.buffer,bin.byteOffset,1691490),
  indices=new Uint32Array(bin.buffer,bin.byteOffset+18042560,3289965),degenerate=[];
for(let i=0;i<indices.length;i+=3){
  const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
  const ux=positions[b]-positions[a],uy=positions[b+1]-positions[a+1],uz=positions[b+2]-positions[a+2],
    vx=positions[c]-positions[a],vy=positions[c+1]-positions[a+1],vz=positions[c+2]-positions[a+2];
  if(Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)*16<1e-10)degenerate.push(i/3);
}
assert.deepEqual(degenerate,evidence.loaded.degenerateTriangles);
assert.equal(evidence.captures.length,6);
for(const c of evidence.captures){
  const b=readFileSync(c.file);assert.equal(hash(b),c.sha256);
  assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);
}
for(const [p,sha] of Object.entries(evidence.sources))
  assert.equal(hash(readFileSync(resolve(root,p))),sha,`capture source exact ${p}`);
const walk=dir=>readdirSync(dir).flatMap(n=>{
  const p=resolve(dir,n);return statSync(p).isDirectory()?walk(p):[p];
});
const dist=walk(resolve(root,'dist'));
assert(!dist.some(p=>/shoreground58|coast_land_rocks_03/.test(relative(resolve(root,'dist'),p))));
for(const p of dist.filter(p=>p.endsWith('.js')))
  assert(!/shoreground58|shorecoherence60|shorematerial56|__shoreGround58|coast_land_rocks_03|sand_01/.test(readFileSync(p,'utf8')));
const prior=JSON.parse(readFileSync('/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261101-2208/fresh-coast/evidence.json'));
const parity=evidence.captures.filter(c=>c.name.endsWith('-before')).map(c=>{
  const p=prior.captures.find(p=>p.name===c.name);
  return {name:c.name,byteEqual:p?.sha256===c.sha256,reference:p?.file};
});
assert(parity.every(p=>p.byteEqual),'real coastfamily baseline must match parent');
const parent2238=JSON.parse(readFileSync(resolve(out,'../baseline/evidence.json')));
const integrationComparison=evidence.captures.filter(c=>c.name.endsWith('-after')).map(c=>{
  const previous=parent2238.captures.find(p=>p.name===c.name);
  assert.deepEqual(c.state,previous.state,'same actual camera/time/light/dragon state vs original rejected scan');
  assert.equal(hash(readFileSync(previous.file)),previous.sha256);
  return {name:c.name,before:previous.file,beforeSha256:previous.sha256,after:c.file,afterSha256:c.sha256,sameState:true};
});
assert(integrationComparison.every(c=>c.beforeSha256!==c.afterSha256),'Visible refinement must change every actual original');
const report={status:'PASS',integrationComparison,assets:provenance.files.length,bytes:provenance.files.reduce((n,f)=>n+f.bytes,0),
  arrays,degenerate,registered:1096652,productionExcluded:true,originals:6,parity,
  visualAcceptance:'NOT AWARDED; complete scan trial only; inherited feet and occlusion failures OPEN'};
writeFileSync(resolve(out,'integrity.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));
