import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,statSync,lstatSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import * as THREE from 'three';
import {partitionNative78} from '../src/assettrial/canopysource78-cull.js';
const root=resolve(import.meta.dirname,'..'),out=resolve(process.argv[2]),checks=[],sha=b=>createHash('sha256').update(b).digest('hex');
const b=readFileSync(resolve(root,'public/woodlandlod69/fir_b_author_lod2.glb')),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(28+n);
const prior=JSON.parse(readFileSync(resolve(out,'../../parent-20261102-1438/B/corrected-matched/captures.json'))),asset=prior.captures.find(c=>c.name==='whole-candidate77').asset;
const group=new THREE.Group(),resources=new Set(),state={woodland74:asset.woodland74},original=[];
for(const [k,p] of j.meshes[0].primitives.entries()){
 const a=j.accessors[p.attributes.POSITION],v=j.bufferViews[a.bufferView],data=new Float32Array(a.count*3);
 assert(!v.byteStride&&!a.sparse);for(let i=0;i<data.length;i++)data[i]=bin.readFloatLE((v.byteOffset??0)+(a.byteOffset??0)+i*4);
 const geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(data,3));
 geometry.computeBoundingSphere();geometry.userData.triangles=j.accessors[p.indices].count/3;
 const material=new THREE.MeshStandardMaterial(),batch=new THREE.InstancedMesh(geometry,material,200);
 batch.name='woodland69-shared-author-'+k;
 asset.woodland74.actors.forEach((a,i)=>batch.setMatrixAt(i,new THREE.Matrix4().fromArray(a.native)));
 batch.computeBoundingSphere();resources.add(batch);group.add(batch);original.push({batch,matrices:Array.from(batch.instanceMatrix.array),disposed:0});
 batch.addEventListener('dispose',()=>original[k].disposed++);
}
partitionNative78({group,resources,state});
const m=new THREE.Matrix4(),sphere=new THREE.Sphere();let instances=0,bytes=0;
for(const batch of group.children){
 const info=batch.userData.native78,source=original[info.source];assert.equal(batch.geometry,source.batch.geometry);assert.equal(batch.material,source.batch.material);
 for(const [i,id] of info.indices.entries()){
  batch.getMatrixAt(i,m);assert.deepEqual(m.elements,source.matrices.slice(id*16,id*16+16));
  sphere.copy(batch.geometry.boundingSphere).applyMatrix4(m);
  assert(sphere.center.distanceTo(batch.boundingSphere.center)+sphere.radius<=batch.boundingSphere.radius+1e-7);
 }
 instances+=batch.count;bytes+=batch.instanceMatrix.array.byteLength;
}
assert.equal(instances,800);assert.equal(bytes,51200);assert(original.every(o=>o.disposed===1&&!resources.has(o.batch)));
checks.push('all800primitive instances preserve exact float32 matrices and shared source geometry/materials;200actors,51200matrix bytes');
checks.push('every transformed source sphere enclosed by its standard cell sphere; original four instance resources disposed once and unregistered');
let cameras=0,falseCulls=0;
const travel=JSON.parse(readFileSync(resolve(out,'../../parent-20261102-1438/B/travel/travel.json')));
for(const c of travel.captures){
 const camera=new THREE.PerspectiveCamera(50,1600/900,.1,3000);
 // Use the exact whole projection from the completed capture, not a new lens.
 camera.projectionMatrix.fromArray(prior.captures[0].state.camera[2]);camera.position.fromArray(c.state.camera[0]);camera.quaternion.fromArray(c.state.camera[1]);camera.updateMatrixWorld(true);
 const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 for(const batch of group.children)for(let i=0;i<batch.count;i++){
  batch.getMatrixAt(i,m);sphere.copy(batch.geometry.boundingSphere).applyMatrix4(m);
  if(frustum.intersectsSphere(sphere)&&!frustum.intersectsSphere(batch.boundingSphere))falseCulls++;
 }cameras++;
}
assert.equal(falseCulls,0);checks.push('zero camera-intersecting actor bounds falsely culled at eight recorded77route cameras (CPU reuse, not a new actual route)');
const protectedOwners=new Set(['src/assettrial/canopysource64.js','src/assettrial/canopysource64-woodland.js','src/assettrial/canopysource64-entry.js','src/assettrial/canopysource64.html']);let preserved=0;
for(const row of execFileSync('git',['-C',root,'ls-tree','-r','1ad07266145ea3c6b396ea023fe4426483af23d5'],{encoding:'utf8'}).trim().split('\n')){
 const [meta,path]=row.split('\t');if(protectedOwners.has(path))continue;const bytes=readFileSync(resolve(root,path));
 assert.equal(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'),meta.split(' ')[2],path);preserved++;
}
checks.push('all baseline tracked files outside four trial owners byte-identical, including74–77floor/source/assets/gameplay');
const start=JSON.parse(readFileSync(resolve(out,'active.json'))).started_at;
const report={pass:true,checks,preserved,cameras,falseCulls,partialResultWrittenSeconds:statSync(resolve(out,'result.md')).mtimeMs/1000-start,
 nodeModulesSymlink:lstatSync(resolve(root,'node_modules')).isSymbolicLink(),nativeLOD2:{sha256:sha(b),bytes:b.length,trianglesPerTree:54927,primitiveTriangles:j.meshes[0].primitives.map(p=>({material:j.materials[p.material].name,triangles:j.accessors[p.indices].count/3})),runtimeSourceGeometryBytes:[...new Set(j.meshes[0].primitives.flatMap(p=>[p.indices,...Object.values(p.attributes)]).map(a=>j.accessors[a].bufferView))].reduce((s,i)=>s+j.bufferViews[i].byteLength,0)},partition:state.woodland78,limits:'CPU topology/bounds proof, not rendered savings, actual motion or native GPU/FPS proof'};
writeFileSync(resolve(out,'cpu.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
for(const o of resources)o.dispose();for(const o of original){o.batch.geometry.dispose();o.batch.material.dispose();}
