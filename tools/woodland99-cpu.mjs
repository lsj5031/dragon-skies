import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {groupPlacements99,inClearing99} from '../src/assettrial/canopysource99-groups.js';
const base=new URL('../public/woodland98/searsia_lucida/',import.meta.url),sha=b=>createHash('sha256').update(b).digest('hex');
const provenance=JSON.parse(readFileSync(new URL('PROVENANCE.json',base))),lod=JSON.parse(readFileSync(new URL('LOD.json',base))),partition=JSON.parse(readFileSync(new URL('MATERIALS.json',base)));
for(const f of provenance.files){const b=readFileSync(new URL(f.file,base));assert.equal(b.length,f.bytes);assert.equal(sha(b),f.sha256);}
assert.equal(sha(readFileSync(new URL(lod.file,base))),lod.sha256);
assert(Object.values(partition.variants).every(v=>v.primitives.every(p=>p.sourceTrianglePositionSHA256===p.exportTrianglePositionSHA256)));
const bounds=[{minX:40,maxX:80,minZ:570,maxZ:606},{minX:0,maxX:22,minZ:550,maxZ:573}];
const p=groupPlacements99(bounds);assert.deepEqual(p,groupPlacements99(bounds));assert(p.length<192);
assert.equal(new Set(p.map(p=>p.variant)).size,7);
assert(p.every(p=>!inClearing99(p.x,p.z)&&p.scale>=.78&&p.scale<=1.15&&p.x>=-170&&p.x<=100&&p.z>=390&&p.z<=650));
assert(p.filter(p=>p.role.includes('transition')).every(p=>p.variant>=5));
assert(p.filter(p=>p.role==='group-mature'&&p.cluster<11).every(p=>p.variant>=2));
function costs(p){
 let triangles=0,alphaTriangles=0,alphaSurfaceAreaSquareMeters=0;
 for(const x of p){const v=partition.variants[`searsia_lucida_${'abcdefg'[x.variant]}_LOD2`];triangles+=v.primitives.reduce((n,p)=>n+p.triangles,0);alphaTriangles+=v.primitives[1].triangles;alphaSurfaceAreaSquareMeters+=v.primitives[1].surfaceAreaSquareMeters*x.scale**2;}
 assert(triangles<6840868&&alphaTriangles<1425332);
 return {plants:p.length,mature:p.filter(x=>x.role==='group-mature').length,low:p.filter(x=>x.role!=='group-mature').length,triangles,alphaTriangles,alphaSurfaceAreaSquareMeters};
}
let actual=null;
if(process.argv[2]){
 const q=JSON.parse(readFileSync(process.argv[2])).owner.source.state,expected=groupPlacements99(q.rockBounds);
 assert.equal(q.placements.length,expected.length);
 expected.forEach((p,i)=>{for(const k of ['variant','scale','yaw','role','cluster'])assert.equal(q.placements[i][k],p[k]);for(const k of ['x','z'])assert.equal(q.placements[i][k],Math.fround(p[k]));});
 actual=costs(expected);assert.equal(actual.triangles,q.addedTriangles);assert.equal(actual.alphaTriangles,q.alphaTriangles);assert(Math.abs(actual.alphaSurfaceAreaSquareMeters-q.alphaSurfaceAreaSquareMeters)<1e-8);
}
console.log(JSON.stringify({pass:true,sourceFiles:provenance.files.length,sourceMaterialPartitionsExact:true,derivedSHA256:lod.sha256,withoutRockBounds:costs(groupPlacements99()),sampleRockBounds:costs(p),actual,wholeAtlasMeanAlpha:partition.wholeAtlasMeanAlpha,limits:{plants:191,triangles:6840867,alphaTriangles:1425331},screenOverdraw:'unmeasured; alpha count and scaled source area only',provenance:'unchanged woodland98 originals; no new acquisition'}));
