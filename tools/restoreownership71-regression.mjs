import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import * as T from 'three';
const base='899c726e3508ca0e5bf859fc8ba2f53a352f4c6c';
const root=new URL('../',import.meta.url).pathname;
const source=readFileSync(new URL('../src/world/collision.js',import.meta.url),'utf8');
async function load(code){
 code=code.replace("from 'three'",`from ${JSON.stringify(import.meta.resolve('three'))}`)
  .replace('    if (reuseResponse) {','    if (reuseResponse) { globalThis.__reuseHits++;')
  .replace('    const solidCorrection = () => {','    const solidCorrection = () => { globalThis.__solidCalls++;')
  .replace('        const s = worldCover[i], old = s.previous;',
   '        const s = worldCover[i], old = s.previous; globalThis.__finalSweepVisits++;');
 return (await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))).createCollision;
}
const baseline=execFileSync('git',['-C',root,'show',`${base}:src/world/collision.js`],{encoding:'utf8'});
const before=await load(baseline);
const after=await load(source);
const stable=value=>JSON.parse(JSON.stringify(value,(k,v)=>
 ['ms','buildMs','solveMs','snapshotMs','transactionMs'].includes(k)?undefined:v));
function run(create,enabled=true){
 globalThis.__reuseHits=0;
 globalThis.__solidCalls=0;globalThis.__finalSweepVisits=0;
 const floor=new T.Mesh(new T.PlaneGeometry(16,16));floor.rotation.x=-Math.PI/2;
 const wall=new T.Mesh(new T.PlaneGeometry(8,8));wall.rotation.y=Math.PI/2;wall.position.x=.6;
 const group=new T.Group();group.position.set(0,.1,0);
 for(const [name,dy] of [['body',.2],['toe0',0]]){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([-.1,dy,0,.1,dy,0,0,dy,.1],3));
  g.setIndex([0,1,2]);const m=new T.Mesh(g);m.name=name;group.add(m);
 }
 const f={position:group.position.clone(),state:{},arrivalRevision:0,targetAlt:1,
  verticalSpeed:0,speed:1,pitch:0,heading:0,finiteSupportLanding:true,perched:false};
 const c=create({sources:[floor,wall],geometricCoverRefinement:enabled});
 c.beginStep(f);c.protectObject(group,f);c.usePosedBodyEnvelope(f);
 f.position.set(0,.1,0);group.position.copy(f.position);
 c.beginStep(f);c.protectObject(group,f);c.useAcceptedPoseTransaction(f);c.useContactAwareAdvancement(f);
 let release=null;
 const rows=[];
 for(let i=0;i<24;i++){
  if(i===5)release=c.useExactLimbSupport(f);
  if(i===9){release();release=null;}
  if(i===12)release=c.useExactLimbSupport(f);
  if(i===15){f.perched=true;}
  if(i===18){release?.();release=null;f.perched=false;}
  if(i===19)group.children[1].position.y-=.1;
  if(i===4||i===10)group.children[1].position.z+=.05;
  if(i===7||i===13){
   const p=group.children[1].geometry.attributes.position;
   p.setY(0,p.getY(0)+.003);p.needsUpdate=true;
  }
  if(i===11){group.children[1].geometry.index.setX(0,1);group.children[1].geometry.index.needsUpdate=true;}
  c.beginStep(f);group.position.copy(f.position);
  c.beginPose({flight:f,group});
  const p=group.children[0].geometry.attributes.position;
  for(let j=0;j<p.count;j++)p.setX(j,p.getX(j)+2);
  p.needsUpdate=true;
  const envelope=c.protectObject(group,f);
  rows.push(stable({root:f.position.toArray(),envelope,covers:c.inspectTriangleCovers(f),
   sweep:c.inspectRootSweep(f,f.position),positions:group.children.map(m=>Array.from(m.geometry.attributes.position.array)),
   matrices:group.children.map(m=>m.matrixWorld.toArray())}));
 }
 release?.();return {rows,hits:globalThis.__reuseHits,
  solidCalls:globalThis.__solidCalls,finalSweepVisits:globalThis.__finalSweepVisits};
}
const old=run(before),current=run(after);
assert.deepEqual(current.rows,old.rows,'exact70 full response, restored geometry, transforms, covers and sweep parity');
assert(old.hits>0,'exact70 cache reuse must actually execute');
assert.equal(current.hits,0,'expensive response key owner must be removed');
assert(current.solidCalls>old.solidCalls,'response is recomputed instead of constructing a full cover key');
assert.equal(current.finalSweepVisits,old.finalSweepVisits,'complete final sweep work is not eliminated');
assert(current.rows.every(r=>r.envelope.poseRejected),'failed proposals and rollback must execute');
assert.deepEqual(run(after,false).rows,run(before,false).rows,'default-OFF exact70 parity');
assert.equal(globalThis.__reuseHits,0,'default-OFF must not reuse');
const stale=baseline.replace(
 'responseInput.length === savedResponse.input.length &&\n      responseInput.every((value, i) => Object.is(value, savedResponse.input[i]))','true');
assert.notEqual(stale,baseline,'stale mutant must change the guard');
const mutant=run(await load(stale));
assert(JSON.stringify(mutant.rows)!==JSON.stringify(old.rows),'unsafe stale-cache mutant must be killed');
// A restored geometry snapshot is not a token for the accepted cover partition.
// This deliberately unsafe mutant reuses the accepted publication without
// proving current matrices, source refit state or persistent child partitions.
const traversalStart=source.indexOf('    group.traverseVisible(o => {');
const traversalEnd=source.indexOf('    const built = performance.now();',traversalStart);
assert(traversalStart>=0 && traversalEnd>traversalStart,'locate the complete refit owner');
const stalePublication=source.slice(0,traversalStart)+`
    if(restored && history.covers){
      for(const accepted of history.covers){
        worldCover[coverCount++]={...accepted,center:accepted.center.clone(),
          previous:accepted.saved?.get(accepted.source),matrix:accepted.matrix?.clone()};
        maxRadius=Math.max(maxRadius,accepted.r);
      }
      limbMinimum=history.limbMinimum;
    } else {
`+source.slice(traversalStart,traversalEnd)+'\n    }\n'+source.slice(traversalEnd);
const staleRefit=run(await load(stalePublication));
assert(JSON.stringify(staleRefit.rows)!==JSON.stringify(current.rows),
 'unsafe accepted-publication full-refit bypass must be killed');
const result={passed:true,base,steps:current.rows.length,baselineReuseHits:old.hits,reuseHits:current.hits,
 solidCallsBefore:old.solidCalls,solidCallsAfter:current.solidCalls,
 finalSweepVisitsBefore:old.finalSweepVisits,finalSweepVisitsAfter:current.finalSweepVisits,
 failedProposalRollback:true,supportReleaseRebind:true,movingWorldTransforms:true,
 geometryAndIndexMutation:true,defaultOffParity:true,unsafeStaleCacheMutantKilled:true,
 unsafeRestoredRefitBypassKilled:true,
 scope:'Remove measured negative-gain key owner; complete refit, terrain, response and final sweep retained; full refit bypass not implemented'};
writeFileSync(process.argv[2],JSON.stringify(result,null,2));console.log(result);
