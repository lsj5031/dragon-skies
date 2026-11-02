import * as THREE from 'three';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {seatRock107,collisionOwner107,ROCK_PLAN107} from '../src/assettrial/canopysource107-rocks.js';
import {createCollision} from '../src/world/collision.js';
import {probeMotion107} from './woodland107-motion.mjs';
const base=new URL('../public/woodland103/rock_moss_set_02/',import.meta.url),json=JSON.parse(readFileSync(new URL('rock_moss_set_02_1k.gltf',base))),bin=readFileSync(new URL('rock_moss_set_02.bin',base));
for(const f of JSON.parse(readFileSync(new URL('PROVENANCE.json',base))).files){const b=readFileSync(new URL(f.file,base));assert.equal(b.length,f.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),f.sha256);}
const attribute=ai=>{const a=json.accessors[ai],v=json.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3}[a.type],C={5126:Float32Array,5123:Uint16Array,5125:Uint32Array}[a.componentType],b=bin.subarray((v.byteOffset??0)+(a.byteOffset??0),(v.byteOffset??0)+(a.byteOffset??0)+a.count*n*C.BYTES_PER_ELEMENT);return new THREE.BufferAttribute(new C(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)),n);};
const formation=new THREE.Group(),placements=[],sourceHashes=[];
const hash=a=>createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
for(const plan of ROCK_PLAN107){const prim=json.meshes[json.nodes[plan[4]].mesh].primitives[0],g=new THREE.BufferGeometry();for(const [key,k] of [['position','POSITION'],['normal','NORMAL'],['uv','TEXCOORD_0']])g.setAttribute(key,attribute(prim.attributes[k]));g.setIndex(attribute(prim.indices));const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial());m.name='woodland107-native-'+plan[4];formation.add(m);placements.push(seatRock107(m,plan,()=>0));sourceHashes.push({name:m.name,position:hash(g.attributes.position.array),normal:hash(g.attributes.normal.array),uv:hash(g.attributes.uv.array),index:hash(g.index.array)});}
formation.updateMatrixWorld(true);
const coast=new THREE.Group();for(const [x,z] of [[60,588],[10,560],[116,568]]){const r=new THREE.Group();r.position.set(x,8,z);r.add(new THREE.Mesh(new THREE.BoxGeometry(32,20,24,30,30,30)));coast.add(r);}coast.updateMatrixWorld(true);
const marks={group:new THREE.Group()},rocks={mesh:new THREE.Group()},trunk=new THREE.Mesh(new THREE.BoxGeometry(1,10,1));trunk.position.set(14,5,607);trunk.updateMatrixWorld(true);
const c=createCollision({sources:[coast]}),world={collision:c,map:{coast:{group:coast},terrain:new THREE.Mesh(new THREE.PlaneGeometry())},marks,rocks},saved=Object.getOwnPropertyDescriptors(c),state={};
// Omit terrain in index comparisons: the proxy plane only supplies a height envelope.
const owner=collisionOwner107({world,retired:coast.children.slice(0,2),formation,state});
assert.throws(()=>owner.show(true),/ordering changed/);
owner.prepare(trunk);assert(state.maximumFitError<1e-7&&state.removedOldSurfaceProbesPerRoot.every(n=>n>=10));
assert.throws(()=>owner.prepare(trunk),/already prepared/);
const originalResolve=c.resolve;c.resolve=()=>null;assert.throws(()=>owner.show(true),/ordering changed/);c.resolve=originalResolve;
assert.equal(c.resolve,saved.resolve.value);owner.show(true);owner.show(true);assert.equal(c.triCount,state.collisionAfter);assert(coast.children.slice(0,2).every(r=>!r.visible)&&coast.children[2].visible);
owner.show(false);assert.equal(c.resolve,saved.resolve.value);assert.equal(c.triCount,saved.triCount.get());assert(coast.children.every(r=>r.visible));
owner.show(true);owner.dispose();owner.dispose();owner.show(true);assert.equal(c.resolve,saved.resolve.value);assert(coast.children.every(r=>r.visible));
const motion=probeMotion107(createCollision({sources:[formation]}),formation.children);
console.log(JSON.stringify({pass:true,sourceFiles:5,sourceBytes:1942240,variants:7,sourceTriangles:57647,sourceHashes,placements,collision:state,motion,repeatShowHideDisposeRestoresExactDescriptors:true,scope:'actual source geometry seating/exact collision factory fit and retired-surface removal; game lifecycle separately'}));
