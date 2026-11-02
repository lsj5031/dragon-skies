import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {massPlacements98,materialName98} from '../src/assettrial/canopysource98-masses.js';
const base=new URL('../public/woodland98/searsia_lucida/',import.meta.url),sha=b=>createHash('sha256').update(b).digest('hex');
const provenance=JSON.parse(readFileSync(new URL('PROVENANCE.json',base))),lod=JSON.parse(readFileSync(new URL('LOD.json',base)));
for(const item of provenance.files){const b=readFileSync(new URL(item.file,base));assert.equal(b.length,item.bytes);assert.equal(sha(b),item.sha256);}
const b=readFileSync(new URL(lod.file,base));assert.equal(sha(b),lod.sha256);
const partition=JSON.parse(readFileSync(new URL('MATERIALS.json',base)));
assert.equal(partition.geometryGLBSHA256,sha(b));
assert.equal(partition.sourceBlendSHA256,provenance.files.find(f=>f.file.endsWith('.blend')).sha256);
const j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString()),variants=[];
for(const node of j.nodes.filter(n=>n.mesh!==undefined)){
 const mesh=j.meshes[node.mesh],triangles=mesh.primitives.reduce((n,p)=>n+j.accessors[p.indices].count/3,0);
 assert.equal(triangles,lod.records.find(r=>r.name===node.name).triangles);
 assert(mesh.primitives.every(p=>p.attributes.NORMAL!==undefined&&p.attributes.TEXCOORD_0!==undefined));
 mesh.primitives.forEach((p,i)=>assert.equal(materialName98(partition,node.name,i,j.accessors[p.indices].count/3),i?'searsia_lucida_leaves':'searsia_lucida'));
 variants.push({name:node.name,triangles,primitives:mesh.primitives.length,rotation:node.rotation,scale:node.scale});
}
assert.equal(variants.length,7);const p=massPlacements98();assert.equal(p.length,192);assert.deepEqual(p,massPlacements98());
assert.equal(new Set(p.map(p=>p.cluster)).size,48);assert.equal(new Set(p.map(p=>p.variant)).size,5);
assert(p.every(p=>p.x>=-170&&p.x<=100&&p.z>=390&&p.z<=650));
const added=p.reduce((n,p)=>n+variants.find(v=>v.name===`searsia_lucida_${'abcde'[p.variant]}_LOD2`).triangles,0);assert(added<8721280);
assert.throws(()=>materialName98(partition,'unknown',0,1));
assert.throws(()=>materialName98(partition,'searsia_lucida_a_LOD2',0,1));
const tampered=structuredClone(partition);tampered.variants.searsia_lucida_a_LOD2.primitives[0].exportTrianglePositionSHA256='wrong';
assert.throws(()=>materialName98(tampered,'searsia_lucida_a_LOD2',0,42864));
const alphaTriangles=p.reduce((n,p)=>n+partition.variants[`searsia_lucida_${'abcde'[p.variant]}_LOD2`].primitives[1].triangles,0);
const alphaSurfaceAreaSquareMeters=p.reduce((n,p)=>n+partition.variants[`searsia_lucida_${'abcde'[p.variant]}_LOD2`].primitives[1].surfaceAreaSquareMeters,0);
console.log(JSON.stringify({pass:true,sourceFiles:7,authorLOD2ExactTriangleCounts:true,sourceMaterialPartitionsExact:true,rejectsInvalidPartition:true,derivedSHA256:lod.sha256,variants,plants:p.length,clusters:48,addedTriangles:added,triangleDeltaFrom97:added-8721280,alphaTriangles,alphaSurfaceAreaSquareMeters,wholeAtlasMeanAlpha:partition.wholeAtlasMeanAlpha,alphaLimitation:partition.alphaLimitation}));
