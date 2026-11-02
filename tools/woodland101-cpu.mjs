import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {understoryPlan101,clear101} from '../src/assettrial/canopysource101-understory.js';
const sha=b=>createHash('sha256').update(b).digest('hex');
for(const dir of ['forestasset63/fern_02','woodland98/searsia_lucida']){
 const base=new URL('../public/'+dir+'/',import.meta.url),provenance=JSON.parse(readFileSync(new URL('PROVENANCE.json',base)));
 for(const f of provenance.files){const b=readFileSync(new URL(f.file,base));assert.equal(b.length,f.bytes);assert.equal(sha(b),f.sha256);}
}
const base=new URL('../public/woodland98/searsia_lucida/',import.meta.url),lod=JSON.parse(readFileSync(new URL('LOD.json',base))),partition=JSON.parse(readFileSync(new URL('MATERIALS.json',base)));
assert.equal(sha(readFileSync(new URL(lod.file,base))),lod.sha256);
assert(Object.values(partition.variants).every(v=>v.primitives.every(p=>p.sourceTrianglePositionSHA256===p.exportTrianglePositionSHA256)));
export function costs101(p){
 const fernTriangles=p.ferns.reduce((n,p)=>n+[2384,2248,784,816][p.variant],0);
 let shrubTriangles=0,shrubAlphaTriangles=0,shrubAlphaArea=0;
 for(const x of p.masses){const v=partition.variants[`searsia_lucida_${'abcdefg'[x.variant]}_LOD2`];shrubTriangles+=v.primitives.reduce((n,p)=>n+p.triangles,0);shrubAlphaTriangles+=v.primitives[1].triangles;shrubAlphaArea+=v.primitives[1].surfaceAreaSquareMeters*x.scale**2;}
 return {ferns:p.ferns.length,shrubs:p.masses.length,fernTriangles,shrubTriangles,totalTriangles:fernTriangles+shrubTriangles,alphaTriangles:fernTriangles+shrubAlphaTriangles,shrubAlphaArea};
}
const plan=understoryPlan101();assert.deepEqual(plan,understoryPlan101());
assert(plan.ferns.every(p=>!clear101(p.x,p.z)&&p.scale>=1.05&&p.scale<=1.55));
assert(plan.masses.every(p=>!clear101(p.x,p.z,true)&&p.scale>=.85&&p.scale<=1.03));
assert.equal(new Set(plan.ferns.map(p=>p.variant)).size,4);assert.equal(new Set(plan.masses.map(p=>p.variant)).size,5);
const c=costs101(plan);assert(c.fernTriangles<1200000&&c.totalTriangles<=2037781&&c.alphaTriangles<=1350000,JSON.stringify(c));
const excluded=understoryPlan101((x,z)=>x>30);assert(excluded.ferns.every(p=>p.x<=30)&&excluded.masses.every(p=>p.x<=30));
console.log(JSON.stringify({pass:true,originalSourceFiles:13,derivedSourceExact:true,sourceMaterialPartitionsExact:true,plan:c,limits:{logical:2037781,alpha:1350000,fernAlpha:1200000},collision:'pass-through, new solids0',alphaCost:'higher than100 for connected coverage; card area/triangle count not screen overdraw',nativeGPUFPS:'unknown'}));
