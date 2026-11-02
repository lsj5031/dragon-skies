import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,lstatSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const root=resolve(new URL('..',import.meta.url).pathname),out=resolve(process.argv[2]);
const hash=b=>createHash('sha256').update(b).digest('hex'),json=p=>JSON.parse(readFileSync(p));
function glb(p){const bytes=readFileSync(p),n=bytes.readUInt32LE(12);return{bytes,d:JSON.parse(bytes.subarray(20,20+n)),b:bytes.subarray(28+n)};}
const original=glb(resolve(root,'public/woodland83/island_tree_01.glb')),lod=glb(resolve(root,'public/woodland85/island_tree_original_leaves.glb'));
const provenance=json(resolve(root,'public/woodland85/PROVENANCE.json')),sourceRecord=json(resolve(root,'public/woodland83/PROVENANCE.json'));
assert.equal(provenance.license,'CC0-1.0');assert.deepEqual(provenance.files,sourceRecord.files);
assert.deepEqual(provenance.authors,sourceRecord.authors);assert.equal(provenance.source,sourceRecord.source);
assert.equal(hash(original.bytes),provenance.derivative85.sourceSHA256);assert.equal(hash(lod.bytes),provenance.derivative85.sha256);
assert.equal(hash(readFileSync(resolve(root,'public/woodland84/island_tree_realtime.glb'))),provenance.derivative85.branchDerivativeSHA256);
for(const k of ['materials','textures','samplers'])assert.deepEqual(lod.d[k],original.d[k],k);
function view(g,i){const v=g.d.bufferViews[i];return g.b.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);}
function accessor(g,i){return view(g,g.d.accessors[i].bufferView);}
for(let i=0;i<original.d.images.length;i++)assert.deepEqual(view(lod,lod.d.images[i].bufferView),view(original,original.d.images[i].bufferView));
for(const i of [0,1]){
 const op=original.d.meshes[0].primitives[i],lp=lod.d.meshes[0].primitives[i];
 for(const k of Object.keys(op.attributes))assert.deepEqual(accessor(lod,lp.attributes[k]),accessor(original,op.attributes[k]));
 assert.deepEqual(accessor(lod,lp.indices),accessor(original,op.indices));
}
const geometry=[];let triangles=0;
for(const p of lod.d.meshes[0].primitives){
 const a=lod.d.accessors[p.attributes.POSITION],n=lod.d.accessors[p.attributes.NORMAL],uv=lod.d.accessors[p.attributes.TEXCOORD_0];
 assert.equal(a.count,n.count);assert.equal(a.count,uv.count);
 let maxNormalError=0;const normals=accessor(lod,p.attributes.NORMAL);
 for(let i=0;i<n.count;i++){const o=(n.byteOffset??0)+i*12,v=[0,4,8].map(k=>normals.readFloatLE(o+k));assert(v.every(Number.isFinite));maxNormalError=Math.max(maxNormalError,Math.abs(Math.hypot(...v)-1));}
 assert(maxNormalError<1e-4);
 for(const k of ['POSITION','TEXCOORD_0']){const b=accessor(lod,p.attributes[k]);for(let i=0;i<b.length;i+=4)assert(Number.isFinite(b.readFloatLE(i)));}
 const count=lod.d.accessors[p.indices].count;triangles+=count/3;
 const index=accessor(lod,p.indices),type=lod.d.accessors[p.indices].componentType,bytes=type===5125?4:2;
 for(let i=0;i<count;i++)assert((bytes===4?index.readUInt32LE(i*4):index.readUInt16LE(i*2))<a.count);
 geometry.push({material:p.material,triangles:count/3,vertices:a.count,maxNormalError,finitePositionsAndUV:true,bounds:[a.min,a.max]});
}
assert.equal(triangles,1144819);
const report=json(resolve(out,'matched85/captures.json'));assert(report.pass);
const baseline=json('/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261102-1808/B/matched84/captures.json').captures.find(c=>c.name==='whole-before79').asset;
for(const v of ['whole','contact','detail']){
 const source=report.captures.find(c=>c.name===v+'-source');
 for(const variant of ['source','84','85']){
  const c=report.captures.find(c=>c.name===v+'-'+variant);
  assert.deepEqual(c.state,source.state);
  for(const k of ['woodland74','woodland78','woodland79'])assert.deepEqual(c.asset[k],baseline[k],k);
  assert.deepEqual(c.asset.placements.slice(0,-1),baseline.placements);
  assert.equal(c.asset.placements.at(-1).x,14);assert.equal(c.asset.placements.at(-1).z,607);assert.equal(c.asset.placements.at(-1).yaw,1.1);
  assert.equal(c.asset.triangles-baseline.triangles,variant==='source'?1599403:variant==='84'?194787:1144819);
  const b=readFileSync(c.file);assert.equal(hash(b),c.sha256);assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);
 }
}
const owners=new Set(['src/assettrial/canopysource64.js','src/assettrial/canopysource64-entry.js','src/assettrial/canopysource64.html']);
const motion=json(resolve(out,'motion85/motion.json'));assert(motion.pass);assert.equal(motion.frames.length,9);
const oldMotion=json('/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261102-1808/B/motion84-corrected/motion.json');
for(let i=0;i<3;i++){
 const frames=motion.frames.filter(f=>f.i===i);assert.equal(frames.length,3);
 for(const f of frames){
  const b=readFileSync(f.file);assert.equal(hash(b),f.sha256);assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);
  assert.deepEqual(f.state,frames[0].state);
 }
 assert.equal(frames.find(f=>f.variant==='84').sha256,oldMotion.frames[i].sha256);
}
assert.notDeepEqual(motion.frames[0].state.flight,motion.frames.at(-1).state.flight);
const tree=execFileSync('git',['-C',root,'ls-tree','-r','-z','514fa95e651a8df7f7089fd74eb2edd7737e19d4']).toString();
let exact=0;for(const row of tree.split('\0').filter(Boolean)){const[m,p]=row.split('\t');if(owners.has(p))continue;const b=readFileSync(resolve(root,p));assert.equal(createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex'),m.split(' ')[2],p);exact++;}
assert(lstatSync(resolve(root,'node_modules')).isSymbolicLink());
const result={pass:true,triangles,geometry,originalRootAndLeafBuffersExact:true,allOriginalMaterialAndTextureAlphaBytesExact:true,licenseAndSourceRecordsExact:true,allBaseline208TreesAnd240FernsExact:true,oneAddedNativeScaleSmallTree:true,matchedOriginals:9,resumedFlightOriginals:9,allThree84MotionPNGsByteIdenticalToPriorRejectedEvidence:true,baselineFilesOutsideThreeOwnersExact:exact,visualAcceptance:'separate human inspection, not inferred from counts',rootGrassSeamReleaseBlocker:true,colliderMismatchReleaseBlocker:true};
writeFileSync(resolve(out,'integrity85.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
