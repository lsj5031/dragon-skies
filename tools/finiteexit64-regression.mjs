import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import * as T from 'three';
import {createCollision} from '../src/world/collision.js';

const out=resolve(process.argv[2]);
const base='4246ac43862a82d0908da6fd5722e505089589a0';
const source=execFileSync('git',['-C',new URL('../',import.meta.url).pathname,
 'show',`${base}:src/world/collision.js`],{encoding:'utf8'})
 .replace("from 'three'",`from ${JSON.stringify(import.meta.resolve('three'))}`);
const old=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).createCollision;
function run(create,enabled=true,ceiling=false){
 const floor=new T.Mesh(new T.PlaneGeometry(10,10));floor.rotation.x=Math.PI/2;
 const wall=new T.Mesh(new T.PlaneGeometry(10,10));wall.position.z=.1;
 const sources=[floor,wall];
 if(ceiling){
  const roof=new T.Mesh(new T.PlaneGeometry(10,10));roof.rotation.x=Math.PI/2;
  roof.position.y=.09;sources.push(roof);
 }
 const group=new T.Group();group.position.y=.05;
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute([0,0,0,.01,0,0,0,.01,0],3));
 const mesh=new T.Mesh(geometry);mesh.name='anonymous';group.add(mesh);
 const f={position:group.position.clone(),state:{},arrivalRevision:0,
  finiteSupportLanding:true,perched:false,verticalSpeed:0,targetAlt:1,speed:1,pitch:.1};
 const c=create({sources,geometricCoverRefinement:enabled});
 c.beginStep(f);c.protectObject(group,f);c.usePosedBodyEnvelope(f);
 f.position.set(0,.05,0);group.position.copy(f.position);c.beginStep(f);c.protectObject(group,f);
 c.useAcceptedPoseTransaction(f);c.useContactAwareAdvancement(f);
 const before=f.position.clone(),move=new T.Vector3(.002,.01,.15);
 const sweep=v=>c.inspectRootSweep(f,before.clone().add(v));
 const ascent=sweep(new T.Vector3(0,move.y,0));
 const requested=sweep(move);
 let lo=0,hi=1;
 if(!ascent.blockers.length)for(let i=0;i<20;i++){
  const t=(lo+hi)/2;
  if(sweep(new T.Vector3(move.x*t,move.y,move.z*t)).blockers.length)hi=t;else lo=t;
 }
 c.beginStep(f);f.position.add(move);c.resolve(f,1/120);
 const actual=f.position.clone().sub(before),remaining=sweep(actual).blockers.length;
 assert(requested.blockers.length,'wall blocks full request');
 assert.equal(remaining,0,'original direct complete sweep accepts response');
 assert(actual.length()<=move.length()+1e-9,'no added travel');
 assert(actual.y<=move.y+1e-9,'no added lift');
 if(!ceiling){
  assert.equal(ascent.blockers.length,0);
  assert(Math.abs(actual.y-move.y)<1e-9,'commanded feasible ascent retained');
 }
 return {actual:actual.toArray(),feasibleFraction:lo,feasibleForward:lo*move.z,
  ascentBlocked:ascent.blockers.length,remaining,covers:requested.covers,
  firstBlocker:requested.blockers[0]};
}
const before=run(old),after=run(createCollision),roof=run(createCollision,true,true);
assert(after.actual[2]>before.actual[2]+.01,'nearest floor must not discard feasible wall approach');
assert(after.actual[2]>=after.feasibleForward-.0001,'bounded search retains proven feasible forward motion');
assert.equal(after.actual[0],.002,'retain the already-feasible wall tangent');
assert.deepEqual(run(createCollision,false),run(old,false),'default-OFF exact parity');
const result={passed:true,base,before,after,roof,noLift:true,noAddedTravel:true,
 removalNegativeKilled:before.actual[2]<after.feasibleForward-.01,defaultOffParity:true};
writeFileSync(out,JSON.stringify(result,null,2));console.log(JSON.stringify(result));
