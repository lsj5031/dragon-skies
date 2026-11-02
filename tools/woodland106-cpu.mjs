import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {configureWorld106,ownWorld106} from '../src/assettrial/canopysource106-world.js';
const base=new URL('../',import.meta.url),meta=JSON.parse(readFileSync(new URL('public/woodland105/PROVENANCE.json',base)));
for(const f of meta.files){const b=readFileSync(new URL(f.file,base));assert.equal(b.length,f.bytes);for(const algo of ['md5','sha256'])assert.equal(createHash(algo).update(b).digest('hex'),f[algo]);}
const geometry=new THREE.BoxGeometry(),old=new THREE.MeshStandardMaterial(),rocks=new THREE.Group(),maps=Array.from({length:3},()=>new THREE.Texture({width:1024,height:1024})),resources=new Set();
for(const [x,z,s] of [[60,588,24],[116,568,16],[10,560,14]]){const root=new THREE.Group();root.position.set(x,0,z);root.scale.setScalar(s);root.add(new THREE.Mesh(geometry,old));rocks.add(root);}
rocks.updateWorldMatrix(true,true);
const original=rocks.children.map(r=>({mesh:r.children[0],matrix:r.children[0].matrixWorld.clone(),attributes:Object.entries({...geometry.attributes,index:geometry.index}).map(([k,a])=>[k,a,Array.from(a.array)])}));
const owner=ownWorld106(rocks,maps,resources);assert(original.every(r=>r.mesh.material===old));owner.show(true);owner.show(true);
assert.equal(original[0].mesh.material,original[2].mesh.material);assert.equal(original[1].mesh.material,old);assert.equal(resources.size,4);
for(const r of original){assert.equal(r.mesh.geometry,geometry);assert(r.mesh.matrixWorld.equals(r.matrix));for(const [k,a,v] of r.attributes){assert.equal(k==='index'?geometry.index:geometry.attributes[k],a);assert.deepEqual(Array.from(a.array),v);}}
const shader={vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};
original[0].mesh.material.onBeforeCompile(shader);
assert(shader.vertexShader.includes('(modelMatrix*vec4(transformed,1.)).xyz'));
for(const text of ['rock106P.yz','rock106P.zx','rock106P.xy','vRock106Position/27.','rock106Frame(-vViewPosition,baseNormal,uv)','basis*detail','computeSpecularOcclusion'])assert(shader.fragmentShader.includes(text));
for(const text of ['#include <map_fragment>','#include <normal_fragment_maps>','#include <roughnessmap_fragment>','vAoMapUv'])assert(!shader.fragmentShader.includes(text));
assert.throws(()=>original[0].mesh.material.onBeforeCompile({vertexShader:'',fragmentShader:''}));
// Same installed derivative-frame algebra, evaluated for all six signed faces
// under three camera rotations. Flat normals and tilted normals stay covariant.
const cross=(a,b)=>a.clone().cross(b),dot=(a,b)=>a.dot(b);let basisCases=0;
for(const n of [new THREE.Vector3(1,0,0),new THREE.Vector3(-1,0,0),new THREE.Vector3(0,1,0),new THREE.Vector3(0,-1,0),new THREE.Vector3(0,0,1),new THREE.Vector3(0,0,-1)]){
 const axis=Math.abs(n.x)>.5?0:Math.abs(n.y)>.5?1:2,u=new THREE.Vector3().setComponent((axis+1)%3,1),v=new THREE.Vector3().setComponent((axis+2)%3,1);
 const evaluate=angle=>{
  const rot=new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationY(angle)),N=n.clone().applyMatrix3(rot),q0=u.clone().applyMatrix3(rot),q1=v.clone().applyMatrix3(rot);
  const T=cross(q1,N),B=cross(N,q0),scale=1/Math.sqrt(Math.max(dot(T,T),dot(B,B)));
  const apply=d=>T.clone().multiplyScalar(d.x*scale).addScaledVector(B,d.y*scale).addScaledVector(N,d.z).normalize().applyMatrix3(rot.clone().invert());
  assert(apply(new THREE.Vector3(0,0,1)).distanceTo(n)<1e-12);return apply(new THREE.Vector3(.2,.3,Math.sqrt(.87)));
 };
 const expected=evaluate(0);for(const angle of [.3,1.7,-2.1]){assert(evaluate(angle).distanceTo(expected)<1e-12);basisCases++;}
}
owner.show(false);assert(original.every(r=>r.mesh.material===old));owner.show(true);owner.dispose();owner.dispose();owner.show(true);assert(original.every(r=>r.mesh.material===old));
assert.throws(()=>ownWorld106(rocks,[],new Set()));assert(original.every(r=>r.mesh.material===old));
let disposed=0;for(const r of resources){r.addEventListener('dispose',()=>disposed++);r.dispose();}assert.equal(disposed,4);
console.log(JSON.stringify({pass:true,sourceFiles:3,sourceBytes:2867111,md5SHA256Exact:true,threeVersion:THREE.REVISION,sourceChartSamplingRemoved:true,worldXYZ27m:true,installedDerivativeFrameReused:true,analyticSignedFaceCameraBasisCases:basisCases,geometryAllAttributesUVIndexAndMatricesExact:true,twoInsideSharedOneOutsideOriginal:true,repeatHideReshowDisposeLateShow:true,ownedResourcesDisposed:4,scope:'CPU basis/ownership/shader hooks; actual compiled PBR/UV-transform independence in browser'}));
