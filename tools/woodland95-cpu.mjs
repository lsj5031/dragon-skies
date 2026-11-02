import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import * as THREE from 'three';
import {refineTerrain95,sourceRelief95,sourceWeight95} from '../src/assettrial/canopysource95-terrain.js';
const base=new URL('../public/woodland94/forrest_ground_03/',import.meta.url);
const bytes=readFileSync(new URL('height129.u16',base)),height=new Uint16Array(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
const meta=JSON.parse(readFileSync(new URL('height129.json',base)));
const original=new THREE.BufferGeometry();
original.setAttribute('position',new THREE.Float32BufferAttribute([10,0,570,30,2,570,10,4,590,30,6,590],3));
original.setAttribute('normal',new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));
original.setAttribute('color',new THREE.Float32BufferAttribute(Array(12).fill(.5),3));
original.setIndex([0,2,1,1,2,3]);
const before=JSON.stringify(original.toJSON()),start=performance.now(),result=refineTerrain95(original,height,meta.minimum);
assert.equal(JSON.stringify(original.toJSON()),before);
const p=result.geometry.attributes.position,edges=new Map(),used=new Set();let minimum=Infinity,maximum=0,maxError=0;
for(let i=0;i<result.geometry.index.count;i+=3){
 const tri=Array.from(result.geometry.index.array.slice(i,i+3));
 for(let k=0;k<3;k++){const a=tri[k],b=tri[(k+1)%3],key=a<b?a+':'+b:b+':'+a;edges.set(key,(edges.get(key)??0)+1);used.add(a);}
 const a=new THREE.Vector3().fromBufferAttribute(p,tri[0]),b=new THREE.Vector3().fromBufferAttribute(p,tri[1]),c=new THREE.Vector3().fromBufferAttribute(p,tri[2]);
 assert(new THREE.Vector3().subVectors(b,a).cross(new THREE.Vector3().subVectors(c,a)).y>0);
}
let boundary=0;
for(const [key,count] of edges){
 assert(count===1||count===2);
 if(count===1){boundary++;const [a,b]=key.split(':').map(Number);
  assert((p.getX(a)===10&&p.getX(b)===10)||(p.getX(a)===30&&p.getX(b)===30)||(p.getZ(a)===570&&p.getZ(b)===570)||(p.getZ(a)===590&&p.getZ(b)===590));}
}
for(let i=0;i<p.count;i++){
 const expected=sourceRelief95(p.getX(i),p.getZ(i),height,meta.minimum),actual=p.getY(i)-(.1*(p.getX(i)-10)+.2*(p.getZ(i)-570));
 minimum=Math.min(minimum,actual);maximum=Math.max(maximum,actual);maxError=Math.max(maxError,Math.abs(expected-actual));
 if(!sourceWeight95(p.getX(i),p.getZ(i)))assert(Math.abs(actual)<1e-6);
}
assert.equal(used.size,p.count);assert(maxError<1e-6);assert(maximum>.005&&maximum<meta.maximumSourceReliefMeters+1e-6);
const report={pass:true,originalUnmodified:true,vertices:p.count,triangles:result.geometry.index.count/3,
 oneConnectedConformingSurface:true,allInteriorEdgesHaveTwoFaces:true,boundaryEdges:boundary,noDegenerateOrReversedTriangles:true,
 allVerticesUsed:true,zeroDisplacementOutsideSource:true,maximum,minimum,maxError,rounds:result.rounds,elapsedMs:performance.now()-start};
writeFileSync(process.argv[2],JSON.stringify(report,null,2));console.log(JSON.stringify(report));
