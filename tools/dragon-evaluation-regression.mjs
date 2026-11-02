// CPU-only: node tools/dragon-evaluation-regression.mjs OUTPUT_DIR [BASE184621] [BASE6F3A38F]
import {registerHooks} from 'node:module';
const target=new URL('./nonlinear-intratick-regression.mjs',import.meta.url).href;
const appended=String.raw`
{
 const bytes=data=>Buffer.from(data.buffer,data.byteOffset,data.byteLength);
 const worldEqual=(a,b,message)=>assert.equal(Buffer.compare(bytes(a),bytes(b)),0,message);
 const clone=(value,seen=new Map())=>{
  if(!value||typeof value!=='object')return value;
  if(value.clone)return value.clone();
  if(ArrayBuffer.isView(value))return value.slice();
  if(seen.has(value))return seen.get(value);
  const result=Array.isArray(value)?[]:{};seen.set(value,result);
  for(const [k,v]of Object.entries(value))result[k]=clone(v,seen);
  return result;
 };
 function liveState(){
  const nodes=[];d.group.traverse(node=>{
   const g=node.geometry;
   nodes.push({name:node.name,visible:node.visible,position:node.position.toArray(),
    quaternion:node.quaternion.toArray(),scale:node.scale.toArray(),
    matrix:node.matrix.elements.slice(),world:node.matrixWorld.elements.slice(),
    dirty:node.matrixWorldNeedsUpdate,
    attributes:g?Object.fromEntries(Object.entries(g.attributes).map(([k,a])=>[k,{data:a.array.slice(),version:a.version}])):null,
    index:g?.index?.array.slice(),sphere:g?.boundingSphere?.clone()});
  });
  const flight=Object.fromEntries(Object.entries(d.flight).filter(([k])=>k!=='collision'));
  return {flight:clone(flight),rig:clone(d.rig),nodes,
   support:[d._supportBlend,d._supportArrivalRevision],
   fingers:d.wings.flatMap(w=>w.fingers).map(t=>clone(t._frames)),
   sheets:d.wings.flatMap(w=>[w.mem,w.memArm]).map(m=>clone(Object.fromEntries(
    ['_prev','_cur','_lagOrigin','_lagNormal','_lagAxis','_lagTangent','_hingeReady','_palette','_lagShape','_tmp','_dir'].map(k=>[k,m[k]]))))};
 }
 const baselineDir=process.argv[3];
 const reference=baselineDir?readFileSync(baselineDir+'/after.f64'):null;
 if(reference){
  const receipt=JSON.parse(readFileSync(baselineDir+'/nonlinear-intratick.json','utf8'));
  for(const p of ['src/dragon/dragon.js','src/dragon/parts.js']){
   const original=execFileSync('git',['-C',root,'show','184621d:'+p]);
   assert.equal(createHash('sha256').update(original).digest('hex'),receipt.sourceHashes[p]);
  }
  assert.equal(createHash('sha256').update(reference).digest('hex'),receipt.bufferHashes.after);
  assert.equal(Buffer.compare(Buffer.from(after.buffer),reference),0,'Normal accepted arithmetic must match immutable184621');
 }
 const liveBefore=liveState(),poseOwner=d._poseEvaluation;
 const capture=d.captureEvaluation(),a=capture.evaluate(),b=capture.evaluate();
 worldEqual(a.worldTriangles,after);
 worldEqual(b.worldTriangles,a.worldTriangles);
 assert.deepEqual(liveState(),liveBefore,'Capture and evaluations must not mutate live actor');
 assert.equal(d._poseEvaluation,poseOwner);
 assert.equal(capture.metadata.triangleCount,79088);
 assert.equal(capture.metadata.meshes.length,70);
 assert.equal(capture.metadata.meshes.filter(m=>m.ownership==='membrane-recomputed').length,4);
 assert.equal(capture.metadata.meshes.filter(m=>m.ownership==='finger-recomputed').length,8);
 assert.equal(capture.metadata.meshes.filter(m=>m.ownership==='accepted-snapshot').length,58);
 if(process.argv[4]){
  const saved=JSON.parse(readFileSync(process.argv[4]+'/nonlinear-intratick.json','utf8'));
  for(const p of ['src/dragon/dragon.js','src/dragon/anatomy.js','src/dragon/parts.js'])
   assert.equal(createHash('sha256').update(execFileSync('git',['-C',root,'show','6f3a38f:'+p])).digest('hex'),saved.sourceHashes[p]);
  assert.equal(Buffer.compare(bytes(b.worldTriangles),readFileSync(process.argv[4]+'/dragon-evaluated-first.f64')),0);
 }
 assert.throws(()=>{capture.metadata.controls.flapPhase+=.1;},TypeError);
 assert.throws(()=>{capture.metadata.meshes[0].matrixWorld[12]+=1;},TypeError);
 for(const [name,data]of [['first',a.worldTriangles],['second',b.worldTriangles]])
  writeFileSync(out+'dragon-evaluated-'+name+'.f64',Buffer.from(data.buffer));
 a.worldTriangles[0]+=1;
 worldEqual(capture.evaluate().worldTriangles,b.worldTriangles,'Returned buffers must be isolated');
 const override={membrane0:{sag:.75}};
 const changed=capture.evaluate(override),changedAgain=capture.evaluate(override);
 worldEqual(changed.worldTriangles,changedAgain.worldTriangles);
 const changedMeshes=capture.metadata.meshes.filter(m=>{
  const start=m.firstTriangle*9,end=start+m.triangleCount*9;
  return b.worldTriangles.subarray(start,end).some((v,i)=>v!==changed.worldTriangles[start+i]);
 }).map(m=>m.name);
 assert.deepEqual(changedMeshes,['membrane0'],'A real membrane control override must recompute only its sheet');
 writeFileSync(out+'dragon-override.f64',bytes(changed.worldTriangles));
 writeFileSync(out+'dragon-metadata.json',JSON.stringify(capture.metadata,null,2));
 assert.deepEqual(override,{membrane0:{sag:.75}});
 worldEqual(capture.evaluate().worldTriangles,b.worldTriangles,'Overrides must not alter captured options/history');
 assert.deepEqual(liveState(),liveBefore,'Override evaluations must not touch the live rig');
 const fingerControls={flapPhase:capture.metadata.controls.flapPhase+.6};
 const fingerChanged=capture.evaluate({}, {fingerControls});
 worldEqual(fingerChanged.worldTriangles,capture.evaluate({}, {fingerControls}).worldTriangles);
 const changedFingers=capture.metadata.meshes.filter(m=>{
  const start=m.firstTriangle*9,end=start+m.triangleCount*9;
  return b.worldTriangles.subarray(start,end).some((v,i)=>v!==fingerChanged.worldTriangles[start+i]);
 }).map(m=>m.name);
 const fingerMeshes=capture.metadata.meshes.filter(m=>m.ownership==='finger-recomputed');
 assert.deepEqual(changedFingers,fingerMeshes.map(m=>m.name),'Alternate phase must procedurally move all and only finger tubes');
 const alternate=make(new T.Vector3(...capture.metadata.rootPosition));
 alternate.flight.position.fromArray(capture.metadata.rootPosition);
 alternate.flight.quaternion.fromArray(capture.metadata.rootQuaternion);
 alternate.flight.t=capture.metadata.time;
 Object.assign(alternate.flight.controls,capture.metadata.controls,fingerControls);
 alternate.repose(0);
 const alternateWorld=actorTriangles(alternate.group);
 writeFileSync(out+'dragon-finger-real-caller.f64',bytes(alternateWorld));
 for(const mesh of fingerMeshes){
  const start=mesh.firstTriangle*9,end=start+mesh.triangleCount*9;
  worldEqual(fingerChanged.worldTriangles.subarray(start,end),alternateWorld.subarray(start,end),
   'Detached fingers must match the real Dragon caller under alternate phase');
 }
 assert.deepEqual(fingerControls,{flapPhase:capture.metadata.controls.flapPhase+.6});
 assert.throws(()=>capture.evaluate({flapPhase:1}),/whole-actor control/);
 assert.throws(()=>capture.evaluate({}, {controls:{flapPhase:1}}),/scoped fingerControls/);
 assert.throws(()=>capture.evaluate({}, {fingerControls:{bones:1}}),/Unsupported rig control/);
 assert.throws(()=>capture.evaluate({}, {fingerControls:{toString:0}}),/Unsupported rig control/);
 assert.throws(()=>capture.evaluate({}, {fingerControls:{flapPhase:NaN}}),/Unsupported rig control/);
 worldEqual(capture.evaluate().worldTriangles,b.worldTriangles);
 assert.deepEqual(liveState(),liveBefore,'Detached rig/tube recomputation must leave live family and rig untouched');
 writeFileSync(out+'dragon-finger-phase.f64',bytes(fingerChanged.worldTriangles));
 const phase=capture.metadata.controls.flapPhase;
 d.flight.input.turn=-1;d.flight.flapBurst();
 collision.beginStep(d.flight);d.update(h,{captureEvaluation:true});
 const changedEnvelope=collision.protectObject(d.group,d.flight),changedAccepted=actorTriangles(d.group);
 const nextLive=liveState(),nextCapture=d.captureEvaluation(),next=nextCapture.evaluate();
 worldEqual(next.worldTriangles,changedAccepted);
 if(process.argv[4])assert.equal(Buffer.compare(bytes(next.worldTriangles),readFileSync(process.argv[4]+'/dragon-next-phase.f64')),0);
 writeFileSync(out+'dragon-next-phase.f64',bytes(next.worldTriangles));
 assert.notEqual(nextCapture.metadata.controls.flapPhase,phase);
 assert.notEqual(Buffer.compare(bytes(next.worldTriangles),bytes(b.worldTriangles)),0);
 worldEqual(capture.evaluate().worldTriangles,b.worldTriangles,'Old capture must survive later live phase/rig integration');
 assert.deepEqual(liveState(),nextLive);
 d.update(0);assert.throws(()=>d.captureEvaluation(),/Capture requires/);
 worldEqual(capture.evaluate().worldTriangles,b.worldTriangles,'Old capture must survive live lag reset');
 const coarse=new Dragon({lod:'far',behaviour:'player',seed:2.1,
  start:new T.Vector3(0,60,0),ground:()=>0});
 coarse.update(0);coarse.update(h,{captureEvaluation:true});
 const coarseDirty=coarse.group.matrixWorldNeedsUpdate,coarseCapture=coarse.captureEvaluation();
 assert.equal(coarse.group.matrixWorldNeedsUpdate,coarseDirty);
 const coarseWorld=coarseCapture.evaluate().worldTriangles;
 worldEqual(coarseWorld,actorTriangles(coarse.group),'Coarse finger sampling must also preserve its normal caller');
 worldEqual(coarseCapture.evaluate().worldTriangles,coarseWorld);
 const sha=data=>createHash('sha256').update(Buffer.from(data.buffer,data.byteOffset,data.byteLength)).digest('hex');
 const report={status:'DRAGON_CAPTURED_ENDPOINT_CALLER_INTEGRATION_PASS',
  referenceParity:reference?'IMMUTABLE184621_EXACT':'NOT_REQUESTED',
  prior6fParity:process.argv[4]?'IMMUTABLE6F3A38F_EXACT':'NOT_REQUESTED',
  firstSha256:sha(b.worldTriangles),secondSha256:sha(capture.evaluate().worldTriangles),
  triangles:capture.metadata.triangleCount,meshes:70,recomputedMembranes:4,
  recomputedFingers:8,ownedOtherSnapshots:58,liveStateUntouched:true,metadataImmutable:true,outputIsolated:true,
  fingerControl:{controls:fingerControls,changedMeshes:changedFingers,
   sha256:sha(fingerChanged.worldTriangles),repeatExact:true,realCallerExact:true},
  coarse:{triangles:coarseCapture.metadata.triangleCount,acceptedExact:true,repeatExact:true},
  override:{changedMeshes,sha256:sha(changed.worldTriangles),repeatExact:true},
  nextPhase:{before:phase,after:nextCapture.metadata.controls.flapPhase,
   sha256:sha(next.worldTriangles),acceptedExact:true,envelope:changedEnvelope},
  sourceSha256:Object.fromEntries(['src/dragon/dragon.js','src/dragon/anatomy.js','src/dragon/parts.js'].map(p=>[p,createHash('sha256').update(readFileSync(root+'/'+p)).digest('hex')])),
  remainingOwnershipGaps:['58 other meshes remain owned accepted snapshots, not procedural replay',
   'World transforms are captured endpoint transforms, not flight integration',
   'Detached rig kinematics drives fingers only; support/landing and flight integration remain live-only',
   'Finger control alternatives do not update membranes, leading bones, claws or the rest of the actor',
   'Membrane option overrides do not pose bones or other meshes'],
  acceptance:false,CPUstrict:'FAILED',strictoutside:'OPEN',continuousFullrig:'OPEN'};
 writeFileSync(out+'dragon-evaluation.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify(report,null,2));
}`;
registerHooks({load(url,context,next){
 const result=next(url,context);if(url!==target)return result;
 const source=String(result.source),marker='collision.beginStep(d.flight);d.update(h);';
 if(!source.includes(marker))throw Error('Accepted tick owner marker missing');
 return {...result,source:source.replace(marker,'assert.throws(()=>d.captureEvaluation(),/Capture requires/);\ncollision.beginStep(d.flight);d.update(h,{captureEvaluation:true});')+'\n'+appended};
}});
await import(target);
