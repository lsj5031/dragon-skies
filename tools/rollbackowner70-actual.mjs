import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import * as T from 'three';
const [fixture,out]=process.argv.slice(2).map(p=>resolve(p));
const base='4304a3ee3807825194b853a43d58cd6f322737ff';
const game=JSON.parse(readFileSync(resolve(fixture,'game.json')));
const bytes=readFileSync(resolve(fixture,'05-second-approach-pose.json'));
const pose=JSON.parse(bytes);
const hash=value=>createHash('sha256').update(value).digest('hex');
async function load(code){
 code=code.replace("from 'three'",`from ${JSON.stringify(import.meta.resolve('three'))}`);
 return (await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))).createCollision;
}
const before=await load(execFileSync('git',['-C',new URL('../',import.meta.url).pathname,
 'show',`${base}:src/world/collision.js`],{encoding:'utf8'}));
const after=await load(readFileSync(new URL('../src/world/collision.js',import.meta.url),'utf8'));
function run(create,enabled=true){
 const solid=new T.Mesh(new T.BufferGeometry());
 solid.geometry.setAttribute('position',new T.Float32BufferAttribute(game.setup.triangles.flatMap(s=>
  [[0,1,2],[0,2,3]].flatMap(ids=>ids.flatMap(i=>s.corners[i]))),3));
 const group=new T.Group();group.position.fromArray(pose.root);
 for(const m of pose.meshes){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(m.position,3));
  if(m.index)g.setIndex(m.index);
  const mesh=new T.Mesh(g);mesh.name=m.name;mesh.matrixAutoUpdate=false;
  mesh.matrix.fromArray(m.matrix).premultiply(new T.Matrix4().makeTranslation(...pose.root.map(v=>-v)));
  group.add(mesh);
 }
 const f={position:group.position.clone(),arrivalRevision:0,state:{},targetAlt:128,
  verticalSpeed:0,speed:13,pitch:0,heading:pose.heading,finiteSupportLanding:true,perched:pose.perched};
 const c=create({sources:[solid],geometricCoverRefinement:enabled});
 c.beginStep(f);c.protectObject(group,f);c.usePosedBodyEnvelope(f);
 f.position.fromArray(pose.root);group.position.copy(f.position);
 c.beginStep(f);c.protectObject(group,f);c.useAcceptedPoseTransaction(f);c.useContactAwareAdvancement(f);
 let release=c.useExactLimbSupport(f);
 const rows=[];
 for(let i=0;i<5;i++){
  if(i===2){release();release=null;}
  if(i===3)release=c.useExactLimbSupport(f);
  c.beginStep(f);c.beginPose({flight:f,group});
  const body=group.getObjectByName('body'),p=body.geometry.attributes.position;
  for(let j=0;j<p.count;j++)p.setY(j,p.getY(j)-32);
  p.needsUpdate=true;
  const envelope=c.protectObject(group,f);
  rows.push({root:f.position.toArray(),envelope:JSON.parse(JSON.stringify(envelope,(k,v)=>
   ['ms','buildMs','solveMs','snapshotMs','transactionMs'].includes(k)?undefined:v)),
   coverHash:hash(JSON.stringify(c.inspectTriangleCovers(f))),
   geometryHash:hash(JSON.stringify(group.children.map(m=>Array.from(m.geometry.attributes.position.array)))),
   sweep:c.inspectRootSweep(f,f.position)});
 }
 release?.();return rows;
}
const old=run(before),current=run(after);
assert.deepEqual(current,old,'complete actual79088-triangle rejected proposal/rollback exact69 parity');
assert(current.every(r=>r.envelope.poseRejected),'every lowered full-actor proposal must roll back');
assert.deepEqual(run(after,false),run(before,false),'actual79088-triangle default-OFF parity');
const result={passed:true,base,fixture,poseSha256:hash(bytes),meshes:pose.meshes.length,
 triangles:pose.meshes.reduce((n,m)=>n+(m.index?.length??m.position.length/3)/3,0),
 rejectedTransactions:current.length,defaultOffParity:true,supportReleaseRebind:true,
 rows:current.map(({sweep,...r})=>({...r,sweepCovers:sweep.covers,sweepBlockers:sweep.blockers.length})),
 scope:'Full retained actual actor, reconstructed subdivision history and bounded failed proposals; not original route completion'};
writeFileSync(out,JSON.stringify(result,null,2));console.log({passed:true,triangles:result.triangles,rejectedTransactions:current.length});
