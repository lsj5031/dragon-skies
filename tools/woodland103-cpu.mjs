import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {seatRock103} from '../src/assettrial/canopysource103-contact.js';
const base=new URL('../public/woodland103/rock_moss_set_02/',import.meta.url),meta=JSON.parse(readFileSync(new URL('PROVENANCE.json',base))),sha=b=>createHash('sha256').update(b).digest('hex');
for(const f of meta.files){const b=readFileSync(new URL(f.file,base));assert.equal(b.length,f.bytes);assert.equal(sha(b),f.sha256);assert.equal(createHash('md5').update(b).digest('hex'),f.md5);}
const json=JSON.parse(readFileSync(new URL('rock_moss_set_02_1k.gltf',base))),raw=readFileSync(new URL('rock_moss_set_02.bin',base));let triangles=0,contacts=[];
for(const [i,node] of json.nodes.entries()){
 const p=json.meshes[node.mesh].primitives[0],geometry=new THREE.BufferGeometry();
 for(const [key,index] of Object.entries({position:p.attributes.POSITION,normal:p.attributes.NORMAL,uv:p.attributes.TEXCOORD_0,index:p.indices})){
  const a=json.accessors[index],b=json.bufferViews[a.bufferView],n=key==='index'?1:key==='uv'?2:3,width=a.componentType===5123?2:4,bytes=raw.subarray((b.byteOffset??0)+(a.byteOffset??0),(b.byteOffset??0)+(a.byteOffset??0)+a.count*n*width),array=new (width===2?Uint16Array:Float32Array)(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)),attribute=new THREE.BufferAttribute(array,n);
  if(key==='index')geometry.setIndex(attribute);else geometry.setAttribute(key,attribute);
 }
 const before=sha(Buffer.from(geometry.attributes.position.array.buffer)),mesh=new THREE.Mesh(geometry),placed=seatRock103(mesh,{x:18+i,z:580,yaw:i*.71,width:1.25},(x,z)=>x*.02+z*.01);
 assert(placed&&placed.metrics.minimum<0&&placed.metrics.maximum>0&&placed.metrics.maximum<=1.05&&placed.metrics.below>0&&placed.metrics.above>0);assert.equal(sha(Buffer.from(geometry.attributes.position.array.buffer)),before);
 triangles+=geometry.index.count/3;contacts.push(placed.metrics);
}
assert.equal(json.nodes.length,7);assert.equal(triangles,57647);assert.equal(json.materials[0].pbrMetallicRoughness.metallicFactor,0);
console.log(JSON.stringify({pass:true,sourceFiles:5,sourceBytes:meta.files.reduce((n,f)=>n+f.bytes,0),nativeVariants:7,nativeTriangles:triangles,sourceGeometryUnmodified:true,physicalTerrainCrossings:contacts,policy:'all seven real source geometries seated on sloped terrain, intended partial burial; no fake image/PBR CPU claim; runtime cost/source/depth/ownership verified separately'}));
