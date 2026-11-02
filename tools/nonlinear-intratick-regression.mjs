import assert from 'node:assert/strict';
import {writeFileSync,readFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {installPlatform} from './fromstart73-platform.mjs';
import {actorTriangles} from './contactretreat76-sweep.mjs';
import {sweptTriangleHit} from './departurecover58-oracle.mjs';
import {endpointHullSeparated} from './endpoint-hull-oracle.mjs';
const wall=[[0,-1,-1],[0,1,-1],[0,0,1]];
const triangle=x=>[[x,-.2,0],[x,.2,0],[x,0,.2]];
assert.equal(endpointHullSeparated(triangle(-1),triangle(1),wall),false);
assert.equal(endpointHullSeparated(triangle(-2),triangle(-1),wall),true);
assert.equal(endpointHullSeparated([[0,0,0],[0,0,0],[0,0,0]],triangle(0),wall),false);
assert.equal(endpointHullSeparated([[-2,0,0],[-2,0,0],[-2,0,0]],triangle(-1),wall),true);
const root=new URL('../',import.meta.url).pathname.replace(/\/$/,''),out=resolve(process.argv[2])+'/';
mkdirSync(out,{recursive:true});
execFileSync(process.execPath,[root+'/tools/world-passage-regression.mjs',out+'world'],{stdio:'pipe'});
installPlatform(root+'/',{unsupportedPresentation:{}});
const T=await import(root+'/node_modules/three/build/three.module.js');
const {createWorld,Dragon}=await import(out+'world/world-graph.mjs');
const {map,marks,rocks,collision}=createWorld();await map.coast.ready;await collision.assetsReady;
assert.equal(map.coast.state.status,'loaded');
const site=marks.sites.find(s=>s.id==='delta'),h=1/120;
const target=new T.Vector3(site.x-18,site.y+19.26,site.z);
const region=new T.Box3(target.clone().add(new T.Vector3(-16,-10,-16)),target.clone().add(new T.Vector3(16,10,16)));
const world=[];let oracleWorldTriangles=0;
for(const g of [marks.group,rocks.mesh,map.coast.group,map.terrain]){
 g.updateMatrixWorld(true);g.traverse(o=>{if(!o.isMesh)return;
 const p=o.geometry.attributes.position,idx=o.geometry.index;
 for(let i=0;i<(idx?.count??p.count);i+=3){
  oracleWorldTriangles++;
  const tri=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(p,idx?idx.getX(i+j):i+j).applyMatrix4(o.matrixWorld));
  const box=new T.Box3().setFromPoints(tri);if(region.intersectsBox(box))world.push({name:o.name,index:i/3,tri:tri.map(v=>v.toArray()),box});
 }});}
assert.equal(oracleWorldTriangles,collision.triCount+map.terrain.geometry.index.count/3);
function make(position){
 const d=new Dragon({lod:'near',behaviour:'player',seed:2.1,start:position,ground:map.heightAt,collision});
 const f=d.flight;f.speed=34;f.manualBlend=1;f.input.manual=true;f.input.turn=1;f.turnRate=.26;f.flapBurst();
 d.update(0);return d;
}
function witness(data){
 const box=new T.Box3();for(let i=0;i<data.length;i+=3)box.expandByPoint(new T.Vector3(...data.subarray(i,i+3)));
 assert(region.containsBox(box));const local=world.filter(s=>box.intersectsBox(s.box));
 for(let i=0;i<data.length;i+=9){
  const tri=[0,3,6].map(j=>Array.from(data.subarray(i+j,i+j+3)));
  const tb=new T.Box3().setFromPoints(tri.map(v=>new T.Vector3(...v)));
  for(const s of local)if(tb.intersectsBox(s.box)&&sweptTriangleHit(tri,[0,0,0],s.tri))return {actorTriangle:i/9,worldMesh:s.name,worldTriangle:s.index,actor:tri,solid:s.tri};
 }return null;
}

const position=new T.Vector3(site.x-24.8965324731861,site.y+16.8099527575688,site.z+.5807389327238);
const d=make(position);collision.beginStep(d.flight);
const initial=collision.protectObject(d.group,d.flight),before=actorTriangles(d.group);
assert.equal(initial.pushes,0);assert.equal(initial.narrowphase.exhausted,false);
collision.beginStep(d.flight);d.update(h);
const envelope=collision.protectObject(d.group,d.flight),after=actorTriangles(d.group);
assert.equal(envelope.pushes,0);assert.equal(envelope.narrowphase.exhausted,false);
assert.equal(envelope.recovering,false);assert.equal(witness(before),null);assert.equal(witness(after),null);
const stats={work:0,unknown:0,pairs:0};
for(let i=0;i<before.length;i+=9){
 const a=[0,3,6].map(j=>Array.from(before.subarray(i+j,i+j+3))),b=[0,3,6].map(j=>Array.from(after.subarray(i+j,i+j+3)));
 const box=new T.Box3().setFromPoints([...a,...b].map(v=>new T.Vector3(...v)));
 assert(region.containsBox(box));
 for(const s of world)if(box.intersectsBox(s.box)){
  stats.pairs++;stats.work++;
  if(!endpointHullSeparated(a,b,s.tri))stats.unknown++;
 }
}
assert.equal(stats.unknown,0,'Every entire endpoint hull needs separation, not sampled clearance');
const fraction=.46927470779418945,partial=make(position);
collision.beginStep(partial.flight);const baseline=collision.protectObject(partial.group,partial.flight);
assert.equal(baseline.pushes,0);
assert.deepEqual(actorTriangles(partial.group),before,'Fractional replay must start from exactly the accepted full rig');
collision.beginStep(partial.flight);partial.update(h*fraction);
const interior=actorTriangles(partial.group),hit=witness(interior);
assert(hit,'A real shorter Dragon.update must intersect registered finite triangles');
function strictIntersection(a,b){
 for(const [edge,face] of [[a,b],[b,a]])for(let j=0;j<3;j++){
  const start=new T.Vector3(...edge[j]),end=new T.Vector3(...edge[(j+1)%3]),direction=end.clone().sub(start),length=direction.length();
  if(!length)continue;direction.divideScalar(length);
  const point=new T.Vector3(),vs=face.map(v=>new T.Vector3(...v));
  if(!new T.Ray(start,direction).intersectTriangle(...vs,false,point))continue;
  const along=point.distanceTo(start)/length,bary=T.Triangle.getBarycoord(point,...vs,new T.Vector3());
  if(along>1e-8&&along<1-1e-8&&Math.min(bary.x,bary.y,bary.z)>1e-8)return {point:point.toArray(),along,barycentric:bary.toArray()};
 }
 return null;
}
const strict=strictIntersection(hit.actor,hit.solid);assert(strict,'Require strict finite edge/face penetration independently of SAT');
let nonlinearResidual=0;
for(let i=0;i<interior.length;i++)nonlinearResidual=Math.max(nonlinearResidual,Math.abs(interior[i]-(before[i]*(1-fraction)+after[i]*fraction)));
assert(nonlinearResidual>1e-5);
const response=collision.protectObject(partial.group,partial.flight);assert(response.pushes>0);
const refined=make(position);collision.beginStep(refined.flight);refined.update(h*fraction);refined.update(h*(1-fraction));
const refinedEnd=actorTriangles(refined.group);let endpointMismatch=0;
for(let i=0;i<after.length;i++)endpointMismatch=Math.max(endpointMismatch,Math.abs(refinedEnd[i]-after[i]));
const bufferHashes={};
for(const [name,data] of [['before',before],['interior',interior],['after',after]]){
 assert.equal(data.length,79088*9);writeFileSync(out+name+'.f64',Buffer.from(data.buffer));
 bufferHashes[name]=createHash('sha256').update(Buffer.from(data.buffer)).digest('hex');
}
const sourceHashes=JSON.parse(readFileSync(out+'world/world-passage.json','utf8')).sourceHashes;
const report={status:'NONLINEAR_REFINEMENT_COUNTEREXAMPLE_NOT_EXACT_PRODUCTION_CURVE',h,fraction,position:position.toArray(),
 worldTriangles:collision.triCount,oracleWorldTriangles,localWorldTriangles:world.length,sourceHashes,actorTriangles:79088,
 initial,envelope,linearIntervalCertificate:stats,interior:{hit,strict},nonlinearResidual,endpointMismatch,response,
 buffers:['before.f64','interior.f64','after.f64'],bufferHashes,
 limitations:['Fractional single-update family is explicitly a diagnostic, not an asserted authoritative production intra-tick curve',
 'Two refined updates do not exactly equal one production tick; endpointMismatch quantifies the gap',
 'Linear certificate covers the declared endpoint-linear triangle morph only, not the nonlinear rig',
 'CPUstrict FAILED, strictoutside OPEN; no continuous production safety acceptance']};
writeFileSync(out+'nonlinear-intratick.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
