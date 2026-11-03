import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import * as THREE from 'three';
import {joinBankTerrain,BANK_TRANSLATION} from '../src/assettrial/nativebank-terrain.js';
import {createGroveContactField,createGroveGroundTransition} from '../src/assettrial/nativebank-ground-transition.js';
import {createSourceGroundSampler} from '../src/assettrial/nativebank-ground-support.js';
const hash=a=>createHash('sha256').update(new Uint8Array(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
const original=new THREE.PlaneGeometry(80,80,20,20).rotateX(-Math.PI/2).translate(23,10,588);
original.setAttribute('color',new THREE.Float32BufferAttribute(new Array(original.attributes.position.count*3).fill(.3),3));
const native=new THREE.Mesh(new THREE.PlaneGeometry(60,60,60,60).rotateX(-Math.PI/2).translate(23,9,588),new THREE.MeshStandardMaterial());
native.position.set(.25,.75,-.5);native.updateMatrixWorld(true);
const np=native.geometry.attributes.position,nu=native.geometry.attributes.uv;
for(let i=0;i<np.count;i++)nu.setX(i,nu.getX(i)+.02*Math.sin((np.getX(i)-23)*.2));
const sourceBefore={position:hash(np.array),uv:hash(nu.array),matrix:native.matrixWorld.toArray()},sample=createSourceGroundSampler(native);
let rayUVError=0,rayHeightError=0;const ray=new THREE.Raycaster();
for(let x=3.25;x<44;x+=4)for(let z=568.25;z<609;z+=4){ray.set(new THREE.Vector3(x,100,z),new THREE.Vector3(0,-1,0));const hit=ray.intersectObject(native)[0],s=sample(x,z);assert(hit);rayUVError=Math.max(rayUVError,Math.abs(s.uv[0]-hit.uv.x),Math.abs(s.uv[1]-hit.uv.y));rayHeightError=Math.max(rayHeightError,Math.abs(s.height-hit.point.y));}
assert(rayUVError<1e-7&&rayHeightError<1e-7);assert.throws(()=>sample(1000,1000),/Missing authored/);
const rows=[[40.8,588,'largeTree'],[7,580,'fern']].map(([x,z,family])=>({family,matrixBlender:[[1,0,0,x-BANK_TRANSLATION[0]],[0,1,0,-z+BANK_TRANSLATION[2]],[0,0,1,0],[0,0,0,1]]}));
const field=createGroveContactField(rows),joined=joinBankTerrain(original,native,18),owned=[],result=createGroveGroundTransition({joined,original,originalMaterial:new THREE.MeshStandardMaterial({vertexColors:true}),source:native,rows,own:r=>owned.push(r)}),g=result.geometry,p=g.attributes.position;
const hashes=Object.fromEntries(Object.entries(g.attributes).filter(([name])=>name!=='groveUv').map(([name,a])=>[name,hash(a.array)]));hashes.index=hash(g.index.array);
let maxVertexUVError=0,maxVertexHeightContractError=0,maxWeightError=0,insideCount=0;
for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),inside=x>=1&&x<=45&&z>=566&&z<=610,w=inside?field.sample(x,z):0;
 assert.equal(g.attributes.groveWeight.getX(i),Math.fround(w));maxWeightError=Math.max(maxWeightError,Math.abs(g.attributes.groveWeight.getX(i)-Math.fround(w)));
 const expected=inside?Math.fround(10+(joined.geometry.attributes.position.getY(i)-10)*w):joined.geometry.attributes.position.getY(i);maxVertexHeightContractError=Math.max(maxVertexHeightContractError,Math.abs(p.getY(i)-expected));
 if(inside){const s=sample(x,z);maxVertexUVError=Math.max(maxVertexUVError,Math.abs(g.attributes.groveUv.getX(i)-s.uv[0]),Math.abs(g.attributes.groveUv.getY(i)-s.uv[1]));insideCount++;}
 assert(Number.isFinite(g.attributes.groveUv.getX(i))&&Number.isFinite(g.attributes.groveUv.getY(i)));
}
assert(maxVertexHeightContractError<1e-6);assert.deepEqual(g.index.array,joined.geometry.index.array);assert.equal(owned.length,2);
assert.deepEqual(sourceBefore,{position:hash(np.array),uv:hash(nu.array),matrix:native.matrixWorld.toArray()});
const report={pass:maxVertexUVError<1e-6,checks:8,insideCount,maxVertexUVError,rayUVError,rayHeightError,maxVertexHeightContractError,maxWeightError,hashes,sourceUnchanged:true,topologyUnchanged:true,meaning:'exact source UV at joined vertices, unchanged piecewise-linear height/field contract; not a new analytic height surface'};
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');
if(process.argv[3])assert.deepEqual(hashes,JSON.parse(readFileSync(process.argv[3])).hashes,'Every non-UV buffer must remain bit-identical');
owned.forEach(r=>r.dispose());console.log(JSON.stringify(report));assert(report.pass,'Non-affine source UVs must not use a global affine projection');
