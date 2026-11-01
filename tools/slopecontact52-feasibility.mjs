import * as T from 'three';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {Dragon} from '../src/dragon/dragon.js';
import {createCollision} from '../src/world/collision.js';
import {installStanceFeedback} from '../src/assettrial/stancefeedback44-pose.js';
import {createCompactFoldTrial} from '../src/assettrial/compactfold45.js';
import {rectangle,meshFor,witness} from './slopecontact52-witness.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const surfaces=[rectangle('registered-finite-floor',[0,20,0],[1,0,0],[0,0,1],16,16),
 rectangle('authored-slope-z',[0,21,8],[1,0,0],[0,-.3,1],12,8*Math.hypot(1,.3))];
const rows=[];
for(let sample=0;sample<=20;sample++){
 const pitch=-.5+sample*.05,c=createCollision({sources:surfaces.map(meshFor)});
 const d=new Dragon({lod:'near',start:new T.Vector3(0,28,3),ground:()=>-40,collision:c}),f=d.flight;
 const stance=installStanceFeedback(d,new EventTarget()),fold=createCompactFoldTrial(d);
 stance.setEnabled(true);fold.setEnabled(true);f.perch();f._perchedUpdate(5);
 f.pitch=pitch;f.roll=0;f._snapshot();
 // Feasibility proposal only. Never accepted into a game or presented as safe.
 for(let i=0;i<8;i++)d.repose(1);
 const physical=witness(d.group,surfaces),paws=[0,1,2,3].map(leg=>{
  let minimum=Infinity,covered=0;d.group.traverseVisible(o=>{if(o.isMesh&&new RegExp('^(toe|footclaw)'+leg).test(o.name)){
   const w=witness(o,surfaces);minimum=Math.min(minimum,w.minimum);covered+=w.covered;}});
  return {minimum,covered};});
 rows.push({pitch,root:f.position.toArray(),physical,paws,stance:JSON.parse(JSON.stringify(stance.state))});
 writeFileSync(resolve(out,'feasibility.json'),JSON.stringify({status:'PROPOSALS ONLY',rows},null,2));
 console.log(pitch,physical.minimum,physical.worst?.actorMesh,paws.map(p=>p.minimum));
}
