import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import * as T from 'three';
const root=new URL('../',import.meta.url).pathname,out=resolve(process.argv[2]);
const base=execFileSync('git',['-C',root,'show','b868477:src/world/collision.js'],{encoding:'utf8'});
const current=readFileSync(resolve(root,'src/world/collision.js'),'utf8');
async function load(source){
 source=source.replace("from 'three'",`from ${JSON.stringify(import.meta.resolve('three'))}`)
  .replace('  const floor = (p, r) => {','  const floor = (p, r) => {globalThis.__terrain75.floor++;')
  .replace('  const sweep = (a, ar, b, br) => {','  const sweep = (a, ar, b, br) => {globalThis.__terrain75.sweep++;');
 return await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
}
const old=await load(base),next=await load(current);
const clean=v=>JSON.parse(JSON.stringify(v,(k,x)=>/^(ms|buildMs|solveMs|snapshotMs|transactionMs)$/.test(k)?undefined:x));
function run(api,enabled=true,embedded=false){
 globalThis.__terrain75={floor:0,sweep:0};
 const terrain=new T.Mesh(new T.PlaneGeometry(100,100).rotateX(-Math.PI/2));
 const wall=new T.Mesh(new T.BoxGeometry(.08,30,30));wall.position.y=12;
 const c=api.createCollision({sources:[wall],terrain}),group=new T.Group();
 for(const name of ['body','head']){
  const mesh=new T.Mesh(new T.BoxGeometry(1,.8,1));mesh.name=name;group.add(mesh);
 }
 const f={position:new T.Vector3(-6,embedded?-2:10,0),state:{},speed:20,verticalSpeed:0,
  pitch:0,targetAlt:10,arrivalRevision:0},d={flight:f,group};
 group.position.copy(f.position);c.beginStep(f);c.protectObject(group,f);
 c.usePosedBodyEnvelope(f);c.protectObject(group,f);
 if(enabled)c.useAcceptedPoseTransaction(f);
 const head=group.getObjectByName('head'),rows=[];
 for(let i=0;i<8;i++){
  c.beginStep(f);c.beginPose(d);
  if(!embedded)head.position.x=12;
  const envelope=c.protectObject(group,f);
  group.updateMatrixWorld(true);
  rows.push({envelope:clean(envelope),root:f.position.toArray(),covers:c.inspectTriangleCovers(f),
   objects:group.children.map(m=>({p:m.position.toArray(),matrix:m.matrixWorld.toArray(),
    vertices:Array.from(m.geometry.attributes.position.array)}))});
 }
 return {rows,counts:{...globalThis.__terrain75},root:f.position.toArray()};
}
const a=run(old),b=run(next);
assert.throws(()=>assert.equal(a.counts.floor,0),'baseline is red on repeated disjoint-terrain work');
assert.equal(b.counts.floor,0);
assert.deepEqual(b.rows,a.rows,'repeated rejected proposals restore exactly the same transforms/covers/contact');
assert(b.rows.every(r=>r.envelope.poseRejected&&r.envelope.accepted));
assert(b.counts.floor<a.counts.floor,'fresh bounds remove repeated disjoint-terrain work');
assert.equal(b.counts.sweep,a.counts.sweep,'every original continuous terrain sweep remains');
for(const enabled of [true,false])for(const embedded of [true,false])
 assert.deepEqual(run(next,enabled,embedded).rows,run(old,enabled,embedded).rows);
let seed=75,proofs=0;
const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
for(const tilt of [0,.3,1.1]){
 const mesh=new T.Mesh(new T.PlaneGeometry(8,8).rotateX(-Math.PI/2+tilt));
 mesh.position.set(3,7,-2);mesh.rotation.y=.37;
 const e=next.createTerrainEnvelope(mesh);
 for(let i=0;i<4000;i++){
  const p=new T.Vector3(random()*16-5,random()*20-3,random()*16-10),r=.01+random()*2;
  const depth=e.floor(p,r)-p.y+.015;
  if(depth>0){assert(e.mayReach(p.x-r-1e-7,p.x+r+1e-7,p.z-r-1e-7,p.z+r+1e-7,p.y-r-.015-1e-7));proofs++;}
 }
}
{
 const g=new T.BufferGeometry().setFromPoints([
  new T.Vector3(0,0,0),new T.Vector3(2e-6,1,0),new T.Vector3(0,0,2e-6)]);
 const e=next.createTerrainEnvelope(new T.Mesh(g)),p=new T.Vector3(0,.5,0),r=1e-5;
 assert(e.floor(p,r)-p.y+.015>0,'pin existing relaxed-edge behavior on a tiny steep triangle');
 assert(e.mayReach(-r,r,-r,r,p.y-r-.015-1e-7),
  'bounds must not discharge historical edge-tolerance response');
 p.y=2;
 assert.equal(e.floor(p,r),-Infinity,'existing vertex-height precheck already rejects every lower triangle');
 assert.equal(e.mayReach(-r,r,-r,r,p.y-r-.015-1e-7),false);
}
const unsafe=current.replace('  const mayReach = (minX, maxX, minZ, maxZ, lowerY) => {',
 '  const mayReach = (minX, maxX, minZ, maxZ, lowerY) => {return false;');
assert.notEqual(unsafe,current);
const mutant=await load(unsafe);
assert.notDeepEqual(run(mutant,true,true).rows,run(old,true,true).rows,'unsafe terrain discharge mutant must change recovery');
const result={passed:true,repeatedRejectedProposals:8,exactAcceptedTransformsAndCovers:true,
 floorQueries:{before:a.counts.floor,after:b.counts.floor},terrainSweeps:b.counts.sweep,
 exactDefaultOffAndEmbeddedParity:true,positiveDepthBoundsProofCases:proofs,
 tinySteepTriangleTolerancePreserved:true,baselineWorkCheckRed:true,
 falseDischargeMutantKilled:true,scope:'Focused production terrain-response unit regression; original full actor route is a separate check.'};
if(process.argv[3]){
 const dir=resolve(process.argv[3]),baseline=resolve(process.argv[4]);
 result.actualRoute=[];
 for(const name of ['00-entry','00a-approach','01-natural-red','02-sustained','03-departure','04-turn','05-second-approach']){
  const a=JSON.parse(readFileSync(resolve(baseline,name+'-pose.json')));
  const b=JSON.parse(readFileSync(resolve(dir,name+'-pose.json')));
  assert.equal(b.physical.triangles,79088);assert.equal(b.physical.hidden,0);
  assert.equal(b.meshes.length,70);assert.equal(b.physical.crossings,0);assert(b.physical.clear);
  for(const key of ['root','perched','landing','heading','pitch','roll','controls','objects','meshes',
   'coverProof','physical','otherWorld','paws','allInBand','support'])assert.deepEqual(b[key],a[key],name+':'+key);
  assert.deepEqual(clean(b.envelope),clean(a.envelope),name+': complete envelope');
  result.actualRoute.push({name,triangles:79088,meshes:70,covers:b.envelope.spheres,exact:true});
 }
}
writeFileSync(out,JSON.stringify(result,null,2));console.log(result);
