import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {PATCH74,selectPatch74,rootPatch74} from '../src/assettrial/canopysource74-patch.js';
const forest=positions=>{
 const f=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),positions.length);
 positions.forEach(([x,z],i)=>f.setMatrixAt(i,new THREE.Matrix4().makeTranslation(x,9,z)));return f;
};
test('world parcel selects exact inclusive original actors, not camera-dependent coverage',()=>{
 const f=forest([[-170,390],[100,650],[-170.01,390],[100,650.01],[0,500]]);
 const a=selectPatch74(f);assert.deepEqual(a.map(v=>v.i),[0,1,4]);
 assert.deepEqual(PATCH74,{minX:-170,maxX:100,minZ:390,maxZ:650});
 const m=new THREE.Matrix4();f.getMatrixAt(0,m);assert.deepEqual(a[0].m.elements,m.elements);
});
test('empty and oversized parcels fail closed rather than silently dropping actors',()=>{
 assert.throws(()=>selectPatch74(forest([[0,0]])),/1–240/);
 assert.throws(()=>selectPatch74(forest(Array.from({length:241},()=>[0,500]))),/1–240/);
 assert.equal(selectPatch74(forest(Array.from({length:240},()=>[0,500]))).length,240);
});
test('exact source-vertex root keeps original XZ, yaw, tilt and nonuniform scale',()=>{
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute([0,-1,0,1,1,0,-1,2,1],3));
 const mesh=new THREE.Mesh(geometry);mesh.rotation.set(.3,.4,.5);mesh.position.set(1,-2,3);mesh.updateMatrixWorld(true);
 const m=new THREE.Matrix4().compose(new THREE.Vector3(22,87,520),new THREE.Quaternion().setFromEuler(new THREE.Euler(.2,1.1,-.1)),new THREE.Vector3(2,3,4));
 const actor={i:7,m:m.clone()};rootPatch74([actor],[mesh],(x,z)=>{assert.equal(x,22);assert.equal(z,520);return 13;});
 assert.deepEqual(actor.m.elements,m.elements);
 for(let k=0;k<16;k++)if(k!==13)assert.equal(actor.placement.elements[k],m.elements[k]);
 let min=Infinity;for(let i=0;i<3;i++)min=Math.min(min,new THREE.Vector3().fromBufferAttribute(geometry.attributes.position,i).applyMatrix4(mesh.matrixWorld).applyMatrix4(actor.placement).y);
 assert(Math.abs(min-12.98)<1e-10);assert.equal(actor.ground,13);assert(Math.abs(actor.rootY-12.98)<1e-10);
});
