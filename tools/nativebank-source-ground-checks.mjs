import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import * as THREE from 'three';
import {joinBankTerrain,BANK_TRANSLATION} from '../src/assettrial/nativebank-terrain.js';
import {createGroveGroundTransition} from '../src/assettrial/nativebank-ground-transition.js';
import {createCollision} from '../src/world/collision.js';
const original=new THREE.PlaneGeometry(80,80,20,20).rotateX(-Math.PI/2).translate(23,10,588),native=new THREE.Mesh(new THREE.PlaneGeometry(60,60,60,60).rotateX(-Math.PI/2).translate(23,9,588),new THREE.MeshStandardMaterial());
original.setAttribute('color',new THREE.Float32BufferAttribute(new Array(original.attributes.position.count*3).fill(.3),3));
for(let i=0;i<original.attributes.position.count;i++){const p=original.attributes.position;p.setY(i,10+.5*Math.sin(p.getX(i)*.4)+.2*Math.cos(p.getZ(i)*.2));}original.computeVertexNormals();
const sourceBefore=native.geometry.attributes.position.array.slice(),originalBefore=original.attributes.position.array.slice(),old=joinBankTerrain(original,native,18),joined=joinBankTerrain(original,native,18,{sourceRing:true}),g=joined.geometry,p=g.attributes.position,edges=new Map();
let area=0,maxPatchEdge=0,oldRingEdge=0;
const key=id=>[p.getX(id),p.getY(id),p.getZ(id)].map(v=>v.toFixed(4)).join(',');
for(let i=0;i<g.index.count;i+=3){const ids=[0,1,2].map(k=>g.index.getX(i+k)),v=ids.map(id=>new THREE.Vector3().fromBufferAttribute(p,id));area+=Math.abs((v[1].x-v[0].x)*(v[2].z-v[0].z)-(v[1].z-v[0].z)*(v[2].x-v[0].x))/2;for(let k=0;k<3;k++){const edge=[key(ids[k]),key(ids[(k+1)%3])].sort().join('|');edges.set(edge,(edges.get(edge)??0)+1);if(i>=g.groups[1].start&&i<g.groups[1].start+g.groups[1].count)maxPatchEdge=Math.max(maxPatchEdge,Math.hypot(v[k].x-v[(k+1)%3].x,v[k].z-v[(k+1)%3].z));}}
const op=old.geometry.attributes.position,og=old.geometry.groups[2];for(let i=og.start;i<og.start+og.count;i+=3){const ids=[0,1,2].map(k=>old.geometry.index.getX(i+k));for(let k=0;k<3;k++)oldRingEdge=Math.max(oldRingEdge,Math.hypot(op.getX(ids[k])-op.getX(ids[(k+1)%3]),op.getZ(ids[k])-op.getZ(ids[(k+1)%3])));}
const cracks=[...edges].filter(([e,n])=>n===1&&e.split('|').every(s=>{const [x,,z]=s.split(',').map(Number);return x>-16.9&&x<62.9&&z>548.1&&z<627.9;}));
assert(Math.abs(area-6400)<.01);assert.equal(cracks.length,0,JSON.stringify(cracks.slice(0,4)));assert(maxPatchEdge<1.5);assert(oldRingEdge>10);assert.equal(g.groups[2].count,0);assert.deepEqual(original.attributes.position.array,originalBefore);assert.deepEqual(native.geometry.attributes.position.array,sourceBefore);
const rows=[[40.8,588,'largeTree'],[7,580,'fern']].map(([x,z,family])=>({family,matrixBlender:[[1,0,0,x-BANK_TRANSLATION[0]],[0,1,0,-z+BANK_TRANSLATION[2]],[0,0,1,0],[0,0,0,1]]})),owned=[],transition=createGroveGroundTransition({joined,original,originalMaterial:new THREE.MeshStandardMaterial({vertexColors:true}),source:native,rows,own:r=>owned.push(r)}),mesh=new THREE.Mesh(transition.geometry,transition.material),collision=createCollision({terrain:mesh}),ray=new THREE.Raycaster();
let maxCollisionError=0,maxOutsideError=0,rootCenterError=0;
for(const x of [2,5,10,23,36,42,44])for(const z of [567,570,576,588,600,607,609]){ray.set(new THREE.Vector3(x,100,z),new THREE.Vector3(0,-1,0));const y=ray.intersectObject(mesh)[0].point.y;maxCollisionError=Math.max(maxCollisionError,Math.abs(y-collision.contactHeight(x,z,y+.01)));}
for(const [x,z] of [[0,560],[47,588],[23,612]]){ray.set(new THREE.Vector3(x,100,z),new THREE.Vector3(0,-1,0));maxOutsideError=Math.max(maxOutsideError,Math.abs(ray.intersectObject(mesh)[0].point.y-ray.intersectObject(new THREE.Mesh(original,mesh.material))[0].point.y));}
for(const [x,z] of [[40.8,588],[7,580]]){ray.set(new THREE.Vector3(x,100,z),new THREE.Vector3(0,-1,0));rootCenterError=Math.max(rootCenterError,Math.abs(ray.intersectObject(mesh)[0].point.y-9));}
assert(maxCollisionError<1e-5&&maxOutsideError<1e-5&&rootCenterError<1e-5);
const report={pass:true,checks:8,area,cracks:cracks.length,oldRingEdge,maxPatchEdge,maxCollisionError,maxOutsideError,rootCenterError,terrain:joined.report,sourceUnchanged:true,meaning:'bounded authored triangle patch with conforming shared boundary, unchanged original exterior, actual render/collision parity; no adaptive error chase'};
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));owned.forEach(r=>r.dispose());
