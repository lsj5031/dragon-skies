import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {Session} from 'node:inspector/promises';
import {instrumentCollision} from './settleowner72-profile.mjs';
import * as T from 'three';
const [fixture,out]=process.argv.slice(2).map(p=>resolve(p));
const hash=b=>createHash('sha256').update(b).digest('hex');
const game=JSON.parse(readFileSync(resolve(fixture,'game.json')));
const names=readdirSync(fixture).filter(n=>n.endsWith('-pose.json')).sort();
const poses=names.map(n=>JSON.parse(readFileSync(resolve(fixture,n))));
assert(names.includes('05-second-approach-pose.json'));
assert.equal(names.at(-1),'05-second-approach-pose.json','requires the incomplete original floor fixture');
const last=poses.at(-1),times={};
const root=new URL('../',import.meta.url).pathname;
const source=process.env.SETTLE72_BASE?execFileSync('git',['-C',root,'show',
 `${process.env.SETTLE72_BASE}:src/world/collision.js`],{encoding:'utf8'}):
 readFileSync(new URL('../src/world/collision.js',import.meta.url),'utf8');
let selected=source;
if(process.env.SETTLE72_MUTANT){
 selected=source.replace('let i = node.children.length - 1; i >= 0; i--','let i = 0; i < node.children.length; i++');
 assert.notEqual(selected,source,'ordered-traversal mutant must change the implementation');
}
let code=instrumentCollision(selected,times).replace("from 'three'",`from ${JSON.stringify(import.meta.resolve('three'))}`);
const orders=[];
if(process.env.SETTLE72_ORDERS){
 globalThis.__settle72Orders=orders;
 code=code.replace('  const coverCandidates = function* (tree, move, signedSupport = null, extra = 0) {',`
  const coverCandidates = function* (...args) {
    const order=[];globalThis.__settle72Orders.push(order);
    for(const index of __originalCandidates(...args)){order.push(index);yield index;}
  };
  const __originalCandidates = function* (tree, move, signedSupport = null, extra = 0) {`);
}
const {createCollision}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const solid=new T.Mesh(new T.BufferGeometry());
solid.geometry.setAttribute('position',new T.Float32BufferAttribute(game.setup.triangles.flatMap(s=>
 [[0,1,2],[0,2,3]].flatMap(ids=>ids.flatMap(i=>s.corners[i]))),3));
const group=new T.Group(),f={position:new T.Vector3(...poses[0].root),arrivalRevision:0,state:{},
 targetAlt:128,verticalSpeed:0,speed:13,pitch:0,heading:last.heading,finiteSupportLanding:true,perched:false};
for(const m of poses[0].meshes){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(m.position,3));
 if(m.index)g.setIndex(m.index);
 const mesh=new T.Mesh(g);mesh.name=m.name;mesh.matrixAutoUpdate=false;group.add(mesh);
}
assert.equal(poses[0].meshes.reduce((n,m)=>n+(m.index?.length??m.position.length/3)/3,0),79088);
const c=createCollision({sources:[solid],geometricCoverRefinement:true}),rows=[];
function apply(pose){
 group.position.copy(f.position);
 pose.meshes.forEach((m,i)=>{
  const mesh=group.children[i],p=mesh.geometry.attributes.position;
  assert.equal(mesh.name,m.name);assert.equal(p.array.length,m.position.length);
  p.array.set(m.position);p.needsUpdate=true;
  mesh.matrix.fromArray(m.matrix).premultiply(new T.Matrix4().makeTranslation(...pose.root.map(v=>-v)));
 });
}
apply(poses[0]);c.beginStep(f);c.protectObject(group,f);c.usePosedBodyEnvelope(f);
c.protectObject(group,f);c.useAcceptedPoseTransaction(f);c.useContactAwareAdvancement(f);
let release;
for(const [i,pose] of poses.entries()){
 c.beginStep(f);f.position.fromArray(pose.root);f.perched=pose.perched;
 apply(pose);
 release?.();release=null;
 if(f.perched)release=c.useExactLimbSupport(f);
 const envelope=c.protectObject(group,f);
 rows.push({name:names[i],spheres:envelope.spheres,retainedSpheres:pose.envelope.spheres});
}
const warmTimes=structuredClone(times);for(const k of Object.keys(times))delete times[k];
let profiler;
if(process.env.SETTLE72_CPU){
 profiler=new Session();profiler.connect();
 await profiler.post('Profiler.enable');await profiler.post('Profiler.start');
}
const transactions=[];
for(let i=0;i<8;i++){
 c.beginStep(f);c.beginPose({flight:f,group});
 // Bounded failed-pose boundary from the retained full actor. This is not the
 // missing rig state or an invented replay of the original480 animation steps.
 const body=group.getObjectByName('body').geometry.attributes.position;
 for(let j=0;j<body.count;j++)body.setY(j,body.getY(j)-32);
 body.needsUpdate=true;
 const envelope=c.protectObject(group,f);
 const covers=c.inspectTriangleCovers(f);
 transactions.push({root:f.position.toArray(),envelope:JSON.parse(JSON.stringify(envelope,(k,v)=>
  ['ms','buildMs','solveMs','snapshotMs','transactionMs'].includes(k)?undefined:v)),
  coverHash:hash(JSON.stringify(covers)),geometryHash:hash(JSON.stringify(group.children.map(m=>
   Array.from(m.geometry.attributes.position.array))))});
 assert(envelope.poseRejected,'failed proposal must restore the full actor');
}
release?.();
if(process.env.SETTLE72_ORDERS)writeFileSync(resolve(process.env.SETTLE72_ORDERS),JSON.stringify(orders));
if(profiler){
 const {profile}=await profiler.post('Profiler.stop');
 writeFileSync(resolve(process.env.SETTLE72_CPU),JSON.stringify(profile));
 profiler.disconnect();
}
const result={passed:true,fixture,sourceSha256:hash(source),meshes:group.children.length,triangles:79088,
 provenance:Object.fromEntries(names.map(n=>[n,hash(readFileSync(resolve(fixture,n)))])),
 warmRows:rows,warmTimes,times,transactions,originalFloorStatus:game.status,
 scope:'Bounded complete retained actor and exact finite fixture; sparse saved poses warm permanent partitions. Missing original rig state/continuous history/terrain/other world means this is not the original480-step second-settle route or its timing gate.'};
writeFileSync(out,JSON.stringify(result,null,2));console.log({passed:true,triangles:79088,warmRows:rows,times,out});
