import assert from 'node:assert/strict';
import * as T from 'three';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {Dragon} from '../src/dragon/dragon.js';
import {createCollision} from '../src/world/collision.js';
import {createCompactFoldTrial} from '../src/assettrial/compactfold45.js';
import {installStanceFeedbackWithExactSupport} from '../src/assettrial/exactpaw45-pose.js';
import {rectangle,meshFor,witness} from './contactaccept48-witness.mjs';

const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const hash=b=>createHash('sha256').update(b).digest('hex');
const report={status:'RUNNING',started:new Date().toISOString(),fixtures:[],checks:[],
 sources:Object.fromEntries(['src/world/collision.js','src/dragon/dragon.js',
 'src/assettrial/compactfold45.js','src/assettrial/exactpaw45-pose.js',
 'src/assettrial/stancefeedback44-pose.js','tools/contactaccept48-witness.mjs',
 'tools/contactaccept48-physical.mjs'].map(p=>[p,hash(readFileSync(new URL('../'+p,import.meta.url)))]))};
const save=()=>writeFileSync(resolve(out,'physical.json'),JSON.stringify(report,null,2)+'\n');
const check=(name,passed,data)=>{report.checks.push({name,passed,data});save();};

// Pin triangle-interior/finite-edge detection: every vertex is outside the
// small footprint, but the complete triangle crosses it.
const tiny=rectangle('tiny-finite-surface',[0,0,0],[1,0,0],[0,0,1],1,1);
const g=new T.BufferGeometry().setFromPoints([
 new T.Vector3(-2,-1,-2),new T.Vector3(2,1,-2),new T.Vector3(0,0,2)]);
const probe=new T.Mesh(g);probe.name='interior-only-crossing';
const edgeControl=witness(probe,[tiny]);
check('oracle detects interior crossing missed by vertex-only tests',!edgeControl.clear&&edgeControl.crossings>0,edgeControl);

for(const [name,start,slope]of [
 ['ascending-x-finite-edge',[4,28,0],rectangle('authored-slope-x',[8,21,0],[1,.25,0],[0,0,1],8*Math.hypot(1,.25),12)],
 ['descending-z-finite-edge',[0,28,3],rectangle('authored-slope-z',[0,21,8],[1,0,0],[0,-.3,1],12,8*Math.hypot(1,.3))]
]){
 const floor=rectangle('registered-finite-floor',[0,20,0],[1,0,0],[0,0,1],16,16);
 const surfaces=[floor,slope],solids=surfaces.map(meshFor);
 const collision=createCollision({sources:solids});
 const d=new Dragon({lod:'near',start:new T.Vector3(...start),ground:()=>-40,collision});
 const f=d.flight;
 // The production game poses before its first contact registration. A fresh
 // constructor's mesh buffers are not yet a presented pose at the start root.
 d.repose(0);
 collision.beginStep(f);collision.protectObject(d.group,f);
 collision.usePosedBodyEnvelope(f);
 collision.beginStep(f);collision.protectObject(d.group,f);
 collision.useAcceptedPoseTransaction(f);collision.useContactAwareAdvancement(f);
 const exact=installStanceFeedbackWithExactSupport(d,new EventTarget()),fold=createCompactFoldTrial(d);
 exact.setEnabled(true);fold.setEnabled(true);
 const row={name,start,surfaces:surfaces.map(s=>({...s,center:s.center.toArray(),u:s.u.toArray(),v:s.v.toArray(),normal:s.normal.toArray()})),observations:[]};
 report.fixtures.push(row);save();
 function observe(phase,i,envelope){
   const physical=witness(d.group,surfaces);
   row.observations.push({phase,step:i,root:f.position.toArray(),perched:f.perched,
    heading:f.heading,controls:{...d.controls},envelope,physical});
   save();console.log(name,phase,i,physical.minimum,physical.worst?.actorMesh);
 }
 function steps(n,phase){
   for(let i=0;i<n;i++){
    collision.beginStep(f);collision.beginPose(d);d.update(1/120);
    const envelope=collision.protectObject(d.group,f);
    if(i%20===0||i===n-1)observe(phase,i,envelope);
   }
 }
 const entryEnvelope=collision.protectObject(d.group,f);
 observe('entry',0,entryEnvelope);
 check(name+' exemption is registered to flat floor, not adversary slope',
  JSON.stringify(entryEnvelope.exactLimbSupport?.normal)===JSON.stringify([0,1,0]),entryEnvelope.exactLimbSupport);
 f.perch();steps(240,'support-boundary-settle');
 const snapshot=[],objects=[];
 d.group.traverse(o=>objects.push({name:o.name,type:o.type,p:o.position.toArray(),q:o.quaternion.toArray(),s:o.scale.toArray(),visible:o.visible}));
 d.group.traverseVisible(o=>{if(o.isMesh)snapshot.push({name:o.name,
  position:Array.from(o.geometry.attributes.position.array),
  p:o.position.toArray(),q:o.quaternion.toArray(),s:o.scale.toArray()});});
 writeFileSync(resolve(out,name+'-pose.json'),JSON.stringify({
  group:{p:d.group.position.toArray(),q:d.group.quaternion.toArray(),s:d.group.scale.toArray()},
  objects,meshes:snapshot,surfaces:row.surfaces,witness:witness(d.group,surfaces)}));
 // Deliberately propose penetration of a real current limb against the
 // noncoplanar surface while retaining the original floor registration.
 let selected=null,best=Infinity;
 d.group.traverseVisible(o=>{
  if(!o.isMesh||!/^toe\d/.test(o.name))return;
  const w=witness(o,[slope]);
  if(w.covered&&w.minimum<best){best=w.minimum;selected=o;}
 });
 collision.beginStep(f);collision.beginPose(d);
 let lateralProposal=null;
 if(!selected){
  selected=d.group.getObjectByName('toe0-0');
  assert(selected,'actual source toe mesh required');
  const box=new T.Box3().setFromObject(selected,true),center=box.getCenter(new T.Vector3());
  lateralProposal=new T.Vector3(slope.center.x-center.x,0,slope.center.z-center.z);
  const local=lateralProposal.clone().applyMatrix3(new T.Matrix3().setFromMatrix4(d.group.matrixWorld.clone().invert()));
  selected.position.add(local);d.group.updateMatrixWorld(true);
  best=witness(selected,[slope]).minimum;
 }
 if(selected){
  const localNormal=slope.normal.clone().transformDirection(d.group.matrixWorld.clone().invert());
  selected.position.addScaledVector(localNormal,-best-.05);d.group.updateMatrixWorld(true);
  const proposed=witness(d.group,surfaces),envelope=collision.protectObject(d.group,f);
  const presented=witness(d.group,surfaces);
  row.nonCoplanarAdversary={actor:selected.name,lateralProposal:lateralProposal?.toArray()??null,proposed,presented,envelope};
  check(name+' noncoplanar limb penetration does not inherit floor exemption',
    !proposed.clear&&presented.clear&&(envelope.poseRejected||envelope.displacement>0),row.nonCoplanarAdversary);
 }else check(name+' slope actually overlaps a current limb',false);
 // Actual current geometry without collision authorization, a real failing
 // negative control. Restore only our own temporary root translation.
 const saved=d.group.position.clone();d.group.position.y-=12;
 row.negativeControl=witness(d.group,surfaces);
 d.group.position.copy(saved);d.group.updateMatrixWorld(true);
 check(name+' actual unprotected penetrating pose is red',!row.negativeControl.clear,row.negativeControl);
 f.takeOff();steps(24,'takeoff');
 const heading=f.heading;f.input={turn:1,pitch:0,sprint:false,manual:true};
 steps(120,'turning');row.headingChange=f.heading-heading;
 check(name+' actual controller turning',Math.abs(row.headingChange)>.01,row.headingChange);
 f.input={turn:0,pitch:0,sprint:false,manual:false};
 f.perch();steps(240,'second-perch');
 check(name+' complete posed triangles clear finite floor and noncoplanar slope',
  row.observations.every(o=>o.physical.clear&&o.physical.triangles===79088&&o.physical.hidden===0),
  {observations:row.observations.length,minimum:Math.min(...row.observations.map(o=>o.physical.minimum))});
 check(name+' support boundary was actually covered',row.observations.some(o=>o.physical.covered>0));
 // No surface under this x,z: registration must fail closed.
 exact.setEnabled(false);let outsideError=null;
 try{collision.useExactLimbSupport(f,40,40);}catch(e){outsideError=e.message;}
 check(name+' no registration outside finite authored solids',!!outsideError,outsideError);
 fold.dispose();exact.dispose();save();
}
report.status=report.checks.every(c=>c.passed)?'PASS':'FAIL';
report.finished=new Date().toISOString();save();
console.log(report.status,JSON.stringify(report.checks.map(({name,passed})=>({name,passed}))));
assert.equal(report.status,'PASS','physical failures retained in physical.json');
