// CPU-only: node tools/dragon-evaluation-regression.mjs OUTPUT_DIR [IMMUTABLE184621_BASELINE_DIR]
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
 assert.equal(capture.metadata.meshes.filter(m=>m.ownership==='accepted-snapshot').length,66);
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
 const phase=capture.metadata.controls.flapPhase;
 d.flight.input.turn=-1;d.flight.flapBurst();
 collision.beginStep(d.flight);d.update(h,{captureEvaluation:true});
 const changedEnvelope=collision.protectObject(d.group,d.flight),changedAccepted=actorTriangles(d.group);
 const nextLive=liveState(),nextCapture=d.captureEvaluation(),next=nextCapture.evaluate();
 worldEqual(next.worldTriangles,changedAccepted);
 writeFileSync(out+'dragon-next-phase.f64',bytes(next.worldTriangles));
 assert.notEqual(nextCapture.metadata.controls.flapPhase,phase);
 assert.notEqual(Buffer.compare(bytes(next.worldTriangles),bytes(b.worldTriangles)),0);
 worldEqual(capture.evaluate().worldTriangles,b.worldTriangles,'Old capture must survive later live phase/rig integration');
 assert.deepEqual(liveState(),nextLive);
 d.update(0);assert.throws(()=>d.captureEvaluation(),/Capture requires/);
 worldEqual(capture.evaluate().worldTriangles,b.worldTriangles,'Old capture must survive live lag reset');
 const sha=data=>createHash('sha256').update(Buffer.from(data.buffer,data.byteOffset,data.byteLength)).digest('hex');
 const report={status:'DRAGON_CAPTURED_ENDPOINT_CALLER_INTEGRATION_PASS',
  referenceParity:reference?'IMMUTABLE184621_EXACT':'NOT_REQUESTED',
  firstSha256:sha(b.worldTriangles),secondSha256:sha(capture.evaluate().worldTriangles),
  triangles:capture.metadata.triangleCount,meshes:70,recomputedMembranes:4,
  ownedNonMembraneSnapshots:66,liveStateUntouched:true,metadataImmutable:true,outputIsolated:true,
  override:{changedMeshes,sha256:sha(changed.worldTriangles),repeatExact:true},
  nextPhase:{before:phase,after:nextCapture.metadata.controls.flapPhase,
   sha256:sha(next.worldTriangles),acceptedExact:true,envelope:changedEnvelope},
  sourceSha256:Object.fromEntries(['src/dragon/dragon.js','src/dragon/parts.js'].map(p=>[p,createHash('sha256').update(readFileSync(root+'/'+p)).digest('hex')])),
  remainingOwnershipGaps:['Non-membrane geometry is an owned accepted snapshot, not procedural replay',
   'World transforms are captured endpoint transforms, not flight integration',
   'Rib pose, support/landing blend and all flight controls have no alternate-input replay here',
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
