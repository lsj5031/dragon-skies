import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {checkSweep} from './departurecover58-oracle.mjs';
const dir=resolve(process.argv[2]),read=name=>JSON.parse(readFileSync(resolve(dir,name)));
const clip=read('first-clip.json'),game=read('game.json');
assert(clip.sweep?.blockers.length,'actual root obstruction required');
assert.equal(clip.meshes.length,70,'all original actor meshes retained');
const solids=game.setup.triangles.flatMap(s=>[[0,1,2],[0,2,3]].map(ids=>ids.map(i=>s.corners[i])));
const proposed=checkSweep(clip.meshes,clip.sweep.move,solids);
const acceptedMove=clip.resolved.map((v,i)=>v-clip.sweep.root[i]);
const accepted=checkSweep(clip.meshes,acceptedMove,solids);
assert.equal(proposed.triangles,79088);assert.equal(accepted.triangles,79088);
assert.equal(clip.otherWorld.triangles,467689,'all original world triangles enumerated');
const world=checkSweep(clip.meshes,clip.sweep.move,clip.otherWorld.overlap.map(t=>t.vertices));
assert(world.clear,'original world surfaces must also be clear');
const ranked=clip.sweep.blockers.toSorted((a,b)=>a.fraction-b.fraction);
const first=ranked[0],t=first.hit.triangle;
const tri=new T.Triangle(...[0,3,6].map(i=>new T.Vector3(t[i],t[i+1],t[i+2])));
const origin=new T.Vector3(...first.center),velocity=new T.Vector3(...clip.sweep.move),point=new T.Vector3(),closest=new T.Vector3();
const gap=fraction=>{
  point.copy(origin).addScaledVector(velocity,fraction);tri.closestPointToPoint(point,closest);
  return point.distanceTo(closest)-first.radius-.001;
};
const gapStart=gap(0),gapEnd=gap(1);assert(gapStart>0&&gapEnd<0);
let lo=0,hi=1;for(let i=0;i<60;i++){const mid=(lo+hi)/2;if(gap(mid)>0)lo=mid;else hi=mid;}
const coverCertificate={gapStart,gapEnd,independentHitFraction:hi,reportedFraction:first.fraction,
 method:'Independent Three.Triangle closest-point distance and bisection, original cover radius and 1mm skin'};
assert(gap(first.fraction)>=0,'reported hit stops on clear side of original skin');
assert(Math.abs(hi-first.fraction)<2e-5,'independent closest-point hit corroborates sweep');
const patch=clip.meshes.find(m=>m.name===first.mesh),indices=patch.index??
 Array.from({length:patch.position.length/3},(_,i)=>i);
const vertices=new Set(indices.slice(first.start,first.end)),m=new T.Matrix4().fromArray(patch.matrix);
let patchMaximum=0;
for(const i of vertices){
 const p=new T.Vector3(...patch.position.slice(i*3,i*3+3)).applyMatrix4(m);
 patchMaximum=Math.max(patchMaximum,p.distanceTo(origin));
}
assert(patchMaximum<first.radius,'reported conservative cover contains entire source patch');
coverCertificate.sourcePatch={triangles:(first.end-first.start)/3,uniqueVertices:vertices.size,
 maximumVertexDistance:patchMaximum,radius:first.radius,contained:true};
const shifted=dy=>clip.meshes.map(m=>({...m,matrix:m.matrix.map((v,i)=>v+(i===13?dy:0))}));
const [x,y,z]=clip.sweep.root;
const walls=[[[x,y-10,z-10],[x,y+10,z-10],[x,y+10,z+10]],
 [[x,y-10,z-10],[x,y+10,z+10],[x,y-10,z+10]]];
const ceilings=[[[x-10,y+.5,z-10],[x+10,y+.5,z-10],[x+10,y+.5,z+10]],
 [[x-10,y+.5,z-10],[x+10,y+.5,z+10],[x-10,y+.5,z+10]]];
const negatives={loweredFloor:checkSweep(shifted(-.5),[0,0,0],solids),
 finiteWall:checkSweep(clip.meshes,[0,0,0],walls),
 finiteCeiling:checkSweep(clip.meshes,[0,0,0],ceilings)};
for(const [name,check] of Object.entries(negatives)){
 assert.equal(check.triangles,79088);assert(!check.clear,name+' complete-mesh negative must intersect');
 negatives[name]={triangles:check.triangles,hits:check.hits.length,first:check.hits[0]};
}
const result={phase:clip.phase,time:clip.time,root:clip.sweep.root,proposedRoot:clip.sweep.proposed,
 resolved:clip.resolved,move:clip.sweep.move,acceptedMove,covers:clip.sweep.covers,
 blockers:ranked,proposed,accepted,world,otherWorld:clip.otherWorld,alternatives:clip.alternatives,coverCertificate,negatives,
 scope:'Exact frozen accepted complete mesh under linear root translation against all four actual finite fixture triangles; every original world triangle screened against conservative swept actor bounds, overlapping triangles checked by SAT. Not nonlinear animated CCD or padded-cover clearance.'};
result.provenance=Object.fromEntries(['first-clip.json','game.json','provenance.json'].map(name=>
 [name,createHash('sha256').update(readFileSync(resolve(dir,name))).digest('hex')]));
result.oracleSources=Object.fromEntries(['departurecover58-analyze.mjs','departurecover58-oracle.mjs','departurecover58-regression.mjs'].map(name=>
 [name,createHash('sha256').update(readFileSync(new URL(name,import.meta.url))).digest('hex')]));
writeFileSync(resolve(dir,'causal.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify({phase:result.phase,time:result.time,first:ranked[0],
 triangles:proposed.triangles,proposedHits:proposed.hits.length,acceptedHits:accepted.hits.length}));
