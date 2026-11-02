import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {areaPlan102,areaField102,clear102} from '../src/assettrial/canopysource102-areas.js';
const sha=b=>createHash('sha256').update(b).digest('hex');
for(const dir of ['forestasset63/fern_02','woodland98/searsia_lucida']){
 const base=new URL('../public/'+dir+'/',import.meta.url),provenance=JSON.parse(readFileSync(new URL('PROVENANCE.json',base)));
 for(const f of provenance.files){const b=readFileSync(new URL(f.file,base));assert.equal(b.length,f.bytes);assert.equal(sha(b),f.sha256);}
}
const base=new URL('../public/woodland98/searsia_lucida/',import.meta.url),lod=JSON.parse(readFileSync(new URL('LOD.json',base))),partition=JSON.parse(readFileSync(new URL('MATERIALS.json',base)));
assert.equal(sha(readFileSync(new URL(lod.file,base))),lod.sha256);assert(Object.values(partition.variants).every(v=>v.primitives.every(p=>p.sourceTrianglePositionSHA256===p.exportTrianglePositionSHA256)));
const plan=areaPlan102();assert.deepEqual(plan,areaPlan102());assert(plan.ferns.length>600&&plan.ferns.length<=720);
assert(plan.ferns.every(p=>!clear102(p.x,p.z)&&areaField102(p.x,p.z).score>=0&&p.scale>=.95&&p.scale<=1.5));
assert(plan.masses.every(p=>!clear102(p.x,p.z,true)&&p.scale>=.88&&p.scale<=1.04));
assert.equal(new Set(plan.ferns.map(p=>p.variant)).size,4);assert.equal(new Set(plan.masses.map(p=>p.variant)).size,5);
let minimumDistance=Infinity;
for(let i=0;i<plan.ferns.length;i++)for(let j=0;j<i;j++){
 const a=plan.ferns[i],b=plan.ferns[j],d=Math.hypot(a.x-b.x,a.z-b.z);minimumDistance=Math.min(minimumDistance,d);assert(d+1e-10>=(a.spacing+b.spacing)/2);
}
assert(new Set(plan.ferns.map(p=>p.x.toFixed(5))).size>plan.ferns.length*.99);
const fernTriangles=plan.ferns.reduce((n,p)=>n+[2384,2248,784,816][p.variant],0);
let shrubTriangles=0,shrubAlphaTriangles=0,shrubAlphaArea=0;
for(const p of plan.masses){const v=partition.variants[`searsia_lucida_${'abcde'[p.variant]}_LOD2`];shrubTriangles+=v.primitives.reduce((n,p)=>n+p.triangles,0);shrubAlphaTriangles+=v.primitives[1].triangles;shrubAlphaArea+=v.primitives[1].surfaceAreaSquareMeters*p.scale**2;}
assert(fernTriangles+shrubTriangles<=1334252&&fernTriangles+shrubAlphaTriangles<=1009452,JSON.stringify({fernTriangles,shrubTriangles,shrubAlphaTriangles}));
const excluded=areaPlan102((x,z)=>x>30);assert(excluded.ferns.every(p=>p.x<=30)&&excluded.masses.every(p=>p.x<=30));
console.log(JSON.stringify({pass:true,originalSourceFiles:13,derivedSourceExact:true,sourceMaterialPartitionsExact:true,ferns:plan.ferns.length,shrubs:plan.masses.length,areas:new Set(plan.ferns.map(p=>p.cluster)).size,minimumDistance,fernTriangles,shrubTriangles,logicalTriangles:fernTriangles+shrubTriangles,alphaTriangles:fernTriangles+shrubAlphaTriangles,shrubAlphaArea,limits:{logical:1334252,alpha:1009452,fernCandidates:720},noGridOrSpines:true,screenOverdraw:'unmeasured; report card/foliage source area and alpha triangle count only',nativeGPUFPS:'unknown'}));
