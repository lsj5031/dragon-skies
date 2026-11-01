import * as T from 'three';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {Dragon} from '../src/dragon/dragon.js';
import {createCollision} from '../src/world/collision.js';
import {installStanceFeedbackWithExactSupport} from '../src/assettrial/exactpaw45-pose.js';
import {createCompactFoldTrial} from '../src/assettrial/compactfold45.js';
import {rectangle,meshFor,witness} from './slopecontact52-witness.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const report={status:'RUNNING',fixtures:[]},save=()=>writeFileSync(resolve(out,'pose.json'),JSON.stringify(report,null,2));
for(const candidate of [false,true]){
 const surfaces=[rectangle('registered-finite-floor',[0,20,0],[1,0,0],[0,0,1],16,16),
  rectangle('authored-slope-z',[0,21,8],[1,0,0],[0,-.3,1],12,8*Math.hypot(1,.3))];
 const c=createCollision({sources:surfaces.map(meshFor)}),d=new Dragon({
  lod:'near',start:new T.Vector3(0,28,3),ground:()=>-40,collision:c});
 const f=d.flight;d.repose(0);c.beginStep(f);c.protectObject(d.group,f);c.usePosedBodyEnvelope(f);
 c.beginStep(f);c.protectObject(d.group,f);c.useAcceptedPoseTransaction(f);c.useContactAwareAdvancement(f);
 const exact=installStanceFeedbackWithExactSupport(d,new EventTarget()),fold=createCompactFoldTrial(d);
 exact.setEnabled(true);fold.setEnabled(true);f.finiteSupportLanding=candidate;
 const row={candidate,start:[0,28,3],rows:[]};report.fixtures.push(row);save();
 f.perch();
 for(let i=0;i<720;i++){
  c.beginStep(f);c.beginPose(d);d.update(1/120);const envelope=c.protectObject(d.group,f);
  if(i%20===0||i===719){
   const paws=[0,1,2,3].map(leg=>{let minimum=Infinity,covered=0;
    d.group.traverseVisible(o=>{if(o.isMesh&&new RegExp('^(toe|footclaw)'+leg).test(o.name)){
     const w=witness(o,surfaces);minimum=Math.min(minimum,w.minimum);covered+=w.covered;}});
    return {minimum,covered};});
   row.rows.push({step:i,root:f.position.toArray(),pitch:f.pitch,roll:f.roll,envelope,
    physical:witness(d.group,surfaces),paws,allInBand:paws.every(p=>p.covered&&p.minimum>=0&&p.minimum<=.03),
    support:JSON.parse(JSON.stringify(exact.state))});save();
  }
 }
 const meshes=[];d.group.traverseVisible(o=>{if(o.isMesh)meshes.push({name:o.name,
  position:Array.from(o.geometry.attributes.position.array),index:o.geometry.index?Array.from(o.geometry.index.array):null,
  matrix:o.matrixWorld.toArray()});});
 writeFileSync(resolve(out,`candidate-${candidate}-pose.json`),JSON.stringify({meshes,surfaces:surfaces.map(s=>({
  ...s,center:s.center.toArray(),u:s.u.toArray(),v:s.v.toArray(),normal:s.normal.toArray()}))}));
 console.log(JSON.stringify({candidate,last:row.rows.at(-1)}));exact.dispose();fold.dispose();
}
report.status=report.fixtures[1].rows.at(-1).allInBand?'PASS':'FAIL';save();
