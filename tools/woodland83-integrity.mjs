import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,lstatSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const root=resolve(new URL('..',import.meta.url).pathname),out=resolve(process.argv[2]);
const source=resolve(out,'acquired/island_tree_01'),asset=resolve(root,'public/woodland83');
const json=p=>JSON.parse(readFileSync(p)),hash=b=>createHash('sha256').update(b).digest('hex');
const original=json(resolve(source,'island_tree_01_1k.gltf'));
const provenance=json(resolve(asset,'PROVENANCE.json'));
for(const f of provenance.files){const b=readFileSync(resolve(source,f.file));assert.equal(b.length,f.bytes);assert.equal(hash(b),f.sha256);assert.equal(createHash('md5').update(b).digest('hex'),f.upstreamMD5);}
const glb=readFileSync(resolve(asset,'island_tree_01.glb'));
assert.equal(glb.readUInt32LE(0),0x46546c67);assert.equal(glb.readUInt32LE(8),glb.length);
assert.equal(hash(glb),provenance.derivative.sha256);
const len=glb.readUInt32LE(12),packed=JSON.parse(glb.subarray(20,20+len).toString());
const binary=glb.subarray(28+len),originalBin=readFileSync(resolve(source,'island_tree_01.bin'));
assert.deepEqual(binary.subarray(0,originalBin.length),originalBin);
for(const k of ['accessors','meshes','nodes','scenes','materials'])assert.deepEqual(packed[k],original[k],k);
assert.deepEqual(packed.bufferViews.slice(0,original.bufferViews.length),original.bufferViews);
for(let i=0;i<original.images.length;i++){if(i===4)continue;const v=packed.bufferViews[packed.images[i].bufferView];assert.deepEqual(binary.subarray(v.byteOffset,v.byteOffset+v.byteLength),readFileSync(resolve(source,original.images[i].uri)));}
assert.equal(provenance.derivative.triangles,1599403);
const captures=json(resolve(out,'matched83-corrected/captures.json'));assert(captures.pass);
for(const view of ['whole','contact']){
 const before=captures.captures.find(c=>c.name===view+'-before79'),after=captures.captures.find(c=>c.name===view+'-after83');
 assert.deepEqual(before.state,after.state);
 for(const k of ['woodland74','woodland78','woodland79'])assert.deepEqual(before.asset[k],after.asset[k],k);
 const b=before.asset.placements,a=after.asset.placements;
 assert.equal(a.length,b.length);let changed=0;
 for(let i=0;i<a.length;i++){if(JSON.stringify(a[i])===JSON.stringify(b[i]))continue;changed++;assert.equal(a[i].kind,'author-island-tree-01-LOD0');for(const k of ['x','z','y','yaw'])assert.equal(a[i][k],b[i][k]);}
 assert.equal(changed,1);assert.equal(after.asset.triangles-before.asset.triangles,1470939);
 for(const c of [before,after]){const bytes=readFileSync(c.file);assert.equal(hash(bytes),c.sha256);assert.equal(bytes.readUInt32BE(16),1600);assert.equal(bytes.readUInt32BE(20),900);}
}
const owners=new Set(['src/assettrial/canopysource64.js','src/assettrial/canopysource64-entry.js','src/assettrial/canopysource64.html','src/assettrial/canopysource76-pockets.js','src/assettrial/canopysource79-floor.js']);
const tree=execFileSync('git',['-C',root,'ls-tree','-r','-z','b2d8a78e22d49690ff39dd307bd0840476097c21']).toString();
let exact=0;for(const row of tree.split('\0').filter(Boolean)){const [meta,path]=row.split('\t');if(owners.has(path))continue;const b=readFileSync(resolve(root,path)),sha=createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');assert.equal(sha,meta.split(' ')[2],path);exact++;}
assert(lstatSync(resolve(root,'node_modules')).isSymbolicLink());
const result={pass:true,officialFilesVerified:provenance.files.length,glbGeometryByteIdentical:true,allOriginalAccessorsNormalsUVIndicesUnchanged:true,eightOtherPBRImagesByteIdentical:true,matchedOriginals:4,exactUnchangedNearAndFernActors:true,native200CellsAndFloor79Exact:true,onlyOneNearActorChanged:true,baselineFilesOutsideFiveOwnersExact:exact,nodeModulesSymlinkPreserved:true};
writeFileSync(resolve(out,'integrity83.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
