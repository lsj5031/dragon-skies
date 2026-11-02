import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {coverPlacements100,createCover100} from '../src/assettrial/canopysource100-cover.js';
const base=new URL('../public/forestasset63/fern_02/',import.meta.url),provenance=JSON.parse(readFileSync(new URL('PROVENANCE.json',base)));
for(const f of provenance.files){const b=readFileSync(new URL(f.file,base));assert.equal(b.length,f.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),f.sha256);}
const json=JSON.parse(readFileSync(new URL('fern_02_1k.gltf',base))),bin=readFileSync(new URL('fern_02.bin',base)),fern=new THREE.Group(),material=new THREE.MeshStandardMaterial({alphaTest:.5,side:THREE.DoubleSide});
function attribute(i,size){const a=json.accessors[i],v=json.bufferViews[a.bufferView],offset=bin.byteOffset+(v.byteOffset??0)+(a.byteOffset??0),T=a.componentType===5123?Uint16Array:Float32Array;return new THREE.BufferAttribute(new T(bin.buffer,offset,a.count*size).slice(),size);}
for(const node of json.nodes){
 const p=json.meshes[node.mesh].primitives[0],g=new THREE.BufferGeometry();
 for(const [k,source,size] of [['position','POSITION',3],['normal','NORMAL',3],['uv','TEXCOORD_0',2]])g.setAttribute(k,attribute(p.attributes[source],size));
 g.setIndex(attribute(p.indices,1));const mesh=new THREE.Mesh(g,material);mesh.name=node.name;fern.add(mesh);
}
const geometry=new THREE.BufferGeometry(),coords=[[-170,390],[100,390],[100,650],[-170,650]];
geometry.setAttribute('position',new THREE.Float32BufferAttribute(coords.flatMap(([x,z])=>[x,.02*x+.01*z,z]),3));geometry.setIndex([0,2,1,0,3,2]);
const terrain=new THREE.Mesh(geometry),rocks=new THREE.Group(),box=new THREE.Mesh(new THREE.BoxGeometry(4,3,3));box.position.set(10,7,562);rocks.add(box);
const resources=new Set(),group=new THREE.Group(),state={triangles:0};
createCover100({fern,terrain,rocks,resources,group,state});const q=state.woodland100;
assert(q.rockAnchors.length===12&&q.plants>70&&q.alphaTriangles<428660&&q.maximumHeightAboveTerrain<.7&&q.maximumAbsoluteContactGap<.00005);
assert.deepEqual(coverPlacements100(q.rockAnchors),coverPlacements100(q.rockAnchors));
assert(q.placements.every(p=>p.scale>=.95&&p.scale<=1.2));
assert.equal(new Set(q.placements.map(p=>p.variant)).size,4);
assert(group.children[0].children.every(m=>m.geometry===fern.children[Number(m.name.split(',').at(-1))].geometry&&m.material===material&&m.customDepthMaterial.alphaTest===.5));
console.log(JSON.stringify({pass:true,sourceFiles:6,totalSourceBytes:provenance.totalBytes,sourceGeometryReusedExact:true,variants:q.variants,plants:q.plants,rockAnchors:q.rockAnchors.length,triangles:q.addedTriangles,alphaTriangles:q.alphaTriangles,sourceSurfaceAreaSquareMeters:q.sourceSurfaceAreaSquareMeters,maxContactGap:q.maximumAbsoluteContactGap,maxHeight:q.maximumHeightAboveTerrain,scope:'CPU real native fern buffers on sloped triangle terrain and real box ray intersections; actual scene measured separately',license:provenance.license}));
