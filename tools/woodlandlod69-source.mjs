import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
// Keep the original 68/LOD1 source and hash gate intact.
await import('./canopycoherence65-source.mjs');
const root=resolve(import.meta.dirname,'..'),out=resolve(process.argv[2]);
const sha=b=>createHash('sha256').update(b).digest('hex');
const original=JSON.parse(readFileSync(resolve(root,'public/canopysource64/PROVENANCE.json')));
const derivative=JSON.parse(readFileSync(resolve(root,'public/woodlandlod69/correspondence.json')));
const correspondence=JSON.parse(readFileSync(resolve(out,'roundtrip-correspondence.json')));
assert(correspondence.pass_);assert.equal(correspondence.originalSourceSHA256,original.files[0].sha256);
assert.deepEqual(correspondence.triangles,derivative.triangles);
assert.equal(derivative.object,'fir_tree_01_b_LOD2');assert.equal(derivative.total,54927);
function inspect(path){
 const bytes=readFileSync(path),n=bytes.readUInt32LE(12);
 const json=JSON.parse(bytes.subarray(20,20+n)),bin=bytes.subarray(28+n);
 const image=index=>{const v=json.bufferViews[json.images[json.textures[index].source].bufferView];return sha(bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength));};
 const materials=Object.fromEntries(json.materials.map(m=>[m.name,{
  diffuse:image(m.pbrMetallicRoughness.baseColorTexture.index),
  normal:image(m.normalTexture.index),roughness:image(m.pbrMetallicRoughness.metallicRoughnessTexture.index),
  alphaMode:m.alphaMode,doubleSided:m.doubleSided,metallic:m.pbrMetallicRoughness.metallicFactor
 }]));
 let triangles=0;const geometryViews=new Set();
 for(const p of json.meshes[0].primitives){
  triangles+=json.accessors[p.indices].count/3;
  for(const a of [p.indices,...Object.values(p.attributes)])geometryViews.add(json.accessors[a].bufferView);
 }
 return {sha256:sha(bytes),bytes:bytes.length,triangles,materials,
  geometryBytes:[...geometryViews].reduce((s,i)=>s+json.bufferViews[i].byteLength,0)};
}
const full=inspect(resolve(root,'public/canopysource64/fir_b_author_lod1.glb'));
const native=inspect(resolve(root,'public/woodlandlod69/fir_b_author_lod2.glb'));
assert.equal(native.sha256,derivative.sha256);assert.equal(native.triangles,derivative.total);
assert.deepEqual(native.materials,full.materials,'same embedded author diffuse/alpha/normal/roughness bytes and PBR actors');
const provenance={asset:original.asset,authors:original.authors,source:original.source,
 license:original.license,rights:original.rights,licenseURL:original.licenseURL,
 acquisition:'Existing acquired original Blend and 18 PNG dependencies reused; no new asset download or generated canopy',
 originalFiles:original.files,textureFiles:original.textureFiles,derivative,correspondence,
 materialCorrespondence:native.materials,
 tool:original.tool,adaptation:original.derivative.adaptation,
 assembly:'40 unchanged source68 placements/yaws and native heights; native B LOD2 middle/far background, eight near native B LOD1 unchanged; fixed detail, no switching',
 research:'Tinyfish fetch content get official source/license; installed Three.js 0.180 LOD and InstancedMesh source inspected. Public docs fragment fetch resolved to generic Raycaster index, not relied upon.'};
writeFileSync(resolve(root,'public/woodlandlod69/PROVENANCE.json'),JSON.stringify(provenance,null,2)+'\n');
writeFileSync(resolve(out,'native-source-verified.json'),JSON.stringify({pass:true,full,native,
 background:{before:40*full.triangles,after:40*native.triangles,saved:40*(full.triangles-native.triangles)},
 limits:'Triangle reduction only. Separate native asset adds geometry and embedded maps; no GPU/FPS or memory-saving claim.',
 correspondence},null,2));
console.log(JSON.stringify({pass:true,full,native}));
