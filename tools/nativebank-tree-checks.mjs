import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import * as THREE from 'three';
import {createNativeBankTrees} from '../src/assettrial/nativebank-trees.js';
import {BANK_TRANSLATION,BANK_CENTER,BANK_RADIUS} from '../src/assettrial/nativebank-terrain.js';
import {createCollision} from '../src/world/collision.js';
const [sliceFile,baseFile,manifestFile,output]=process.argv.slice(2);
function glb(file){
 const bytes=readFileSync(file),length=bytes.readUInt32LE(12),json=JSON.parse(bytes.subarray(20,20+length)),bin=28+length,parents=new Map(),materials=new Map(),geometries=new Map();
 json.nodes.forEach((n,i)=>(n.children??[]).forEach(c=>parents.set(c,i)));
 const local=n=>n.matrix?new THREE.Matrix4().fromArray(n.matrix):new THREE.Matrix4().compose(new THREE.Vector3().fromArray(n.translation??[0,0,0]),new THREE.Quaternion().fromArray(n.rotation??[0,0,0,1]),new THREE.Vector3().fromArray(n.scale??[1,1,1]));
 function world(i){return parents.has(i)?world(parents.get(i)).multiply(local(json.nodes[i])):local(json.nodes[i]);}
 function attribute(i){const a=json.accessors[i],v=json.bufferViews[a.bufferView],size={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],Type={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}[a.componentType],offset=bin+(v.byteOffset??0)+(a.byteOffset??0);assert(!a.sparse&&(!v.byteStride||v.byteStride===size*Type.BYTES_PER_ELEMENT));const data=bytes.buffer.slice(bytes.byteOffset+offset,bytes.byteOffset+offset+a.count*size*Type.BYTES_PER_ELEMENT);return new THREE.BufferAttribute(new Type(data),size,a.normalized??false);}
 function material(i){if(!materials.has(i)){const m=json.materials[i],p=m.pbrMetallicRoughness??{},result=new THREE.MeshPhysicalMaterial({name:m.name,side:m.doubleSided?THREE.DoubleSide:THREE.FrontSide,transparent:m.alphaMode==='BLEND',depthWrite:m.alphaMode!=='BLEND',roughness:p.roughnessFactor??1,metalness:p.metallicFactor??1});if(p.baseColorTexture){result.map=new THREE.Texture();result.map.colorSpace=THREE.SRGBColorSpace;}if(m.normalTexture)result.normalMap=new THREE.Texture();if(p.metallicRoughnessTexture)result.roughnessMap=new THREE.Texture();materials.set(i,result);}return materials.get(i);}
 function primitive(p){const key=JSON.stringify(p);if(!geometries.has(key)){const g=new THREE.BufferGeometry();for(const [k,i] of Object.entries(p.attributes)){const name={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',TEXCOORD_1:'uv1',COLOR_0:'color',TANGENT:'tangent'}[k];if(name)g.setAttribute(name,attribute(i));}g.setIndex(attribute(p.indices));geometries.set(key,g);}return new THREE.Mesh(geometries.get(key),material(p.material));}
 function node(i,top=true){const n=json.nodes[i],o=new THREE.Group();o.name=n.name??'';o.matrixAutoUpdate=false;o.matrix.copy(top?world(i):local(n));if(n.mesh!==undefined)for(const p of json.meshes[n.mesh].primitives)o.add(primitive(p));for(const child of n.children??[])o.add(node(child,false));return o;}
 return {json,node,materials,geometries};
}
const manifest=JSON.parse(readFileSync(manifestFile)),radius=manifest.radius??BANK_RADIUS,grove=radius!==BANK_RADIUS,source=glb(sliceFile),base=glb(baseFile),rows=manifest.rows.filter(r=>Math.hypot(r.matrixBlender[0][3]+BANK_TRANSLATION[0]-BANK_CENTER[0],-r.matrixBlender[1][3]+BANK_TRANSLATION[2]-BANK_CENTER[1])<=radius),asset=new THREE.Group(),terrain=base.node(base.json.nodes.findIndex(n=>n.name==='terrain_main'));
terrain.position.fromArray(BANK_TRANSLATION);terrain.matrix.premultiply(new THREE.Matrix4().makeTranslation(...BANK_TRANSLATION));terrain.updateMatrixWorld(true);
for(const r of rows.filter(r=>r.family.endsWith('Tree')))asset.add(source.node(source.json.nodes.findIndex(n=>n.name===r.object)));
asset.updateMatrixWorld(true);const originals=new Map();asset.traverse(o=>{if(o.isMesh)originals.set(o,{geometry:o.geometry,position:o.geometry.attributes.position.array.slice(),matrix:o.matrixWorld.toArray(),color:o.material.color.toArray(),roughness:o.material.roughness,map:o.material.map});});
const owned=[],trees=createNativeBankTrees({asset,rows,terrain,own:r=>owned.push(r),radius});trees.root.updateWorldMatrix(true,true);
if(grove){const treeRows=rows.filter(r=>r.family.endsWith('Tree'));assert.equal(trees.report.sourceActors,treeRows.length);assert.equal(trees.report.uniqueTrees,treeRows.length);assert.equal(trees.report.duplicates.length,0);assert.equal(trees.report.renderTriangles,treeRows.reduce((n,r)=>n+r.triangles,0));assert(treeRows.some(r=>r.renderSource==='pine_04'&&r.triangles===6689675));assert(trees.trunks.some(o=>o.material.name==='pine_trunk_04'));for(const o of trees.trunks){const b=new THREE.Box3().setFromObject(o);assert(b.min.x>=BANK_CENTER[0]-radius-4&&b.max.x<=BANK_CENTER[0]+radius+4&&b.min.z>=BANK_CENTER[1]-radius-4&&b.max.z<=BANK_CENTER[1]+radius+4,'Visible wood must fit the authorized outer footprint');}}
else{assert.equal(trees.report.sourceActors,8);assert.equal(trees.report.uniqueTrees,5);assert.equal(trees.report.duplicates.length,3);assert.equal(trees.report.renderTriangles,3310172);assert.equal(trees.report.woodTriangles,24326);}assert(trees.report.maxGroundingError<2e-6);
for(const [o,r] of originals){assert.strictEqual(o.geometry,r.geometry);assert.deepEqual(o.geometry.attributes.position.array,r.position);assert.deepEqual(o.matrixWorld.toArray(),r.matrix);assert.deepEqual(o.material.color.toArray(),r.color);assert.equal(o.material.roughness,r.roughness);assert.strictEqual(o.material.map,r.map);}
assert(grove?trees.trunks.length>=trees.report.uniqueTrees:trees.trunks.length===5);for(const o of trees.trunks)assert(!o.isInstancedMesh&&!o.material.transparent&&!o.material.alphaHash);
for(const tree of trees.root.children){const sourceTree=asset.getObjectByName(tree.name),expected=new THREE.Matrix4().makeTranslation(...BANK_TRANSLATION).multiply(sourceTree.matrixWorld);assert.deepEqual(tree.matrixWorld.toArray(),expected.toArray());}
for(const o of trees.foliage){assert(o.material.alphaHash&&!o.material.transparent&&o.material.depthWrite);assert.strictEqual(o.customDepthMaterial.map,o.material.map);assert(o.customDepthMaterial.alphaHash);assert(!trees.trunks.includes(o));}
const collision=createCollision({sources:trees.trunks}),v=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();assert.equal(collision.triCount,trees.report.woodTriangles);
let fitSamples=0,maxFitError=0,positiveContacts=0,negativeSamples=0,negativePaths=0;
function centres(mesh,step,visit){const g=mesh.geometry,p=g.attributes.position,ix=g.index;for(let i=0;i<ix.count;i+=3*step){a.fromBufferAttribute(p,ix.getX(i)).applyMatrix4(mesh.matrixWorld);b.fromBufferAttribute(p,ix.getX(i+1)).applyMatrix4(mesh.matrixWorld);c.fromBufferAttribute(p,ix.getX(i+2)).applyMatrix4(mesh.matrixWorld);v.copy(a).add(b).add(c).multiplyScalar(1/3);visit(v.clone());}}
for(const mesh of trees.trunks){let checked=false;centres(mesh,113,p=>{const d=collision.nearest(p,.001);assert(d>=0&&d<1e-8);maxFitError=Math.max(maxFitError,d);fitSamples++;if(!checked){const q=p.clone();collision.projectSphere(q,.04);assert(q.distanceTo(p)>.035);positiveContacts++;checked=true;}});}
for(const mesh of trees.foliage)centres(mesh,Math.ceil(mesh.geometry.index.count/3/30),p=>{
 if(collision.nearest(p,.12)>=0||collision.insideAbove(p))return;
 const q=p.clone();collision.projectSphere(q,.04);assert(q.distanceTo(p)<1e-8);negativeSamples++;
 if(collision.nearest(p,.2)>=0)return;
 for(let j=0;j<=10;j++){const start=p.clone().add(new THREE.Vector3((j/10-.5)*.2,0,0)),q=start.clone();collision.projectSphere(q,.04);assert(q.distanceTo(start)<1e-8);}negativePaths++;
});
assert(fitSamples>200&&positiveContacts===trees.trunks.length&&negativeSamples>20&&negativePaths>10,JSON.stringify({fitSamples,positiveContacts,negativeSamples,negativePaths}));
const report={pass:true,checks:11,maximumSourceMatrixDelta:0,sourceSHA256:manifest.sha256,license:manifest.licenseID,trees:trees.report,collision:{triangles:collision.triCount,fitSamples,maxFitError,positiveContacts,negativeSamples,negativePaths},materials:{ownedDepths:owned.length,policy:'existing alphaHash game transport, matching depth; original RGB/PBR/maps/color spaces untouched'},meaning:'source geometry/matrix/collision tests, not full-rig or native GPU safety'};
writeFileSync(output,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
