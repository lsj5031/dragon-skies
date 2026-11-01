import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,readdirSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,relative} from 'node:path';
const root=new URL('..',import.meta.url).pathname,out=resolve(process.argv[2]);
const base='d6950261483f324d4ba692afee658be85f5b1bcf';
const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
const hash=b=>createHash('sha256').update(b).digest('hex');
assert.equal(git('branch','--show-current'),'cg/coastfinish61-20261101');
assert.equal(git('merge-base',base,'HEAD'),base);
const permitted=p=>['src/assettrial/shoreground58.js','src/assettrial/shorecoherence60.js',
  'src/assettrial/coastfinish61.js','src/assettrial/shorematerial56.js'].includes(p)||p.startsWith('tools/coastfinish61');
assert(git('diff','--name-only',base).split('\n').filter(Boolean).every(permitted));
assert(git('ls-files','--others','--exclude-standard').split('\n').filter(Boolean)
  .every(p=>p==='node_modules'||permitted(p)));
for(const p of ['src/main.js','src/world/ocean.js','src/world/map.js','src/world/collision.js',
  'src/dragon/dragon.js','src/dragon/flight.js','src/dragon/anatomy.js'])
  assert.equal(hash(readFileSync(resolve(root,p))),hash(execFileSync('git',['-C',root,'show',base+':'+p])),p);
const dir=resolve(root,'public/shoreground58/coast_land_rocks_03');
const provenance=JSON.parse(readFileSync(resolve(dir,'PROVENANCE.json')));
assert.equal(provenance.license,'CC0-1.0');assert.equal(provenance.cost,0);
assert.deepEqual(Object.keys(provenance.authors),['Rob Tuytel','Rico Cilliers']);
for(const f of provenance.files){
  const b=readFileSync(resolve(dir,f.file));assert.equal(hash(b),f.sha256);assert.equal(b.length,f.bytes);
}
const sandDir=resolve(root,'public/shorematerial56/sand_01'),
  sand=JSON.parse(readFileSync(resolve(sandDir,'PROVENANCE.json')));
assert.equal(sand.license,'CC0-1.0');assert.equal(sand.cost,0);assert.equal(sand.tileMeters,1.5);
for(const f of sand.downloads){
  const b=readFileSync(resolve(sandDir,f.file));assert.equal(hash(b),f.sha256);assert.equal(b.length,f.bytes);
}
const e=JSON.parse(readFileSync(resolve(out,'verified-captures/context.json')));
assert.equal(e.status,'PASS');assert.equal(e.prewarm,false);
assert.deepEqual(e.before,e.after);assert.equal(e.captures.length,6);
const loaded=e.stages.find(s=>s.stage==='loaded').data;
assert.equal(loaded.triangles,1096655);assert.equal(loaded.addedTriangles,1096652);
assert.equal(loaded.seating.rimVertices,2487);assert(loaded.seating.maximumRimGap<=-.119999);
assert.deepEqual(loaded.degenerateTriangles,[934192,934329,960849]);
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
    assert.equal(sha,e.before.sources[i][name],`complete native array ${i} ${name}`);
    arrays.push({source:i,name,sha256:sha});
  }
}
for(const c of e.captures){
  const b=readFileSync(c.file);assert.equal(hash(b),c.sha256);
  assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);
}
for(const name of ['whole','coast','ground']){
  const before=e.captures.find(c=>c.name===name+'-before'),after=e.captures.find(c=>c.name===name+'-after');
  assert.deepEqual(before.state,after.state);
  if(name==='coast')assert.notEqual(before.sha256,after.sha256,'actual visible transition required');
}
for(const [p,sha] of Object.entries(e.sources))assert.equal(hash(readFileSync(resolve(root,p))),sha,p);
const walk=d=>readdirSync(d).flatMap(n=>{
  const p=resolve(d,n);return statSync(p).isDirectory()?walk(p):[p];
});
const dist=walk(resolve(root,'dist'));
assert(!dist.some(p=>/coastfinish61|shoreground58|shorematerial56|sand_01/.test(relative(resolve(root,'dist'),p))));
for(const p of dist.filter(p=>p.endsWith('.js')))
  assert(!/coastfinish61|shoreground58|shorecoherence60|__shoreGround58|coast_land_rocks_03|sand_01/.test(readFileSync(p,'utf8')));
const lifecycle=JSON.parse(readFileSync(resolve(out,'lifecycle-fixed/lifecycle.json')));
assert.equal(lifecycle.status,'PASS');assert.equal(Object.keys(lifecycle.modes).length,9);
const cold=JSON.parse(readFileSync(resolve(out,'coldload/coldload.json')));
assert.equal(cold.safety,'PASS');
assert.equal(cold.cases[2].mode,'release-timeout');
assert.match(cold.cases[2].error,/5000ms/);
assert.match(lifecycle.modes.timeout.error,/15000ms/);
const report={status:'PASS',originals:6,nativeArrays:arrays,productionExcluded:true,
  assetsUnchanged:true,sourceScope:true,lifecycleModes:9,coldCases:3,
  exactScanRegistration:1096652,visualAcceptance:'NOT AWARDED; original negatives remain OPEN'};
writeFileSync(resolve(out,'integrity.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
