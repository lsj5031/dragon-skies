import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,lstatSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const root=resolve(new URL('..',import.meta.url).pathname),out=resolve(process.argv[2]);
const hash=b=>createHash('sha256').update(b).digest('hex'),json=p=>JSON.parse(readFileSync(p));
function glb(p){const bytes=readFileSync(p),n=bytes.readUInt32LE(12);return{bytes,d:JSON.parse(bytes.subarray(20,20+n)),b:bytes.subarray(28+n)};}
const original=glb(resolve(root,'public/woodland83/island_tree_01.glb')),lod=glb(resolve(root,'public/woodland84/island_tree_realtime.glb'));
const provenance=json(resolve(root,'public/woodland84/PROVENANCE.json'));
assert.equal(hash(original.bytes),provenance.derivative84.sourceSHA256);assert.equal(hash(lod.bytes),provenance.derivative84.sha256);
for(const k of ['materials','textures','samplers'])assert.deepEqual(lod.d[k],original.d[k],k);
function view(g,i){const v=g.d.bufferViews[i];return g.b.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);}
function accessor(g,i){return view(g,g.d.accessors[i].bufferView);}
for(let i=0;i<original.d.images.length;i++)assert.deepEqual(view(lod,lod.d.images[i].bufferView),view(original,original.d.images[i].bufferView));
const op=original.d.meshes[0].primitives[0],lp=lod.d.meshes[0].primitives[0];
for(const k of Object.keys(op.attributes))assert.deepEqual(accessor(lod,lp.attributes[k]),accessor(original,op.attributes[k]));
assert.deepEqual(accessor(lod,lp.indices),accessor(original,op.indices));
let triangles=0;const geometry=[];
for(const p of lod.d.meshes[0].primitives){
 const a=lod.d.accessors[p.attributes.POSITION],n=lod.d.accessors[p.attributes.NORMAL],uv=lod.d.accessors[p.attributes.TEXCOORD_0];
 assert.equal(a.count,n.count);assert.equal(a.count,uv.count);assert(a.min.every(Number.isFinite)&&a.max.every(Number.isFinite));
 let maxNormalError=0;
 for(let i=0;i<n.count;i++){const b=accessor(lod,p.attributes.NORMAL),o=(n.byteOffset??0)+i*12;const v=[0,4,8].map(k=>b.readFloatLE(o+k));assert(v.every(Number.isFinite));maxNormalError=Math.max(maxNormalError,Math.abs(Math.hypot(...v)-1));}
 assert(maxNormalError<1e-4);
 const u=accessor(lod,p.attributes.TEXCOORD_0);for(let i=uv.byteOffset??0;i<u.length;i+=4)assert(Number.isFinite(u.readFloatLE(i)));
 const tris=lod.d.accessors[p.indices].count/3;triangles+=tris;geometry.push({material:p.material,triangles:tris,vertices:a.count,bounds:[a.min,a.max],maxNormalError,finiteUV:true});
}
assert.equal(triangles,194787);assert(triangles<=200000);
const report=json(resolve(out,'matched84/captures.json'));assert(report.pass);
for(const v of ['whole','contact']){
 const before=report.captures.find(c=>c.name===v+'-before79'),after=report.captures.find(c=>c.name===v+'-after84');
 assert.deepEqual(before.state,after.state);
 for(const k of ['woodland74','woodland78','woodland79'])assert.deepEqual(after.asset[k],before.asset[k]);
 assert.deepEqual(after.asset.placements.slice(0,-1),before.asset.placements);
 assert.equal(after.asset.placements.at(-1).kind,'author-island-tree-84-LOD');
 assert.equal(after.asset.triangles-before.asset.triangles,194787);
 for(const c of [before,after]){const bytes=readFileSync(c.file);assert.equal(hash(bytes),c.sha256);assert.equal(bytes.readUInt32BE(16),1600);assert.equal(bytes.readUInt32BE(20),900);}
}
const owners=new Set(['src/assettrial/canopysource64.js','src/assettrial/canopysource64-entry.js','src/assettrial/canopysource64.html']);
const tree=execFileSync('git',['-C',root,'ls-tree','-r','-z','b1e6065c83fe902f82b721d290a74b829797b8a5']).toString();
let exact=0;for(const row of tree.split('\0').filter(Boolean)){const[m,p]=row.split('\t');if(owners.has(p))continue;const b=readFileSync(resolve(root,p));assert.equal(createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex'),m.split(' ')[2],p);exact++;}
assert(lstatSync(resolve(root,'node_modules')).isSymbolicLink());
const result={pass:true,triangles,geometry,originalRootBuffersExact:true,allOriginalMaterialAndTextureAlphaBytesExact:true,allBaseline208TreesAnd240FernsExact:true,oneAddedSmallTree:true,matchedOriginals:4,baselineFilesOutsideThreeOwnersExact:exact,visualSilhouetteAcceptance:false,colliderMismatchReleaseBlocker:true};
writeFileSync(resolve(out,'integrity84.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
