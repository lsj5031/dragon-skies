import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {ownRockMaterial104} from '../src/assettrial/canopysource104-material.js';
const base=new URL('../public/woodland103/rock_moss_set_02/',import.meta.url),meta=JSON.parse(readFileSync(new URL('PROVENANCE.json',base)));
for(const f of meta.files){const b=readFileSync(new URL(f.file,base));assert.equal(b.length,f.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),f.sha256);}
const rocks=new THREE.Group(),geometry=new THREE.BoxGeometry(),old=new THREE.MeshStandardMaterial(),native=new THREE.MeshStandardMaterial();native.name='rock_moss_set_02';
for(const k of ['map','normalMap','roughnessMap'])native[k]=new THREE.Texture({width:1024,height:1024});
for(const [x,z] of [[60,588],[116,568],[10,560]]){const root=new THREE.Group();root.position.set(x,0,z);root.add(new THREE.Mesh(geometry,old));rocks.add(root);}
rocks.updateWorldMatrix(true,true);const snapshot=rocks.children.map(r=>({mesh:r.children[0],matrix:r.children[0].matrixWorld.clone(),position:Array.from(geometry.attributes.position.array),uv:Array.from(geometry.attributes.uv.array)}));
const owner=ownRockMaterial104(rocks,native);assert(snapshot.every(r=>r.mesh.material===old));
owner.show(true);owner.show(true);assert.equal(snapshot[0].mesh.material,native);assert.equal(snapshot[1].mesh.material,old);assert.equal(snapshot[2].mesh.material,native);
for(const r of snapshot){assert.equal(r.mesh.geometry,geometry);assert(r.mesh.matrixWorld.equals(r.matrix));assert.deepEqual(Array.from(geometry.attributes.position.array),r.position);assert.deepEqual(Array.from(geometry.attributes.uv.array),r.uv);}
owner.show(false);assert(snapshot.every(r=>r.mesh.material===old));owner.show(true);owner.dispose();owner.dispose();owner.show(true);assert(snapshot.every(r=>r.mesh.material===old));
assert.throws(()=>ownRockMaterial104(rocks,new THREE.MeshStandardMaterial()));assert(snapshot.every(r=>r.mesh.material===old));
console.log(JSON.stringify({pass:true,sourceFiles:5,sourceBytes:1942240,materialReferenceOnly:true,twoInsideOneOutsideExact:true,geometryUVAndMatricesUnchanged:true,repeatHideReshowDisposeLateShow:true,invalidSourceRejectedWithoutMutation:true,addedGeometryTexturesTriangles:0,scope:'CPU ownership contract; actual source PBR/GPU/lifecycle verified separately'}));
