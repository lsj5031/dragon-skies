import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {createCollision} from '../src/world/collision.js';
import {checkSweep} from './departurecover58-oracle.mjs';
const source=resolve(process.argv[2]),out=resolve(process.argv[3]);
const clip=JSON.parse(readFileSync(resolve(source,'first-clip.json')));
const game=JSON.parse(readFileSync(resolve(source,'game.json')));
assert.equal(clip.meshes.length,70,'all original actor meshes retained');
const solids=game.setup.triangles.flatMap(s=>[[0,1,2],[0,2,3]].map(ids=>ids.map(i=>s.corners[i])));
const started=performance.now();
const positive=checkSweep(clip.meshes,clip.sweep.move,solids);
assert.equal(positive.triangles,79088);assert(positive.clear);
const [x,y,z]=clip.sweep.root;
const planes={
 loweredFloor:solids,
 wall:[[[x,y-10,z-10],[x,y+10,z-10],[x,y+10,z+10]],[[x,y-10,z-10],[x,y+10,z+10],[x,y-10,z+10]]],
 ceiling:[[[x-10,y+.5,z-10],[x+10,y+.5,z-10],[x+10,y+.5,z+10]],[[x-10,y+.5,z-10],[x+10,y+.5,z+10],[x-10,y+.5,z+10]]],
};
const negatives={};
for(const [name,triangles] of Object.entries(planes)){
 const meshes=name==='loweredFloor'?clip.meshes.map(m=>({...m,matrix:m.matrix.map((v,i)=>v+(i===13?-.5:0))})):clip.meshes;
 const result=checkSweep(meshes,[0,0,0],triangles);
 assert.equal(result.triangles,79088);assert(!result.clear);
 negatives[name]={triangles:result.triangles,hits:result.hits.length};
}
const patches=[];
for(const m of clip.meshes.filter(m=>/^(jaw|chin|mouth|commissures|lowerTeeth|upperTeeth|tongue|skull)$/.test(m.name))){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(m.position,3));
 if(m.index)g.setIndex(m.index);
 const mesh=new T.Mesh(g);mesh.name=m.name;mesh.matrixAutoUpdate=false;
 mesh.matrix.fromArray(m.matrix).premultiply(new T.Matrix4().makeTranslation(...clip.sweep.root.map(v=>-v)));
 const group=new T.Group();group.position.fromArray(clip.sweep.root);group.add(mesh);
 const solid=new T.Mesh(new T.BufferGeometry());
 solid.geometry.setAttribute('position',new T.Float32BufferAttribute(solids.flat(2),3));
 const c=createCollision({sources:[solid],jawCoverRefinement:true});
 const f={position:new T.Vector3(...clip.sweep.root),state:{},arrivalRevision:0,targetAlt:y,verticalSpeed:0};
 c.beginStep(f);c.protectObject(group,f);c.usePosedBodyEnvelope(f);
 f.position.fromArray(clip.sweep.root);group.position.copy(f.position);c.beginStep(f);
 const t=performance.now(),envelope=c.protectObject(group,f);
 const protectMs=performance.now()-t,buildMs=envelope.buildMs;
 const covers=c.inspectTriangleCovers(f).sort((a,b)=>a.start-b.start);
 let end=0,maximumExcess=-Infinity;
 for(const s of covers){
  assert.equal(s.start,end);assert.equal((s.end-s.start)%3,0);end=s.end;
  for(let i=s.start;i<s.end;i++){
   const index=m.index?m.index[i]:i;
   const p=new T.Vector3(...m.position.slice(index*3,index*3+3)).applyMatrix4(mesh.matrixWorld);
   maximumExcess=Math.max(maximumExcess,p.distanceTo(new T.Vector3(...s.center))+.03*mesh.matrixWorld.getMaxScaleOnAxis()-s.radius);
  }
 }
 assert.equal(end,m.index?.length??m.position.length/3);assert(maximumExcess<1e-9);
 patches.push({mesh:m.name,triangles:end/3,covers:covers.length,complete:true,maximumExcess,buildMs,protectMs});
}
const result={source,sourceHash:createHash('sha256').update(readFileSync(resolve(source,'first-clip.json'))).digest('hex'),
 sourceHashes:Object.fromEntries(['../src/world/collision.js','jawrefine60-evidence.mjs','departurecover58-oracle.mjs'].map(p=>
  [p,createHash('sha256').update(readFileSync(new URL(p,import.meta.url))).digest('hex')])),
 positive:{triangles:positive.triangles,pairs:positive.pairs,hits:positive.hits.length},negatives,patches,
 elapsedMs:performance.now()-started,
 scope:'Exact frozen complete actor finite-triangle translation oracle and original-padding vertex containment certificates for every refined triangle range. Convex spheres contain entire triangles and their padded neighborhoods. Not animated nonlinear CCD or global clearance.'};
writeFileSync(out,JSON.stringify(result,null,2));console.log(JSON.stringify(result));
