import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import * as T from 'three';
import {createCollision} from '../src/world/collision.js';
const dir=resolve(process.argv[2]),out=resolve(process.argv[3]);
const clip=JSON.parse(readFileSync(resolve(dir,'first-clip.json')));
const game=JSON.parse(readFileSync(resolve(dir,'game.json')));
const solids=game.setup.triangles.flatMap(s=>[[0,1,2],[0,2,3]].map(ids=>ids.map(i=>s.corners[i])));
function setup(on,name,rename=false,extra=[],create=createCollision){
 const m=clip.meshes.find(m=>m.name===name),g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(m.position,3));if(m.index)g.setIndex(m.index);
 const mesh=new T.Mesh(g);mesh.name=rename?'anonymous-geometry':name;mesh.matrixAutoUpdate=false;
 mesh.matrix.fromArray(m.matrix).premultiply(new T.Matrix4().makeTranslation(...clip.sweep.root.map(v=>-v)));
 const group=new T.Group();group.position.fromArray(clip.sweep.root);group.add(mesh);
 const solid=new T.Mesh(new T.BufferGeometry());solid.geometry.setAttribute('position',new T.Float32BufferAttribute(solids.flat(2),3));
 const c=create({sources:[solid,...extra],geometricCoverRefinement:on,jawCoverRefinement:true});
 const f={position:new T.Vector3(...clip.sweep.root),state:{},arrivalRevision:0,targetAlt:128,verticalSpeed:0};
 c.beginStep(f);c.protectObject(group,f);c.usePosedBodyEnvelope(f);
 f.position.fromArray(clip.sweep.root);group.position.copy(f.position);c.beginStep(f);c.protectObject(group,f);
 c.useAcceptedPoseTransaction(f);c.useContactAwareAdvancement(f);
 return {c,f,mesh,m,group};
}
const results=[];
function certify(on){
 on.group.updateMatrixWorld(true);
 const covers=on.c.inspectTriangleCovers(on.f),areas=new Map();let excess=-Infinity;
 for(const s of covers){
  const vertices=s.triangle?.map(p=>new T.Vector3(...p))??
   Array.from({length:s.end-s.start},(_,k)=>{
    const i=on.m.index?on.m.index[s.start+k]:s.start+k;
    return new T.Vector3(...on.m.position.slice(i*3,i*3+3)).applyMatrix4(on.mesh.matrixWorld);
   });
  for(const p of vertices)excess=Math.max(excess,p.distanceTo(new T.Vector3(...s.center))+.03*on.mesh.matrixWorld.getMaxScaleOnAxis()-s.radius);
  for(let i=0;i<vertices.length;i+=3){
   const index=s.triangle?s.start:s.start+i;
   areas.set(index,(areas.get(index)??0)+new T.Triangle(...vertices.slice(i,i+3)).getArea());
  }
 }
 assert(excess<1e-9);
 const count=on.m.index?.length??on.m.position.length/3;
 for(let i=0;i<count;i+=3){
  const vertices=[0,1,2].map(k=>{
   const index=on.m.index?on.m.index[i+k]:i+k;
   return new T.Vector3(...on.m.position.slice(index*3,index*3+3)).applyMatrix4(on.mesh.matrixWorld);
  });
  assert(Number.isFinite(areas.get(i)));
  assert(Math.abs(areas.get(i)-new T.Triangle(...vertices).getArea())<1e-9,'complete midpoint partition area');
 }
 return {name:on.m.name,originalTriangles:count/3,covers:covers.length,maximumExcess:excess,complete:true};
}
for(const name of ['horns','chin','jaw']){
 const off=setup(false,name),on=setup(true,name),renamed=setup(true,name,true);
 const proposed=new T.Vector3(...clip.sweep.proposed);
 const before=off.c.inspectRootSweep(off.f,proposed),after=on.c.inspectRootSweep(on.f,proposed);
 assert(before.blockers.length);assert.equal(after.blockers.length,0,name+' original direct step clears');
 const covers=on.c.inspectTriangleCovers(on.f),anonymous=renamed.c.inspectTriangleCovers(renamed.f);
 assert.deepEqual(covers.map(({mesh,...s})=>s),anonymous.map(({mesh,...s})=>s),'no name-based accuracy');
 const certificate=certify(on);
 results.push({name,before:before.blockers.length,after:after.blockers.length,covers:covers.length,
  originalTriangles:on.m.index.length/3,maximumExcess:certificate.maximumExcess,complete:true,nameIndependent:true});
}
const center=new T.Box3().setFromObject(setup(true,'chin').group).getCenter(new T.Vector3());
const plane=(axis,offset)=>{
 const mesh=new T.Mesh(new T.PlaneGeometry(20,20));mesh.position.copy(center);
 if(axis==='x')mesh.rotation.y=Math.PI/2;if(axis==='y')mesh.rotation.x=Math.PI/2;
 mesh.position[axis]+=offset;return mesh;
};
const negatives={};
for(const [name,extra,move] of [
 ['wall',[plane('z',1)],[0,0,2]],['ceiling',[plane('y',1)],[0,2,0]],
 ['lowered',[plane('y',-1)],[0,-2,0]],['corner',[plane('x',1),plane('z',1)],[2,0,2]],
]){
 const s=setup(true,'chin',false,extra);
 const check=s.c.inspectRootSweep(s.f,s.f.position.clone().add(new T.Vector3(...move)));
 assert(check.blockers.length,name+' remains blocked');negatives[name]=check.blockers.length;
}
for(const factor of [1,12]){
 const s=setup(true,'chin',false,[plane('z',1)]),root=s.f.position.clone();
 const requested=new T.Vector3(...clip.sweep.move).multiplyScalar(factor);
 s.c.beginStep(s.f);s.f.position.add(requested);s.c.resolve(s.f,factor/120);
 assert(s.f.position.distanceTo(root)<=requested.length()+1e-9);
 const safe=s.f.position.clone(),positions=s.mesh.geometry.attributes.position,saved=positions.array.slice();
 s.c.beginPose({flight:s.f,group:s.group});
 const inverse=s.mesh.matrixWorld.clone().invert();
 const delta=new T.Vector3(0,0,3).applyMatrix4(inverse).sub(new T.Vector3().applyMatrix4(inverse));
 for(let i=0;i<positions.count;i++)positions.setXYZ(i,positions.getX(i)+delta.x,positions.getY(i)+delta.y,positions.getZ(i)+delta.z);
 positions.needsUpdate=true;s.group.position.copy(s.f.position);
 const rejected=s.c.protectObject(s.group,s.f);
 assert(rejected.poseRejected,'unsafe pose rejected');
 assert.deepEqual(positions.array,saved,'all coordinates restored');
 assert.deepEqual(s.f.position.toArray(),safe.toArray(),'resolved root retained');
 assert(!rejected.recovering,'rollback retains safe accepted geometry history');
 s.c.beginStep(s.f);s.c.beginPose({flight:s.f,group:s.group});
 const continued=s.c.protectObject(s.group,s.f);
 assert(continued.accepted&&!continued.poseRejected,'persistent children retain accepted history on next step');
}
const completeActor=clip.meshes.map(m=>certify(setup(true,m.name)));
assert.equal(completeActor.length,70);
assert.equal(completeActor.reduce((n,m)=>n+m.originalTriangles,0),79088);
const whole=setup(true,'horns');
for(const m of clip.meshes.filter(m=>m.name!=='horns')){
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(m.position,3));if(m.index)geometry.setIndex(m.index);
 const mesh=new T.Mesh(geometry);mesh.name=m.name;mesh.matrixAutoUpdate=false;
 mesh.matrix.fromArray(m.matrix).premultiply(new T.Matrix4().makeTranslation(...clip.sweep.root.map(v=>-v)));
 whole.group.add(mesh);
}
whole.c.useExactLimbSupport(whole.f);
whole.f.position.fromArray(clip.sweep.root);whole.group.position.copy(whole.f.position);
whole.c.beginStep(whole.f);whole.c.protectObject(whole.group,whole.f);
const completeSweep=whole.c.inspectRootSweep(whole.f,new T.Vector3(...clip.sweep.proposed));
assert.equal(completeSweep.blockers.length,0,'complete original actor padded direct step with unchanged exact support');
const base='e20b16065203a0a5fc5799322a32a906dd6a2004';
const source=execFileSync('git',['-C',new URL('../',import.meta.url).pathname,'show',`${base}:src/world/collision.js`],{encoding:'utf8'})
 .replace("from 'three'",`from ${JSON.stringify(import.meta.resolve('three'))}`);
const previous=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const unchanged=setup(false,'horns'),control=setup(false,'horns',false,[],previous.createCollision);
const removed=setup(true,'horns',false,[],previous.createCollision);
assert(removed.c.inspectRootSweep(removed.f,new T.Vector3(...clip.sweep.proposed)).blockers.length,'trusted-base removal negative');
for(let i=0;i<30;i++){
 for(const s of [unchanged,control]){
  s.c.beginStep(s.f);s.f.position.add(new T.Vector3(...clip.sweep.move));s.c.resolve(s.f,1/120);
  s.group.position.copy(s.f.position);s.c.protectObject(s.group,s.f);
 }
 assert.deepEqual(unchanged.f.position.toArray(),control.f.position.toArray(),'30-step exact default-off parity');
 assert.deepEqual(unchanged.c.inspectTriangleCovers(unchanged.f),control.c.inspectTriangleCovers(control.f));
}
writeFileSync(out,JSON.stringify({passed:true,base,defaultDifferentialSteps:30,removalNegativeKilled:true,
 results,completeActor,completeSweep,negatives,highDtFactors:[1,12],rollback:true},null,2));
console.log(JSON.stringify({results,negatives,completeMeshes:completeActor.length,completeTriangles:79088,completeSweep}));
