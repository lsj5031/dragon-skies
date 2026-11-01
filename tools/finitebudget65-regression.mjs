import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import * as T from 'three';
const root=new URL('../',import.meta.url).pathname;
const fixture=resolve(process.argv[2]),out=resolve(process.argv[3]);
const game=JSON.parse(readFileSync(resolve(fixture,'game.json')));
const pose=JSON.parse(readFileSync(resolve(fixture,'05-second-approach-pose.json')));
const base='74a1643e579f5e62dbb9175e8fa287f378f365f6';
async function load(source){
 source=source.replace("from 'three'",`from ${JSON.stringify(import.meta.resolve('three'))}`);
 for(const name of ['nearest','insideAbove','contactFraction','supportSweepFraction'])
  source=source.replace(new RegExp(`(const ${name} = \\([^\\n]*\\) => \\{)`),`$1 globalThis.__budgetCounts.${name}++;`);
 return (await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).createCollision;
}
const before=await load(execFileSync('git',['-C',root,'show',`${base}:src/world/collision.js`],{encoding:'utf8'}));
const currentSource=readFileSync(new URL('../src/world/collision.js',import.meta.url),'utf8');
const after=await load(currentSource);
function run(create,enabled=true){
 globalThis.__budgetCounts={nearest:0,insideAbove:0,contactFraction:0,supportSweepFraction:0};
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
  verticalSpeed:0,speed:13,pitch:0,heading:pose.heading,finiteSupportLanding:true,perched:false};
 const c=create({sources:[solid],geometricCoverRefinement:enabled});
 c.beginStep(f);c.protectObject(group,f);c.usePosedBodyEnvelope(f);
 f.position.fromArray(pose.root);group.position.copy(f.position);c.beginStep(f);c.protectObject(group,f);
 c.useAcceptedPoseTransaction(f);c.useContactAwareAdvancement(f);
 const rows=[];
 for(const move of [[.002,.01,.15],[0,-.025,.1],[0,.01,.15],[.002,.01,.15]]){
  globalThis.__budgetCounts={nearest:0,insideAbove:0,contactFraction:0,supportSweepFraction:0};
  c.beginStep(f);f.position.add(new T.Vector3(...move));
  const started=performance.now(),response=c.resolve(f,1/120),ms=performance.now()-started;
  const counts={...globalThis.__budgetCounts};
  const sweep=c.inspectRootSweep(f,f.position);
  rows.push({requested:move,root:f.position.toArray(),response,counts,ms,blockers:sweep.blockers});
  group.position.copy(f.position);
  // Change the presentation transform before the repeated identical intent.
  // Accepted cover/world coordinates must be read again on the next solve.
  if(rows.length===3)group.children[0].matrix.elements[13]+=.1;
  c.protectObject(group,f);
 }
 return rows;
}
const old=run(before),current=run(after);
for(let i=0;i<old.length;i++){
 assert.deepEqual(current[i].root,old[i].root);
 assert.deepEqual(current[i].response,old[i].response);
 assert.deepEqual(current[i].blockers,old[i].blockers);
}
const sum=rows=>rows.reduce((s,r)=>s+Object.values(r.counts).reduce((a,b)=>a+b,0),0);
assert(sum(current)<sum(old),'exact queries actually reduced');
const offOld=run(before,false),offNew=run(after,false);
assert.deepEqual(offNew.map(({counts,ms,...r})=>r),offOld.map(({counts,ms,...r})=>r));
const staleSource=currentSource.replace('  const projectPosedBody = (position, history) => {',
 '  const sweeps = [];\n  const projectPosedBody = (position, history) => {')
 .replace('    const sweeps = [];','');
function repeat(create){
 const wall=new T.Mesh(new T.PlaneGeometry(10,10));wall.position.z=.5;
 const group=new T.Group(),g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,.01,0,0,0,.01,0],3));
 group.add(new T.Mesh(g));
 const f={position:new T.Vector3(),state:{},arrivalRevision:0,finiteSupportLanding:true,perched:false};
 const c=create({sources:[wall],geometricCoverRefinement:true});
 c.beginStep(f);c.protectObject(group,f);c.usePosedBodyEnvelope(f);
 f.position.set(0,0,0);group.position.copy(f.position);c.beginStep(f);c.protectObject(group,f);
 c.useAcceptedPoseTransaction(f);c.useContactAwareAdvancement(f);
 const rows=[];
 for(let i=0;i<3;i++){
  c.beginStep(f);f.position.add(new T.Vector3(0,.125,.25));c.resolve(f,1/120);
  rows.push(f.position.toArray());group.position.copy(f.position);c.protectObject(group,f);
 }
 return rows;
}
const correctRepeat=repeat(after),stale=repeat(await load(staleSource));
assert.notDeepEqual(stale,correctRepeat,
 'unsafe cross-pose cache lifetime mutant must change the retained root result');
const result={passed:true,base,fixture,scope:'Reconstructed complete second-approach pose, four bounded root solves, not full-route closure',
 provenance:{collisionSha256:createHash('sha256').update(currentSource).digest('hex'),
  poseSha256:createHash('sha256').update(readFileSync(resolve(fixture,'05-second-approach-pose.json'))).digest('hex'),
  gameSha256:createHash('sha256').update(readFileSync(resolve(fixture,'game.json'))).digest('hex'),
  counting:'Entry counts in transient instrumented modules; supportSweepFraction calls nest inside contactFraction. Totals count function entries, not unique physical probes.'},
 meshes:pose.meshes.length,triangles:pose.meshes.reduce((n,m)=>n+(m.index?.length??m.position.length/3)/3,0),
 old,current,queriesBefore:sum(old),queriesAfter:sum(current),defaultOffParity:true,
 staleLifetimeNegativeKilled:true,correctRepeat,staleRepeat:stale,
 lifetime:'Fresh exact-translation answers for each synchronous projectPosedBody invocation; no retained pose/world/transform entries'};
writeFileSync(out,JSON.stringify(result,null,2));console.log(JSON.stringify(result));
