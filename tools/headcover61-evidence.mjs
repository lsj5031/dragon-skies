import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {checkSweep,worldTriangles} from './departurecover58-oracle.mjs';

const source=resolve(process.argv[2]),out=resolve(process.argv[3]);
const read=name=>JSON.parse(readFileSync(resolve(source,name)));
const clip=read('first-clip.json'),game=read('game.json'),causal=read('causal.json');
const solids=game.setup.triangles.flatMap(s=>[[0,1,2],[0,2,3]].map(ids=>ids.map(i=>s.corners[i])));
const exact=checkSweep(clip.meshes,clip.sweep.move,solids);
assert.equal(clip.meshes.length,70);assert.equal(exact.triangles,79088);assert(exact.clear);
const certificates=clip.sweep.blockers.map(blocker=>{
 const mesh=clip.meshes.find(m=>m.name===blocker.mesh),matrix=new T.Matrix4().fromArray(mesh.matrix);
 const padding=.03*matrix.getMaxScaleOnAxis(),center=new T.Vector3(...blocker.center);
 let excess=-Infinity;
 for(let i=blocker.start;i<blocker.end;i++){
  const index=mesh.index?mesh.index[i]:i;
  const p=new T.Vector3(...mesh.position.slice(index*3,index*3+3)).applyMatrix4(matrix);
  excess=Math.max(excess,p.distanceTo(center)+padding-blocker.radius);
 }
 assert(excess<1e-9);
 return {mesh:mesh.name,start:blocker.start,end:blocker.end,radius:blocker.radius,
  fraction:blocker.fraction,padding,maximumExcess:excess,completeWholeTriangles:true};
});
assert.equal(certificates[0].mesh,'horns');assert.equal(certificates[0].start,2304);
assert.equal(certificates[0].end,2688);
const first=clip.sweep.blockers[0],t=first.hit.triangle;
const finite=new T.Triangle(...[0,3,6].map(i=>new T.Vector3(t[i],t[i+1],t[i+2])));
const gap=fraction=>{
 const center=new T.Vector3(...first.center).addScaledVector(new T.Vector3(...clip.sweep.move),fraction);
 return center.distanceTo(finite.closestPointToPoint(center,new T.Vector3()))-first.radius-.001;
};
assert(gap(0)>0&&gap(1)<0);
let lo=0,hi=1;for(let i=0;i<60;i++){const mid=(lo+hi)/2;if(gap(mid)>0)lo=mid;else hi=mid;}
assert(Math.abs(hi-first.fraction)<2e-5);
// An actual source vertex within the original padding is a constructive
// counterexample to padded clearance, independent of any fitted cover.
const witnesses=[];
const move=new T.Vector3(...clip.sweep.move),point=new T.Vector3();
const paddedInteriorWitnesses=[];
for(const blocker of clip.sweep.blockers){
 const mesh=clip.meshes.find(m=>m.name===blocker.mesh),matrix=new T.Matrix4().fromArray(mesh.matrix);
 const padding=.03*matrix.getMaxScaleOnAxis(),triangles=worldTriangles(mesh);
 for(let i=blocker.start/3;i<blocker.end/3;i++){
  const vs=triangles[i].map(p=>new T.Vector3(...p));
  for(let a=0;a<=16;a++)for(let b=0;b<=16-a;b++){
   const weights=[a/16,b/16,1-(a+b)/16];
   const end=vs.reduce((p,v,k)=>p.addScaledVector(v,weights[k]),new T.Vector3()).add(move);
   for(let j=0;j<solids.length;j++){
    const solid=new T.Triangle(...solids[j].map(p=>new T.Vector3(...p)));
    solid.closestPointToPoint(end,point);const distance=end.distanceTo(point);
    if(distance<padding-1e-9)paddedInteriorWitnesses.push({mesh:mesh.name,triangle:i,
     weights,solid:j,fraction:1,sourceVertices:triangles[i],translatedPoint:end.toArray(),
     solidPoint:point.toArray(),distance,padding,penetration:padding-distance});
   }
  }
 }
}
for(const mesh of clip.meshes){
 const matrix=new T.Matrix4().fromArray(mesh.matrix),padding=.03*matrix.getMaxScaleOnAxis();
 const triangles=worldTriangles(mesh);
 for(let i=0;i<triangles.length;i++)for(let k=0;k<3;k++){
  const start=new T.Vector3(...triangles[i][k]),end=start.clone().add(move);
  for(let j=0;j<solids.length;j++){
   const solid=new T.Triangle(...solids[j].map(p=>new T.Vector3(...p)));
   solid.closestPointToPoint(end,point);
   const distance=end.distanceTo(point);
   if(distance<padding-1e-9)witnesses.push({mesh:mesh.name,triangle:i,vertex:k,solid:j,
    fraction:1,sourcePoint:start.toArray(),translatedPoint:end.toArray(),
    solidPoint:point.toArray(),distance,padding,penetration:padding-distance});
  }
 }
}
const negatives={};
const [x,y,z]=clip.sweep.root;
for(const [name,meshes,planes] of [
 ['loweredFloor',clip.meshes.map(m=>({...m,matrix:m.matrix.map((v,i)=>v+(i===13?-.5:0))})),solids],
 ['wall',clip.meshes,[[[x,y-10,z-10],[x,y+10,z-10],[x,y+10,z+10]],[[x,y-10,z-10],[x,y+10,z+10],[x,y-10,z+10]]]],
 ['ceiling',clip.meshes,[[[x-10,y+.5,z-10],[x+10,y+.5,z-10],[x+10,y+.5,z+10]],[[x-10,y+.5,z-10],[x+10,y+.5,z+10],[x-10,y+.5,z+10]]]]
]){
 const result=checkSweep(meshes,[0,0,0],planes);
 assert.equal(result.triangles,79088);assert(!result.clear);
 negatives[name]={triangles:result.triangles,hits:result.hits.length};
}
const result={created:new Date().toISOString(),source,
 hashes:Object.fromEntries(['first-clip.json','game.json','causal.json','03-departure-pose.json'].map(name=>
  [name,createHash('sha256').update(readFileSync(resolve(source,name))).digest('hex')])),
 exact:{triangles:exact.triangles,pairs:exact.pairs,hits:exact.hits.length},
 independentCoverCertificate:{gapStart:gap(0),gapEnd:gap(1),hitFraction:hi,reportedFraction:first.fraction,
  agreesWithParent:Math.abs(hi-causal.coverCertificate.independentHitFraction)<1e-10},
 certificates,negatives,
 paddedVertexWitnessCount:witnesses.length,
 paddedInteriorWitnessCount:paddedInteriorWitnesses.length,
 paddedInteriorWitnesses:paddedInteriorWitnesses.toSorted((a,b)=>b.penetration-a.penetration).slice(0,20),
 paddedWitnessCounts:Object.fromEntries([...new Set(witnesses.map(w=>w.mesh))].map(name=>[name,witnesses.filter(w=>w.mesh===name).length])),
 blockingMeshWitnesses:witnesses.filter(w=>certificates.some(c=>c.mesh===w.mesh)).toSorted((a,b)=>b.penetration-a.penetration),
 paddedVertexWitnesses:witnesses.toSorted((a,b)=>b.penetration-a.penetration).slice(0,20),
 scope:'Complete frozen original actor linear translation, all four finite fixture triangles. Every original blocker contains every whole source triangle plus original scaled padding. Actual padded vertex witnesses cannot be removed by cover subdivision. Not nonlinear CCD.'};
writeFileSync(out,JSON.stringify(result,null,2));
console.log(JSON.stringify(result));
