// CPU-only: node tools/dragon-evaluation-regression.mjs OUTPUT_DIR [BASE184621] [BASE6F3A38F] [BASEFF399F0] [BASE3D50930] [BASED238D6A] [BASE1258A4C] [BASE55880B1] [BASE5D9ED17] [OLD_JAW_CALLER] [BASEBB04448] [OLD_HEAD_CALLER] [BASE78036FC] [OLD_NECK_CALLER] [BASE029AB8B] [OLD_CREST_CALLER] [BASEA019AEA] [OLD_SPINE_CALLER] [BASE1FCC0A2] [OLD_ROOT_CALLER] [--require-controller-replay]
import {registerHooks} from 'node:module';
const target=new URL('./nonlinear-intratick-regression.mjs',import.meta.url).href;
const appended=String.raw`
{
 const bytes=data=>Buffer.from(data.buffer,data.byteOffset,data.byteLength);
 const worldEqual=(a,b,message='World buffers must be byte-identical')=>assert.equal(Buffer.compare(bytes(a),bytes(b)),0,message);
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
   support:[d._supportBlend,d._supportArrivalRevision],oralState:clone(d._oralWriter?.state),oralInputs:clone(d._oralWriter?.inputs),
   tubes:[...d.wings.flatMap(w=>[w.lead,...w.fingers,...(w.tendon?[w.tendon]:[])]),...d.legs.flatMap(l=>[l.tube,...l.toes])].map(t=>clone(t._frames)),
   sheets:d.wings.flatMap(w=>[w.mem,w.memArm]).map(m=>clone(Object.fromEntries(
    ['_prev','_cur','_lagOrigin','_lagNormal','_lagAxis','_lagTangent','_hingeReady','_palette','_lagShape','_tmp','_dir'].map(k=>[k,m[k]]))))};
 }
 const SpikeStrip=d.spikes.constructor;
 const crestInputsFor=actor=>({
  ...Object.fromEntries(['body','bodyUp','bodySide','bodyTangent'].map(key=>[key,clone(actor.rig.j[key])])),
  radiiY:actor._prof.radiiY.slice()
 });
 function crestEvaluation(owner,inputs){
  let geometry;const set=SpikeStrip.prototype.set;
  SpikeStrip.prototype.set=function(...args){
   const result=set.apply(this,args);
   if(this.name==='crest'){assert.equal(geometry,undefined);geometry=this.geometry.clone();}
   return result;
  };
  try{
   const value=owner.evaluate({},inputs===undefined?{}:{crestInputs:inputs});
   assert(geometry,'Crest evaluation must call the actual SpikeStrip writer');
   return {value,geometry};
  }finally{SpikeStrip.prototype.set=set;}
 }
 function assertCrestAttributes(g,actual){
  assert.deepEqual(Object.keys(g.attributes),Object.keys(actual.attributes));
  for(const key of Object.keys(g.attributes)){
   assert.equal(g.attributes[key].itemSize,actual.attributes[key].itemSize);
   worldEqual(g.attributes[key].array,actual.attributes[key].array,'Exact crest attribute '+key);
  }
  worldEqual(g.index.array,actual.index.array,'Exact crest index');
 }
 function crestRange(owner,world){
  const mesh=owner.metadata.meshes.find(m=>m.name==='crest'),lo=mesh.firstTriangle*9;
  return world.subarray(lo,lo+mesh.triangleCount*9);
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
 assert.equal(capture.metadata.meshes.filter(m=>m.ownership==='leading-recomputed').length,2);
 assert.equal(capture.metadata.meshes.filter(m=>m.ownership==='tendon-recomputed').length,2);
 assert.equal(capture.metadata.meshes.filter(m=>m.ownership==='wing-claw-recomputed').length,10);
 assert.equal(capture.metadata.meshes.filter(m=>m.ownership==='leg-recomputed').length,4);
 assert.equal(capture.metadata.meshes.filter(m=>m.ownership==='toe-recomputed').length,12);
 assert.equal(capture.metadata.meshes.filter(m=>m.ownership==='foot-claw-recomputed').length,12);
 assert.equal(capture.metadata.meshes.filter(m=>m.ownership==='oral-recomputed').length,2);
 assert.equal(capture.metadata.meshes.filter(m=>m.ownership==='jaw-rigid-recomputed').length,4);
 assert.equal(capture.metadata.meshes.filter(m=>m.ownership==='upper-head-recomputed').length,8);
 assert.equal(capture.metadata.meshes.filter(m=>m.ownership==='body-recomputed').length,1);
 assert.equal(capture.metadata.meshes.filter(m=>m.ownership==='crest-recomputed').length,1);
 assert.equal(capture.metadata.meshes.filter(m=>m.ownership==='accepted-snapshot').length,0);
 assert.equal(capture.metadata.legSupportApplied,false);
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
 const wingControls={flapPhase:capture.metadata.controls.flapPhase+.6,wingFold:.82};
 worldEqual(capture.evaluate({}, {wingControls:{}}).worldTriangles,b.worldTriangles,
  'Rebinding the captured target without changed controls must remain endpoint-exact');
 const Tube=d.wings[0].lead.constructor;
 const Geometry=d.wings[0].claw.geometry.constructor;
 function familyEvaluation(controls){
  const geometries=new Map(),claws=new Map(),set=Tube.prototype.set,dispose=Geometry.prototype.dispose;
  Tube.prototype.set=function(...args){
   const result=set.apply(this,args);
   if(/^(leading|tendon)[01]$/.test(this.name))geometries.set(this.name,this.geometry.clone());
   return result;
  };
  Geometry.prototype.dispose=function(){
   if(/^(wingclaw[01]|fingerclaw[01]-[0-3])$/.test(this.name))claws.set(this.name,this.clone());
   return dispose.call(this);
  };
  try{return {value:capture.evaluate({}, {wingControls:controls}),geometries,claws};}
  finally{Tube.prototype.set=set;Geometry.prototype.dispose=dispose;}
 }
 const familyFirst=familyEvaluation(wingControls),wingChanged=familyFirst.value;
 worldEqual(wingChanged.worldTriangles,capture.evaluate({}, {wingControls}).worldTriangles);
 const wingMeshes=capture.metadata.meshes.filter(m=>['membrane-recomputed','finger-recomputed','leading-recomputed','tendon-recomputed','wing-claw-recomputed'].includes(m.ownership));
 const changedWings=capture.metadata.meshes.filter(m=>{
  const start=m.firstTriangle*9,end=start+m.triangleCount*9;
  return b.worldTriangles.subarray(start,end).some((v,i)=>v!==wingChanged.worldTriangles[start+i]);
 }).map(m=>m.name);
 assert.deepEqual(changedWings,wingMeshes.map(m=>m.name),'Scoped wing pose must drive exactly twenty-six ranges including ten claws');
 const independent=make(position);
 collision.beginStep(independent.flight);collision.protectObject(independent.group,independent.flight);
 worldEqual(actorTriangles(independent.group),before,'Independent caller must start with exact original pre-transition state');
 independent.flight.update(h);
 Object.assign(independent.flight.controls,capture.metadata.controls,wingControls);
 const fan=independent.wings[0].mem,updateFan=fan.update;
 let target,evaluateTarget,rawRibs,rawOptions;
 fan.update=function(ribs,options,dt){
  rawRibs=clone(ribs);rawOptions=clone(options);
  target=this.constructor.captureTarget(rawRibs,rawOptions);
  evaluateTarget=this.captureEvaluation(ribs,options,dt);
  return updateFan.call(this,ribs,options,dt);
 };
 independent.repose(h);fan.update=updateFan;
 const wingCaller=actorTriangles(independent.group);
 for(const mesh of wingMeshes){
  const start=mesh.firstTriangle*9,end=start+mesh.triangleCount*9;
  worldEqual(wingChanged.worldTriangles.subarray(start,end),wingCaller.subarray(start,end),
   'Scoped wing ranges must match real caller with the SAME pre-transition lag and dt');
 }
 const familyNames=['leading0','tendon0','leading1','tendon1'];
 function assertFamilyAttributes(geometries,actor){
  for(const tube of actor.wings.flatMap(w=>[w.lead,...(w.tendon?[w.tendon]:[])])){
   const geometry=geometries.get(tube.name);assert(geometry,'Missing detached family geometry '+tube.name);
   for(const k of Object.keys(tube.geometry.attributes))
    worldEqual(geometry.attributes[k].array,tube.geometry.attributes[k].array,'Shared tube caller attribute '+tube.name+'/'+k);
   worldEqual(geometry.index.array,tube.geometry.index.array,'Shared tube caller index '+tube.name);
  }
 }
 assertFamilyAttributes(familyFirst.geometries,independent);
 const clawMeshes=capture.metadata.meshes.filter(m=>m.ownership==='wing-claw-recomputed');
 const clawNodes=actor=>actor.wings.flatMap(w=>[w.claw,...w.tipClaws]);
 function assertClawAttributes(geometries,actor){
  assert.equal(geometries.size,10,'All ten detached claws must own evaluated geometry');
  for(const node of clawNodes(actor)){
   const geometry=geometries.get(node.name);assert(geometry,'Missing detached claw '+node.name);
   assert.deepEqual(Object.keys(geometry.attributes),Object.keys(node.geometry.attributes));
   for(const k of Object.keys(node.geometry.attributes))
    worldEqual(geometry.attributes[k].array,node.geometry.attributes[k].array,'Claw local attribute '+node.name+'/'+k);
   worldEqual(geometry.index.array,node.geometry.index.array,'Claw local index '+node.name);
  }
 }
 assertClawAttributes(familyFirst.claws,independent);
 function legEvaluation(owner,options={}){
  const geometries=new Map(),toes=new Map(),footClaws=new Map(),set=Tube.prototype.set,dispose=Geometry.prototype.dispose;
  Tube.prototype.set=function(...args){
   const result=set.apply(this,args);
   if(/^leg[0-3]$/.test(this.name))geometries.set(this.name,this.geometry.clone());
   if(/^toe[0-3]-[0-2]$/.test(this.name))toes.set(this.name,this.geometry.clone());
   return result;
  };
  Geometry.prototype.dispose=function(){
   if(/^footclaw[0-3]-[0-2]$/.test(this.name))footClaws.set(this.name,this.clone());
   return dispose.call(this);
  };
  try{return {value:owner.evaluate({},options),geometries,toes,footClaws};}
  finally{Tube.prototype.set=set;Geometry.prototype.dispose=dispose;}
 }
 function assertLegAttributes(geometries,actor){
  assert.equal(geometries.size,4);
  for(const leg of actor.legs){
   const tube=leg.tube,geometry=geometries.get(tube.name);
   assert(geometry,'Missing procedural leg '+tube.name);
   for(const k of Object.keys(tube.geometry.attributes))
    worldEqual(geometry.attributes[k].array,tube.geometry.attributes[k].array,'Procedural leg caller attribute '+tube.name+'/'+k);
   worldEqual(geometry.index.array,tube.geometry.index.array,'Procedural leg index '+tube.name);
  }
 }
 const legDefault=legEvaluation(capture);assertLegAttributes(legDefault.geometries,d);
 function assertFeetAttributes(result,actor){
  const toes=actor.legs.flatMap(l=>l.toes),claws=actor.legs.flatMap(l=>l.claws);
  assert.equal(result.toes.size,toes.length);assert.equal(result.footClaws.size,12);
  for(const part of [...toes,...claws]){
   const geometry=part.geometry,owned=(part.name.startsWith('toe')?result.toes:result.footClaws).get(part.name);
   assert(owned,'Missing procedural foot geometry '+part.name);
   assert.deepEqual(Object.keys(owned.attributes),Object.keys(geometry.attributes));
   for(const k of Object.keys(geometry.attributes))
    worldEqual(owned.attributes[k].array,geometry.attributes[k].array,'Real foot caller attribute '+part.name+'/'+k);
   worldEqual(owned.index.array,geometry.index.array,'Real foot caller index '+part.name);
  }
 }
 assertFeetAttributes(legDefault,d);
 worldEqual(capture.evaluate({}, {legControls:{}}).worldTriangles,b.worldTriangles,'Unchanged raw leg controls must remain endpoint exact');
 function jawEvaluation(owner,options={}){
  const geometries=new Map(),dispose=Geometry.prototype.dispose;
  Geometry.prototype.dispose=function(){
   if(['jaw','chin','tongue','lowerTeeth','mouth','commissures'].includes(this.name))
    geometries.set(this.name,this.clone());
   return dispose.call(this);
  };
  try{return {value:owner.evaluate({},options),geometries};}
  finally{Geometry.prototype.dispose=dispose;}
 }
 function assertJawAttributes(result,actor){
  assert.equal(result.geometries.size,6);
  for(const [name,geometry]of result.geometries){
   const live=actor.headGroup.getObjectByName(name).geometry;
   assert.deepEqual(Object.keys(geometry.attributes),Object.keys(live.attributes));
   for(const key of Object.keys(live.attributes))
    worldEqual(geometry.attributes[key].array,live.attributes[key].array,'Jaw real caller attribute '+name+'/'+key);
   worldEqual(geometry.index.array,live.index.array,'Jaw real caller index '+name);
  }
 }
 const jawMeshes=capture.metadata.meshes.filter(m=>['jaw-rigid-recomputed','oral-recomputed'].includes(m.ownership));
 const jawDefault=jawEvaluation(capture);assertJawAttributes(jawDefault,d);
 const jawControls={jaw:.95},jawChanged=jawEvaluation(capture,{jawControls});
 worldEqual(jawChanged.value.worldTriangles,capture.evaluate({}, {jawControls}).worldTriangles);
 worldEqual(capture.evaluate({}, {jawControls:{}}).worldTriangles,b.worldTriangles);
 const changedJaw=capture.metadata.meshes.filter(m=>{
  const lo=m.firstTriangle*9,hi=lo+m.triangleCount*9;
  return b.worldTriangles.subarray(lo,hi).some((v,k)=>v!==jawChanged.value.worldTriangles[lo+k]);
 }).map(m=>m.name);
 assert.deepEqual(changedJaw,jawMeshes.map(m=>m.name),'Jaw controls must move exactly six articulated meshes');
 const jawCaller=make(position);
 collision.beginStep(jawCaller.flight);collision.protectObject(jawCaller.group,jawCaller.flight);
 worldEqual(actorTriangles(jawCaller.group),before);
 jawCaller.flight.update(h);Object.assign(jawCaller.flight.controls,capture.metadata.controls,jawControls);
 jawCaller.repose(h);
 const jawCallerWorld=actorTriangles(jawCaller.group);
 for(const mesh of jawMeshes){
  const lo=mesh.firstTriangle*9,hi=lo+mesh.triangleCount*9;
  worldEqual(jawChanged.value.worldTriangles.subarray(lo,hi),jawCallerWorld.subarray(lo,hi),'Jaw positive-history real caller range '+mesh.name);
 }
 assertJawAttributes(jawChanged,jawCaller);
 const jawHash=data=>createHash('sha256').update(bytes(data)).digest('hex');
 const jawAttributeSha256=Object.fromEntries([...jawChanged.geometries].map(([name,g])=>[name,{
  ...Object.fromEntries(Object.entries(g.attributes).map(([key,a])=>[key,jawHash(a.array)])),index:jawHash(g.index.array)}]));
 if(process.argv[11]){
  const old=JSON.parse(readFileSync(process.argv[11]+'/original-jaw-caller.json','utf8'));
  assert.equal(createHash('sha256').update(execFileSync('git',['-C',root,'show','5d9ed17:src/dragon/dragon.js'])).digest('hex'),old.sourceSha256);
  assert.equal(Buffer.compare(bytes(jawCallerWorld),readFileSync(process.argv[11]+'/original-jaw-real-caller.f64')),0,'Unmodified5d9 jaw counterfactual production caller');
  assert.deepEqual(jawAttributeSha256,old.attributes,'Unmodified5d9 jaw counterfactual local attributes and indices');
 }
 assert.throws(()=>capture.evaluate({}, {jawControls:{headYaw:.2}}),/Unsupported scoped jaw control/);
 assert.throws(()=>capture.evaluate({}, {jawControls:{jaw:NaN}}),/Unsupported rig control/);
 assert.throws(()=>capture.evaluate({}, {jawControls:0}),/controls object/);
 assert.throws(()=>capture.evaluate({}, {jawControls:[]}),/controls object/);
 assert.throws(()=>capture.evaluate({}, {jawControls,legControls:{}}),/cannot be mixed/);
 assert.throws(()=>capture.evaluate({}, {jawControls,wingControls}),/cannot be mixed/);
 assert.throws(()=>capture.evaluate(override,{jawControls}),/cannot be mixed/);
 const jawHistory=()=>{
  const actor=new Dragon({lod:'near',behaviour:'player',seed:2.1,start:new T.Vector3(0,60,0),ground:()=>0});
  actor.update(0);actor.controls.jaw=.7;actor.repose(h);return actor;
 };
 const history=jawHistory();
 history.controls.jaw=.7+.00012/.72;history._applyPose(h,true);
 const historyCapture=history.captureEvaluation(),historyDefault=jawEvaluation(historyCapture);
 worldEqual(historyDefault.value.worldTriangles,actorTriangles(history.group),'Jaw history default endpoint exact');
 assertJawAttributes(historyDefault,history);
 const historyCaller=jawHistory(),nearJaw=.7+.00005/.72;
 historyCaller.controls.jaw=nearJaw;historyCaller.repose(h);
 const historyChanged=jawEvaluation(historyCapture,{jawControls:{jaw:nearJaw}});
 assertJawAttributes(historyChanged,historyCaller);
 assert.notEqual(Buffer.compare(bytes(historyDefault.geometries.get('mouth').attributes.position.array),
  bytes(historyChanged.geometries.get('mouth').attributes.position.array)),0,'Pretransition threshold fixture must distinguish updated and retained cavity');
 for(const mesh of jawMeshes){
  const lo=mesh.firstTriangle*9,hi=lo+mesh.triangleCount*9;
  worldEqual(historyChanged.value.worldTriangles.subarray(lo,hi),actorTriangles(historyCaller.group).subarray(lo,hi),'Pretransition jaw threshold caller '+mesh.name);
 }
 history.controls.jaw=1;history.repose(h);
 worldEqual(historyCapture.evaluate().worldTriangles,historyDefault.value.worldTriangles,'Oral pretransition state must survive later live updates');
 const nonProcedural=jawHistory();nonProcedural.headAssetStatus='loaded';
 nonProcedural._applyPose(h,true);
 const nonProceduralCapture=nonProcedural.captureEvaluation();
 worldEqual(nonProceduralCapture.evaluate().worldTriangles,actorTriangles(nonProcedural.group));
 assert.throws(()=>nonProceduralCapture.evaluate({}, {jawControls}),/procedural oral articulation family/);
 writeFileSync(out+'dragon-jaw-controls.f64',bytes(jawChanged.value.worldTriangles));
 writeFileSync(out+'dragon-jaw-real-caller.f64',bytes(jawCallerWorld));
 const upperHeadNames=['skull','upperTeeth','horns','frill','nostrils','eyes','lids','glints'];
 const headMeshes=capture.metadata.meshes.filter(m=>['upper-head-recomputed','oral-recomputed','jaw-rigid-recomputed'].includes(m.ownership));
 assert.equal(headMeshes.length,14);
 function headEvaluation(owner,options={}){
  const geometries=new Map(),body={geometry:null},dispose=Geometry.prototype.dispose;
  Geometry.prototype.dispose=function(){
   if(this.name==='body')body.geometry=this.clone();
   if(headMeshes.some(m=>m.name===this.name))geometries.set(this.name,this.clone());
   return dispose.call(this);
  };
  try{return {value:owner.evaluate({},options),geometries,body:body.geometry};}
  finally{Geometry.prototype.dispose=dispose;}
 }
 function assertHeadAttributes(result,actor){
  assert.equal(result.geometries.size,14);
  for(const [name,g]of result.geometries){
   const live=actor.headGroup.getObjectByName(name).geometry;
   assert.deepEqual(Object.keys(g.attributes),Object.keys(live.attributes));
   for(const key of Object.keys(live.attributes))
    worldEqual(g.attributes[key].array,live.attributes[key].array,'Head real caller attribute '+name+'/'+key);
   worldEqual(g.index.array,live.index.array,'Head real caller index '+name);
  }
 }
 function assertBodyAttributes(result,actor){
  assert(result.body,'Missing evaluated body neck geometry');
  const live=actor.bodyTube.geometry;
  assert.deepEqual(Object.keys(result.body.attributes),Object.keys(live.attributes));
  for(const key of Object.keys(live.attributes))
   worldEqual(result.body.attributes[key].array,live.attributes[key].array,'Exact body neck attribute '+key);
  worldEqual(result.body.index.array,live.index.array,'Exact body neck index');
 }
 const headDefault=headEvaluation(capture);assertHeadAttributes(headDefault,d);assertBodyAttributes(headDefault,d);
 const headControls={headPitch:.27,headYaw:-.36,headRoll:.18};
 const headChanged=headEvaluation(capture,{headControls});
 worldEqual(headChanged.value.worldTriangles,capture.evaluate({}, {headControls}).worldTriangles);
 worldEqual(capture.evaluate({}, {headControls:{}}).worldTriangles,b.worldTriangles);
 const changedHead=capture.metadata.meshes.filter(m=>{
  const lo=m.firstTriangle*9,hi=lo+m.triangleCount*9;
  return b.worldTriangles.subarray(lo,hi).some((v,k)=>v!==headChanged.value.worldTriangles[lo+k]);
 }).map(m=>m.name);
 assert.deepEqual(changedHead,capture.metadata.meshes.filter(m=>m.name==='body'||headMeshes.includes(m)).map(m=>m.name),'Head controls must move the body neck and all fourteen head meshes together');
 const headCaller=make(position);
 collision.beginStep(headCaller.flight);collision.protectObject(headCaller.group,headCaller.flight);
 worldEqual(actorTriangles(headCaller.group),before);
 headCaller.flight.update(h);Object.assign(headCaller.controls,capture.metadata.controls,headControls);headCaller.repose(h);
 const headCallerWorld=actorTriangles(headCaller.group);
 for(const mesh of headMeshes){
  const lo=mesh.firstTriangle*9,hi=lo+mesh.triangleCount*9;
  worldEqual(headChanged.value.worldTriangles.subarray(lo,hi),headCallerWorld.subarray(lo,hi),'Head positive-history caller range '+mesh.name);
 }
 assertHeadAttributes(headChanged,headCaller);assertBodyAttributes(headChanged,headCaller);
 worldEqual(headChanged.value.worldTriangles,headCallerWorld,'Exact neck writer must close the complete finite head-control caller fixture');
 const headAttributeSha256=Object.fromEntries([...headChanged.geometries].map(([name,g])=>[name,{
  ...Object.fromEntries(Object.entries(g.attributes).map(([key,a])=>[key,jawHash(a.array)])),index:jawHash(g.index.array)}]));
 if(process.argv[13]){
  const old=JSON.parse(readFileSync(process.argv[13]+'/original-head-caller.json','utf8'));
  assert.equal(createHash('sha256').update(execFileSync('git',['-C',root,'show','bb04448:src/dragon/dragon.js'])).digest('hex'),old.sourceSha256);
  assert.deepEqual(old.headControls,headControls);
  assert.equal(Buffer.compare(bytes(headCallerWorld),readFileSync(process.argv[13]+'/original-head-real-caller.f64')),0,'Unmodifiedbb04 head counterfactual caller');
  assert.deepEqual(headAttributeSha256,old.attributes,'Unmodifiedbb04 head local attributes and indices');
 }
 const bodyMesh=capture.metadata.meshes.find(m=>m.name==='body');
 let headBodyResidual=0,headBodyChangedCoordinates=0;
 for(let k=bodyMesh.firstTriangle*9;k<(bodyMesh.firstTriangle+bodyMesh.triangleCount)*9;k++){
  const delta=Math.abs(headChanged.value.worldTriangles[k]-headCallerWorld[k]);
  headBodyResidual=Math.max(headBodyResidual,delta);if(delta)headBodyChangedCoordinates++;
 }
 assert.equal(headBodyResidual,0,'Exact shared neck writer must eliminate the measured stitching residual');
 assert.equal(headBodyChangedCoordinates,0);
 const neckFirst=(d.bodyRings-8)*d.bodyTube.sides,neckEnd=d.bodyRings*d.bodyTube.sides;
 for(const [key,attribute]of Object.entries(headDefault.body.attributes)){
  const alternate=headChanged.body.attributes[key];
  if(['position','normal'].includes(key)){
   worldEqual(attribute.array.subarray(0,neckFirst*attribute.itemSize),alternate.array.subarray(0,neckFirst*attribute.itemSize),'Body outside neck prefix '+key);
   worldEqual(attribute.array.subarray(neckEnd*attribute.itemSize),alternate.array.subarray(neckEnd*attribute.itemSize),'Body outside neck suffix '+key);
  }else worldEqual(attribute.array,alternate.array,'Head controls leave other body attributes unchanged '+key);
 }
 const neckAttributeSha256=result=>Object.fromEntries([...Object.entries(result.body.attributes),['index',result.body.index]].map(([key,a])=>[key,jawHash(a.array)]));
 if(process.argv[15]){
  const old=JSON.parse(readFileSync(process.argv[15]+'/original-neck-caller.json','utf8'));
  assert.equal(createHash('sha256').update(execFileSync('git',['-C',root,'show','78036fc:src/dragon/dragon.js'])).digest('hex'),old.sourceSha256);
  assert.equal(old.changedCoordinates,6480);assert(old.residual>1e-6);
  assert.equal(Buffer.compare(bytes(headChanged.value.worldTriangles),readFileSync(process.argv[15]+'/original-neck-head-caller.f64')),0,'BEFORE-edit original complete neck caller buffer');
  for(const [prefix,result]of [['body-default',headDefault],['body-head',headChanged]])
   for(const [key,attribute]of [...Object.entries(result.body.attributes),['index',result.body.index]])
    assert.equal(Buffer.compare(bytes(attribute.array),readFileSync(process.argv[15]+'/'+prefix+'-'+key+'.bin')),0,'BEFORE-edit body geometry '+prefix+'/'+key);
 }
 const actualHeadChanges=capture.metadata.meshes.filter(m=>{
  const lo=m.firstTriangle*9,hi=lo+m.triangleCount*9;
  return b.worldTriangles.subarray(lo,hi).some((v,k)=>v!==headCallerWorld[lo+k]);
 }).map(m=>m.name);
 assert.deepEqual(actualHeadChanges,capture.metadata.meshes.filter(m=>m.name==='body'||headMeshes.includes(m)).map(m=>m.name));
 for(const bad of [0,[],null])assert.throws(()=>capture.evaluate({}, {headControls:bad}),/controls object/);
 assert.throws(()=>capture.evaluate({}, {headControls:{neckPitch:.4}}),/Unsupported scoped head control/);
 assert.throws(()=>capture.evaluate({}, {headControls:{headYaw:NaN}}),/Unsupported rig control/);
 for(const extra of [{jawControls},{legControls:{}},{wingControls},{fingerControls}])
  assert.throws(()=>capture.evaluate({}, {headControls,...extra}),/cannot be mixed/);
 assert.throws(()=>capture.evaluate(override,{headControls}),/cannot be mixed/);
 assert.throws(()=>nonProceduralCapture.evaluate({}, {headControls}),/procedural head pose family/);
 writeFileSync(out+'dragon-head-controls.f64',bytes(headChanged.value.worldTriangles));
 writeFileSync(out+'dragon-head-real-caller.f64',bytes(headCallerWorld));
 const legControls={frontLegTuck:.12,hindLegTuck:.23,frontLegReach:.55};
 const legChanged=legEvaluation(capture,{legControls});
 worldEqual(legChanged.value.worldTriangles,capture.evaluate({}, {legControls}).worldTriangles);
 const limbMeshes=capture.metadata.meshes.filter(m=>['leg-recomputed','toe-recomputed','foot-claw-recomputed'].includes(m.ownership));
 const changedLegs=capture.metadata.meshes.filter(m=>{
  const lo=m.firstTriangle*9,hi=lo+m.triangleCount*9;
  return b.worldTriangles.subarray(lo,hi).some((v,k)=>v!==legChanged.value.worldTriangles[lo+k]);
 }).map(m=>m.name);
 assert.deepEqual(changedLegs,limbMeshes.map(m=>m.name),'Leg controls must move all twenty-eight leg/toe/foot ranges');
 const legCaller=make(position);
 collision.beginStep(legCaller.flight);collision.protectObject(legCaller.group,legCaller.flight);
 worldEqual(actorTriangles(legCaller.group),before);
 legCaller.flight.update(h);Object.assign(legCaller.flight.controls,capture.metadata.controls,legControls);
 legCaller.repose(h);
 const legCallerWorld=actorTriangles(legCaller.group);
 for(const mesh of limbMeshes){
  const lo=mesh.firstTriangle*9,hi=lo+mesh.triangleCount*9;
  worldEqual(legChanged.value.worldTriangles.subarray(lo,hi),legCallerWorld.subarray(lo,hi),'Leg positive-history real caller range '+mesh.name);
 }
 assertLegAttributes(legChanged.geometries,legCaller);
 assertFeetAttributes(legChanged,legCaller);
 assert.throws(()=>capture.evaluate({}, {legControls:{wingFold:.5}}),/Unsupported scoped leg control/);
 assert.throws(()=>capture.evaluate({}, {legControls:{frontLegTuck:NaN}}),/Unsupported rig control/);
 assert.throws(()=>capture.evaluate({}, {legControls:0}),/controls object/);
 assert.throws(()=>capture.evaluate({}, {legControls,wingControls}),/cannot be mixed/);
 const supported=make(position);supported._supportBlend=.6;
 supported.update(h,{captureEvaluation:true});
 const fittedCapture=supported.captureEvaluation(),fittedWorld=actorTriangles(supported.group);
 assert.equal(fittedCapture.metadata.legSupportApplied,true,'Exercise actual loaded support fitting');
 const fitted=legEvaluation(fittedCapture);
 worldEqual(fitted.value.worldTriangles,fittedWorld,'Captured post-support leg inputs must preserve actual fitted caller');
 assertLegAttributes(fitted.geometries,supported);
 assertFeetAttributes(fitted,supported);
 const fittedJaw=jawEvaluation(fittedCapture);assertJawAttributes(fittedJaw,supported);
 const fittedCrest=crestEvaluation(fittedCapture);assertCrestAttributes(fittedCrest.geometry,supported.spikes.geometry);
 worldEqual(fittedCrest.value.worldTriangles,fittedWorld);fittedCrest.geometry.dispose();
 const fittedHead=headEvaluation(fittedCapture);assertHeadAttributes(fittedHead,supported);assertBodyAttributes(fittedHead,supported);
 const fittedHeadCaller=make(position);fittedHeadCaller._supportBlend=.6;
 fittedHeadCaller.flight.update(h);Object.assign(fittedHeadCaller.controls,fittedCapture.metadata.controls,headControls);fittedHeadCaller.repose(h);
 const fittedHeadChanged=headEvaluation(fittedCapture,{headControls});
 worldEqual(fittedHeadChanged.value.worldTriangles,actorTriangles(fittedHeadCaller.group),'Fitted support head/neck caller fixture exact');
 assertBodyAttributes(fittedHeadChanged,fittedHeadCaller);assertHeadAttributes(fittedHeadChanged,fittedHeadCaller);
 fittedHead.body.dispose();fittedHeadChanged.body.dispose();for(const geometry of fittedHeadChanged.geometries.values())geometry.dispose();
 for(const geometry of fittedHead.geometries.values())geometry.dispose();
 for(const geometry of fittedJaw.geometries.values())geometry.dispose();
 const pureSupported=supported.rig.captureEvaluation(supported.flight.controls,supported.flight.t)();
 let supportResidual=0;
 for(let i=0;i<4;i++)for(let k=0;k<4;k++)
  supportResidual=Math.max(supportResidual,supported.rig.j.legs[i].joints[k].distanceTo(pureSupported.legs[i].joints[k]));
 assert(supportResidual>1e-6,'Support boundary must be substantive, not an inactive fixture');
 assert.throws(()=>fittedCapture.evaluate({}, {legControls}),/inactive support fitting/);
 supported.rig.j.legs[0].joints[1].x+=.5;
 worldEqual(fittedCapture.evaluate().worldTriangles,fittedWorld,'Fitted joint capture must own post-support inputs');
 supported.rig.j.legs[0].claws[0].pos.x+=.25;
 supported.rig.j.legs[0].claws[0].quat.setFromAxisAngle(new T.Vector3(0,1,0),.37);
 worldEqual(fittedCapture.evaluate().worldTriangles,fittedWorld,'Fitted foot positions and quaternions must be owned');
 supported.rig.j.head.pos.x+=.3;supported.rig.j.head.quat.setFromAxisAngle(new T.Vector3(0,1,0),.43);
 worldEqual(fittedCapture.evaluate().worldTriangles,fittedWorld,'Head pose capture must own actual position and quaternion inputs');
 assert.deepEqual(liveState(),liveBefore);
 writeFileSync(out+'dragon-leg-controls.f64',bytes(legChanged.value.worldTriangles));
 writeFileSync(out+'dragon-leg-real-caller.f64',bytes(legCallerWorld));
 writeFileSync(out+'dragon-legs-supported.f64',bytes(fittedWorld));
 // The captured fan evaluator still owns the original positive-history transition.
 const geometry=evaluateTarget({},target);
 for(const k of Object.keys(fan.geometry.attributes))
  worldEqual(geometry.attributes[k].array,fan.geometry.attributes[k].array,'Owned target attribute '+k);
 assert(Object.isFrozen(target));
 rawRibs[1][1].x+=2;rawOptions.hinge.wrist.x+=2;
 const escaped=target.snapshot(fan.ribs,fan.spans);escaped.ribs[1][1].x+=3;
 escaped.options.hinge.wrist.x+=3;
 const isolated=evaluateTarget({},target);
 worldEqual(isolated.attributes.position.array,geometry.attributes.position.array,'Target must own ribs and hinge and return detached snapshots');
 assert.throws(()=>evaluateTarget({},{}),/owned membrane target/);
 const validTarget=target.snapshot(fan.ribs,fan.spans);
 assert.throws(()=>evaluateTarget({},fan.constructor.captureTarget(validTarget.ribs.slice(1),validTarget.options)),/topology/);
 assert.throws(()=>fan.constructor.captureTarget(rawRibs,{hinge:{}}),/complete hinge frame/);
 const badRibs=clone(rawRibs);badRibs[0][0].x=NaN;
 assert.throws(()=>fan.constructor.captureTarget(badRibs,rawOptions),/finite rib points/);
 geometry.dispose();isolated.dispose();
 independent.repose(0);
 const resetWing=actorTriangles(independent.group);let lagResidual=0;
 for(const mesh of wingMeshes.filter(m=>m.ownership==='membrane-recomputed')){
  const start=mesh.firstTriangle*9,end=start+mesh.triangleCount*9;
  for(let i=start;i<end;i++)lagResidual=Math.max(lagResidual,Math.abs(wingCaller[i]-resetWing[i]));
 }
 assert(lagResidual>1e-6,'Positive transition must preserve history, not substitute zero-dt lag reset');
 // Tubes are stateless: a separate stripe probe needs no additional lag replay.
 const stripeControls={...wingControls,flapPhase:2.8};
 const stripeFamily=familyEvaluation(stripeControls);
 Object.assign(independent.flight.controls,stripeControls);independent.repose(0);
 assertFamilyAttributes(stripeFamily.geometries,independent);
 assert.throws(()=>capture.evaluate({}, {wingControls,fingerControls}),/cannot be mixed/);
 assert.throws(()=>capture.evaluate(override,{wingControls}),/cannot be mixed/);
 assert.throws(()=>capture.evaluate({}, {wingControls:{neckPitch:1}}),/Unsupported scoped wing control/);
 assert.throws(()=>capture.evaluate({}, {wingControls:0}),/controls object/);
 assert.deepEqual(liveState(),liveBefore);
 worldEqual(capture.evaluate().worldTriangles,b.worldTriangles);
 writeFileSync(out+'dragon-wing-phase.f64',bytes(wingChanged.worldTriangles));
 writeFileSync(out+'dragon-wing-real-caller.f64',bytes(wingCaller));
 if(process.argv[5]){
  const saved=JSON.parse(readFileSync(process.argv[5]+'/dragon-evaluation.json','utf8'));
  for(const p of ['src/dragon/dragon.js','src/dragon/anatomy.js','src/dragon/parts.js'])
   assert.equal(createHash('sha256').update(execFileSync('git',['-C',root,'show','ff399f0:'+p])).digest('hex'),saved.sourceSha256[p]);
  assert.equal(Buffer.compare(bytes(b.worldTriangles),readFileSync(process.argv[5]+'/dragon-evaluated-first.f64')),0);
 }
 if(process.argv[6]){
  const saved=JSON.parse(readFileSync(process.argv[6]+'/dragon-evaluation.json','utf8'));
  for(const p of ['src/dragon/dragon.js','src/dragon/anatomy.js','src/dragon/parts.js'])
   assert.equal(createHash('sha256').update(execFileSync('git',['-C',root,'show','3d50930:'+p])).digest('hex'),saved.sourceSha256[p]);
  assert.equal(Buffer.compare(bytes(b.worldTriangles),readFileSync(process.argv[6]+'/dragon-evaluated-first.f64')),0,'Immutable3d50930 default endpoint');
  const priorWing=readFileSync(process.argv[6]+'/dragon-wing-phase.f64');
  for(const mesh of wingMeshes.filter(m=>['membrane-recomputed','finger-recomputed'].includes(m.ownership))){
   const start=mesh.firstTriangle*9*8,end=start+mesh.triangleCount*9*8;
   assert.equal(Buffer.compare(bytes(wingChanged.worldTriangles).subarray(start,end),priorWing.subarray(start,end)),0,'Prior3d50930 shared wing range '+mesh.name);
  }
 }
 if(process.argv[7]){
  const saved=JSON.parse(readFileSync(process.argv[7]+'/dragon-evaluation.json','utf8'));
  for(const p of ['src/dragon/dragon.js','src/dragon/anatomy.js','src/dragon/parts.js'])
   assert.equal(createHash('sha256').update(execFileSync('git',['-C',root,'show','d238d6a:'+p])).digest('hex'),saved.sourceSha256[p]);
  assert.equal(Buffer.compare(bytes(b.worldTriangles),readFileSync(process.argv[7]+'/dragon-evaluated-first.f64')),0,'Immutable d238d6a default endpoint');
  const priorWing=readFileSync(process.argv[7]+'/dragon-wing-phase.f64');
  for(const mesh of wingMeshes.filter(m=>m.ownership!=='wing-claw-recomputed')){
   const start=mesh.firstTriangle*9*8,end=start+mesh.triangleCount*9*8;
   assert.equal(Buffer.compare(bytes(wingChanged.worldTriangles).subarray(start,end),priorWing.subarray(start,end)),0,'Prior d238d6a shared range '+mesh.name);
  }
 }
 if(process.argv[8]){
  const saved=JSON.parse(readFileSync(process.argv[8]+'/dragon-evaluation.json','utf8'));
  for(const p of ['src/dragon/dragon.js','src/dragon/anatomy.js','src/dragon/parts.js'])
   assert.equal(createHash('sha256').update(execFileSync('git',['-C',root,'show','1258a4c:'+p])).digest('hex'),saved.sourceSha256[p]);
  assert.equal(Buffer.compare(bytes(b.worldTriangles),readFileSync(process.argv[8]+'/dragon-evaluated-first.f64')),0,'Immutable1258 default endpoint');
  assert.equal(Buffer.compare(bytes(wingChanged.worldTriangles),readFileSync(process.argv[8]+'/dragon-wing-phase.f64')),0,'Entire prior1258 wing alternate buffer');
 }
 if(process.argv[9]){
  const saved=JSON.parse(readFileSync(process.argv[9]+'/dragon-evaluation.json','utf8'));
  for(const p of ['src/dragon/dragon.js','src/dragon/anatomy.js','src/dragon/parts.js'])
   assert.equal(createHash('sha256').update(execFileSync('git',['-C',root,'show','55880b1:'+p])).digest('hex'),saved.sourceSha256[p]);
  for(const [name,data]of [['dragon-evaluated-first',b.worldTriangles],['dragon-wing-phase',wingChanged.worldTriangles],['dragon-legs-supported',fittedWorld]])
   assert.equal(Buffer.compare(bytes(data),readFileSync(process.argv[9]+'/'+name+'.f64')),0,'Immutable55880b1 '+name);
  const priorLeg=readFileSync(process.argv[9]+'/dragon-leg-controls.f64');
  for(const mesh of capture.metadata.meshes.filter(m=>!['toe-recomputed','foot-claw-recomputed'].includes(m.ownership))){
   const lo=mesh.firstTriangle*9*8,hi=lo+mesh.triangleCount*9*8;
   assert.equal(Buffer.compare(bytes(legChanged.value.worldTriangles).subarray(lo,hi),priorLeg.subarray(lo,hi)),0,'Preserved55880b1 leg alternate range '+mesh.name);
  }
 }
 if(process.argv[10]){
  const saved=JSON.parse(readFileSync(process.argv[10]+'/dragon-evaluation.json','utf8'));
  for(const p of ['src/dragon/dragon.js','src/dragon/anatomy.js','src/dragon/parts.js'])
   assert.equal(createHash('sha256').update(execFileSync('git',['-C',root,'show','5d9ed17:'+p])).digest('hex'),saved.sourceSha256[p]);
  for(const [name,data]of [['dragon-evaluated-first',b.worldTriangles],['dragon-wing-phase',wingChanged.worldTriangles],['dragon-leg-controls',legChanged.value.worldTriangles],['dragon-legs-supported',fittedWorld]])
   assert.equal(Buffer.compare(bytes(data),readFileSync(process.argv[10]+'/'+name+'.f64')),0,'Immutable5d9ed17 entire buffer '+name);
 }
 if(process.argv[12]){
  const saved=JSON.parse(readFileSync(process.argv[12]+'/dragon-evaluation.json','utf8'));
  for(const p of ['src/dragon/dragon.js','src/dragon/anatomy.js','src/dragon/parts.js'])
   assert.equal(createHash('sha256').update(execFileSync('git',['-C',root,'show','bb04448:'+p])).digest('hex'),saved.sourceSha256[p]);
  for(const [name,data]of [['dragon-evaluated-first',b.worldTriangles],['dragon-wing-phase',wingChanged.worldTriangles],['dragon-leg-controls',legChanged.value.worldTriangles],['dragon-jaw-controls',jawChanged.value.worldTriangles],['dragon-legs-supported',fittedWorld]])
   assert.equal(Buffer.compare(bytes(data),readFileSync(process.argv[12]+'/'+name+'.f64')),0,'Immutablebb04448 entire buffer '+name);
 }
 if(process.argv[14]){
  const saved=JSON.parse(readFileSync(process.argv[14]+'/dragon-evaluation.json','utf8'));
  for(const p of ['src/dragon/dragon.js','src/dragon/anatomy.js','src/dragon/parts.js'])
   assert.equal(createHash('sha256').update(execFileSync('git',['-C',root,'show','78036fc:'+p])).digest('hex'),saved.sourceSha256[p]);
  for(const [name,data]of [['dragon-evaluated-first',b.worldTriangles],['dragon-wing-phase',wingChanged.worldTriangles],['dragon-leg-controls',legChanged.value.worldTriangles],['dragon-jaw-controls',jawChanged.value.worldTriangles],['dragon-legs-supported',fittedWorld]])
   assert.equal(Buffer.compare(bytes(data),readFileSync(process.argv[14]+'/'+name+'.f64')),0,'Immutable78036fc full buffer '+name);
  const prior=readFileSync(process.argv[14]+'/dragon-head-controls.f64');
  for(const mesh of capture.metadata.meshes.filter(m=>m.name!=='body')){
   const lo=mesh.firstTriangle*72,hi=lo+mesh.triangleCount*72;
   assert.equal(Buffer.compare(bytes(headChanged.value.worldTriangles).subarray(lo,hi),prior.subarray(lo,hi)),0,'Prior780 head alternate range '+mesh.name);
  }
 }
 function spineEvaluation(owner,options={}){
  const geometries=new Map(),names=new WeakMap(),allowed=new Set(owner.metadata.meshes.map(m=>m.name));
  const set=Tube.prototype.set,update=d.wings[0].mem.constructor.prototype.update,
   spikeSet=SpikeStrip.prototype.set,dispose=Geometry.prototype.dispose;
  Tube.prototype.set=function(...args){const result=set.apply(this,args);names.set(this.geometry,this.name);return result;};
  d.wings[0].mem.constructor.prototype.update=function(...args){const result=update.apply(this,args);names.set(this.geometry,this.name);return result;};
  SpikeStrip.prototype.set=function(...args){const result=spikeSet.apply(this,args);names.set(this.geometry,this.name);return result;};
  Geometry.prototype.dispose=function(){
   const name=names.get(this)??this.name;if(allowed.has(name))geometries.set(name,this.clone());
   return dispose.call(this);
  };
  try{return {value:owner.evaluate({},options),geometries};}
  finally{Tube.prototype.set=set;d.wings[0].mem.constructor.prototype.update=update;
   SpikeStrip.prototype.set=spikeSet;Geometry.prototype.dispose=dispose;}
 }
 function assertSpineAttributes(result,actor){
  let expected=0;actor.group.traverse(node=>{if(node.isMesh)expected++;});
  assert.equal(result.geometries.size,expected,'Observe every detached writer geometry, not just a body snapshot');
  actor.group.traverse(node=>{if(!node.isMesh)return;const got=result.geometries.get(node.name),actual=node.geometry;
   assert(got,'Missing detached geometry '+node.name);
   assert.deepEqual(Object.keys(got.attributes),Object.keys(actual.attributes));
   for(const [key,a]of [...Object.entries(actual.attributes),['index',actual.index]]){
    const b=key==='index'?got.index:got.attributes[key];assert.equal(a.itemSize,b.itemSize);
    assert.equal(a.array.constructor.name,b.array.constructor.name);
    worldEqual(a.array,b.array,'Full spine caller local attribute '+node.name+'/'+key);
   }
  });
 }
 const crestDefault=crestEvaluation(capture);assertCrestAttributes(crestDefault.geometry,d.spikes.geometry);
 worldEqual(crestDefault.value.worldTriangles,b.worldTriangles);
 const crestCaller=make(position);
 collision.beginStep(crestCaller.flight);collision.protectObject(crestCaller.group,crestCaller.flight);
 crestCaller.flight.update(h);Object.assign(crestCaller.controls,capture.metadata.controls,{tailPitch:.65});crestCaller.repose(h);
 const crestCallerWorld=actorTriangles(crestCaller.group),crestInputs=crestInputsFor(crestCaller);
 const crestInputBefore=clone(crestInputs),crestChanged=crestEvaluation(capture,crestInputs);
 assert.deepEqual(crestInputs,crestInputBefore,'Crest writer must not mutate supplied spine inputs');
 assertCrestAttributes(crestChanged.geometry,crestCaller.spikes.geometry);
 worldEqual(crestRange(capture,crestChanged.value.worldTriangles),crestRange(capture,crestCallerWorld),
  'Explicit spine input crest must match actual production caller exactly');
 worldEqual(crestChanged.value.worldTriangles,capture.evaluate({}, {crestInputs}).worldTriangles);
 const changedCrest=capture.metadata.meshes.filter(m=>{
  const lo=m.firstTriangle*9;return b.worldTriangles.subarray(lo,lo+m.triangleCount*9).some((v,k)=>v!==crestChanged.value.worldTriangles[lo+k]);
 }).map(m=>m.name);
 assert.deepEqual(changedCrest,['crest'],'Explicit crest inputs must not claim coherent body/wing spine replay');
 const actualSpineChanges=capture.metadata.meshes.filter(m=>{
  const lo=m.firstTriangle*9;return b.worldTriangles.subarray(lo,lo+m.triangleCount*9).some((v,k)=>v!==crestCallerWorld[lo+k]);
 }).map(m=>m.name);
 assert(actualSpineChanges.includes('body')&&actualSpineChanges.includes('membrane0'));
 assert.deepEqual(liveState(),liveBefore,'Crest evaluations must not mutate live state');
 worldEqual(capture.evaluate().worldTriangles,b.worldTriangles);
 for(const bad of [null,0,[],{}, {...crestInputs,body:crestInputs.body.slice(1)},
  {...crestInputs,bodyUp:crestInputs.bodyUp.map((p,k)=>k? p:{x:NaN,y:0,z:0})},
  {...crestInputs,radiiY:[Infinity,...crestInputs.radiiY.slice(1)]},{...crestInputs,bones:1}])
  assert.throws(()=>capture.evaluate({}, {crestInputs:bad}),/crestInputs/);
 for(const key of ['fingerControls','wingControls','legControls','jawControls','headControls'])
  assert.throws(()=>capture.evaluate({}, {crestInputs,[key]:{}}),/cannot be mixed/);
 assert.throws(()=>capture.evaluate({membrane0:{sag:.2}},{crestInputs}),/cannot be mixed/);
 const crestHashes=g=>Object.fromEntries([...Object.entries(g.attributes),['index',g.index]].map(([key,a])=>[key,
  createHash('sha256').update(bytes(a.array)).digest('hex')]));
 if(process.argv[16]){
  const saved=JSON.parse(readFileSync(process.argv[16]+'/dragon-evaluation.json','utf8'));
  for(const p of ['src/dragon/dragon.js','src/dragon/anatomy.js','src/dragon/parts.js'])
   assert.equal(createHash('sha256').update(execFileSync('git',['-C',root,'show','029ab8b:'+p])).digest('hex'),saved.sourceSha256[p]);
  for(const [name,data]of [['dragon-evaluated-first',b.worldTriangles],['dragon-wing-phase',wingChanged.worldTriangles],
   ['dragon-leg-controls',legChanged.value.worldTriangles],['dragon-jaw-controls',jawChanged.value.worldTriangles],
   ['dragon-head-controls',headChanged.value.worldTriangles],['dragon-legs-supported',fittedWorld]])
   assert.equal(Buffer.compare(bytes(data),readFileSync(process.argv[16]+'/'+name+'.f64')),0,'Immutable029 entire buffer '+name);
 }
 if(process.argv[17]){
  const original=JSON.parse(readFileSync(process.argv[17]+'/original-crest-caller.json','utf8'));
  assert.equal(original.sourceSha256,createHash('sha256').update(execFileSync('git',['-C',root,'show','029ab8b:src/dragon/dragon.js'])).digest('hex'));
  assert.equal(Buffer.compare(bytes(crestCallerWorld),readFileSync(process.argv[17]+'/original-crest-caller.f64')),0,'Full original-source spine caller exact');
  assert.equal(Buffer.compare(bytes(b.worldTriangles),readFileSync(process.argv[17]+'/original-crest-default.f64')),0);
  assert.deepEqual(JSON.parse(JSON.stringify(crestInputs)),original.inputs);
  for(const [g,manifest]of [[crestDefault.geometry,original.defaultAttributes],[crestChanged.geometry,original.alternateAttributes]])
   for(const [key,a]of [...Object.entries(g.attributes),['index',g.index]]){
    const saved=manifest[key];assert.equal(a.array.constructor.name,saved.type);assert.equal(a.itemSize,saved.itemSize);
    assert.equal(a.count,saved.count);assert.equal(Buffer.compare(bytes(a.array),readFileSync(process.argv[17]+'/'+saved.file)),0,'Original crest binary '+key);
    assert.equal(createHash('sha256').update(bytes(a.array)).digest('hex'),saved.sha256);
   }
 }
 writeFileSync(out+'dragon-crest-inputs.f64',bytes(crestChanged.value.worldTriangles));
 writeFileSync(out+'dragon-crest-real-caller.f64',bytes(crestCallerWorld));
 const spineControls={torsoArch:.18,torsoYaw:-.12,neckPitch:.22,neckArch:.3,neckYaw:-.17,neckRoll:.1,neckExtend:.4,
  tailPitch:.65,tailYaw:-.22,tailCurve:.3,tailRoll:.1,tailLash:.4};
 const spineCaller=make(position);
 collision.beginStep(spineCaller.flight);collision.protectObject(spineCaller.group,spineCaller.flight);
 spineCaller.flight.update(h);Object.assign(spineCaller.controls,capture.metadata.controls,spineControls);spineCaller.repose(h);
 const spineCallerWorld=actorTriangles(spineCaller.group),spineChanged=spineEvaluation(capture,{spineControls});
 worldEqual(spineChanged.value.worldTriangles,spineCallerWorld,'Coherent original positive-history spine full actor caller exact');
 assertSpineAttributes(spineChanged,spineCaller);
 worldEqual(capture.evaluate({}, {spineControls}).worldTriangles,spineCallerWorld);
 worldEqual(capture.evaluate({}, {spineControls:{}}).worldTriangles,b.worldTriangles,'Empty spine controls preserves accepted history');
 assert.deepEqual(liveState(),liveBefore,'Full spine evaluator must not mutate the live actor');
 const changedSpine=capture.metadata.meshes.filter(m=>{
  const lo=m.firstTriangle*9;return b.worldTriangles.subarray(lo,lo+m.triangleCount*9).some((v,k)=>v!==spineCallerWorld[lo+k]);
 }).map(m=>m.name);
 assert(changedSpine.includes('body')&&changedSpine.includes('crest')&&changedSpine.includes('skull')&&changedSpine.includes('membrane0'));
 const spineHash=data=>createHash('sha256').update(bytes(data)).digest('hex');
 const spineAttributeHashes=Object.fromEntries([...spineChanged.geometries].map(([name,g])=>[name,
  Object.fromEntries([...Object.entries(g.attributes),['index',g.index]].map(([key,a])=>[key,spineHash(a.array)]))]));
 for(const bad of [0,null,[],{torsoArch:NaN},{tailPitch:Infinity},{flapPhase:1},{toString:0}])
  assert.throws(()=>capture.evaluate({}, {spineControls:bad}),/controls object|Unsupported/);
 for(const key of ['fingerControls','wingControls','legControls','jawControls','headControls','crestInputs'])
  assert.throws(()=>capture.evaluate({}, {spineControls,[key]:{}}),/cannot be mixed/);
 assert.throws(()=>capture.evaluate(override,{spineControls}),/cannot be mixed/);
 assert.throws(()=>fittedCapture.evaluate({}, {spineControls}),/inactive support fitting/);
 if(process.argv[18]){
  const saved=JSON.parse(readFileSync(process.argv[18]+'/dragon-evaluation.json','utf8'));
  for(const p of ['src/dragon/dragon.js','src/dragon/anatomy.js','src/dragon/parts.js'])
   assert.equal(createHash('sha256').update(execFileSync('git',['-C',root,'show','a019aea:'+p])).digest('hex'),saved.sourceSha256[p]);
  for(const [name,data]of [['dragon-evaluated-first',b.worldTriangles],['dragon-wing-phase',wingChanged.worldTriangles],
   ['dragon-leg-controls',legChanged.value.worldTriangles],['dragon-jaw-controls',jawChanged.value.worldTriangles],
   ['dragon-head-controls',headChanged.value.worldTriangles],['dragon-crest-inputs',crestChanged.value.worldTriangles],['dragon-legs-supported',fittedWorld]])
   assert.equal(Buffer.compare(bytes(data),readFileSync(process.argv[18]+'/'+name+'.f64')),0,'Immutable a019 full buffer '+name);
 }
 if(process.argv[19]){
  const original=JSON.parse(readFileSync(process.argv[19]+'/original-spine-caller.json','utf8'));
  assert.deepEqual(original.controls,spineControls);
  for(const [p,hash]of Object.entries(original.sourceSha256))
   assert.equal(createHash('sha256').update(execFileSync('git',['-C',root,'show','a019aea:'+p])).digest('hex'),hash);
  assert.equal(Buffer.compare(bytes(spineChanged.value.worldTriangles),readFileSync(process.argv[19]+'/original-spine-caller.f64')),0,'Immutable before-edit original spine caller full buffer');
  assert.equal(Buffer.compare(bytes(b.worldTriangles),readFileSync(process.argv[19]+'/original-spine-default.f64')),0);
  for(const [name,g]of spineChanged.geometries)
   for(const [key,a]of [...Object.entries(g.attributes),['index',g.index]]){
    const saved=original.manifest[name][key];
    assert.equal(a.array.constructor.name,saved.type);assert.equal(a.itemSize,saved.itemSize);assert.equal(a.count,saved.count);
    assert.equal(Buffer.compare(bytes(a.array),readFileSync(process.argv[19]+'/'+saved.file)),0,'Original spine binary '+name+'/'+key);
    assert.equal(spineHash(a.array),saved.sha256);
   }
 }
 const singleSpineCases=[{torsoArch:-.15,torsoYaw:.2},{neckExtend:.6,neckPitch:-.2,neckRoll:.15},{tailPitch:-.35,tailRoll:-.2}];
 for(const controls of singleSpineCases){
  const actor=make(position);collision.beginStep(actor.flight);collision.protectObject(actor.group,actor.flight);
  actor.flight.update(h);Object.assign(actor.controls,capture.metadata.controls,controls);actor.repose(h);
  const got=spineEvaluation(capture,{spineControls:controls});
  worldEqual(got.value.worldTriangles,actorTriangles(actor.group),'Independent torso/neck/tail production caller exact');
  assertSpineAttributes(got,actor);for(const g of got.geometries.values())g.dispose();
 }
 writeFileSync(out+'dragon-spine-controls.f64',bytes(spineChanged.value.worldTriangles));
 writeFileSync(out+'dragon-spine-real-caller.f64',bytes(spineCallerWorld));
 function rootStateFor(actor){
  const p=actor.flight.position,q=actor.flight.quaternion;
  return {position:{x:p.x,y:p.y,z:p.z},quaternion:{x:q.x,y:q.y,z:q.z,w:q.w}};
 }
 function rootFixture(parented,move){
  const actor=make(position);collision.beginStep(actor.flight);collision.protectObject(actor.group,actor.flight);
  let parent=null;
  if(parented){
   parent=new T.Group();parent.position.set(1.25,-.4,.6);parent.rotation.set(.12,-.17,.09);parent.scale.set(1.13,.91,1.07);
   parent.add(actor.group);actor.group.scale.set(.92,1.08,1.03);actor._chestOffset.set(.03,.14,.87);
  }
  actor.flight.update(h);
  if(move){actor.flight.position.add(new T.Vector3(.45,.18,-.31));actor.flight.heading+=.19;actor.flight.pitch-=.08;actor.flight.roll+=.12;actor.flight._snapshot();}
  Object.assign(actor.controls,capture.metadata.controls);actor._applyPose(h,true);parent?.updateMatrixWorld(true);
  return {actor,parent,capture:actor.captureEvaluation(),world:actorTriangles(actor.group)};
 }
 const rootCases={},rootHashes={},rootAttributeHashes={};
 const originalRoot=process.argv[21]?JSON.parse(readFileSync(process.argv[21]+'/original-root-caller.json','utf8')):null;
 if(originalRoot)for(const [p,hash]of Object.entries(originalRoot.sourceSha256))
  assert.equal(createHash('sha256').update(execFileSync('git',['-C',root,'show','1fcc0a2:'+p])).digest('hex'),hash);
 for(const [name,parented]of [['plain',false],['parented',true]]){
  const base=rootFixture(parented,false),moved=rootFixture(parented,true),rootState=rootStateFor(moved.actor);
  const inputsBefore=clone(rootState),got=spineEvaluation(base.capture,{rootState});
  worldEqual(got.value.worldTriangles,moved.world,'Root/chest/parent replay matches original production caller '+name);
  assertSpineAttributes(got,moved.actor);assert.deepEqual(rootState,inputsBefore,'Root writer must not mutate supplied state');
  worldEqual(base.capture.evaluate().worldTriangles,base.world,'Default must retain accepted transform endpoint');
  worldEqual(base.capture.evaluate({}, {rootState}).worldTriangles,moved.world);
  rootCases[name]={base,moved,rootState};rootHashes[name]=spineHash(got.value.worldTriangles);
  rootAttributeHashes[name]=Object.fromEntries([...got.geometries].map(([node,g])=>[node,
   Object.fromEntries([...Object.entries(g.attributes),['index',g.index]].map(([key,a])=>[key,spineHash(a.array)]))]));
  if(originalRoot){
   assert.deepEqual(rootState,originalRoot.receipts[name].rootState);
   assert.equal(Buffer.compare(bytes(base.world),readFileSync(process.argv[21]+'/'+name+'-default.f64')),0);
   assert.equal(Buffer.compare(bytes(got.value.worldTriangles),readFileSync(process.argv[21]+'/'+name+'-moved.f64')),0,
    'Immutable before-edit root full buffer '+name);
   for(const [node,g]of got.geometries)for(const [key,a]of [...Object.entries(g.attributes),['index',g.index]]){
    const saved=originalRoot.receipts[name].attributes[node][key];
    assert.equal(a.array.constructor.name,saved.type);assert.equal(a.itemSize,saved.itemSize);assert.equal(a.count,saved.count);
    assert.equal(Buffer.compare(bytes(a.array),readFileSync(process.argv[21]+'/'+saved.file)),0,'Original root local binary '+name+'/'+node+'/'+key);
   }
  }
  writeFileSync(out+'dragon-root-'+name+'.f64',bytes(got.value.worldTriangles));
  for(const g of got.geometries.values())g.dispose();
  base.actor._chestOffset.set(3,4,5);base.actor.flight.position.set(8,9,10);
  base.actor.flight.quaternion.set(0,0,0,1);base.actor.group.position.set(11,12,13);base.actor.group.scale.set(2,3,4);
  base.actor.headGroup.position.set(7,8,9);base.actor.headGroup.scale.setScalar(1.7);
  base.actor.spikeMesh.position.set(4,5,6);
  if(base.parent){base.parent.position.set(21,22,23);base.parent.rotation.set(.7,.8,.9);base.parent.scale.set(3,2,1);}
  const owned=spineEvaluation(base.capture,{rootState});
  worldEqual(owned.value.worldTriangles,moved.world,'Root replay must own chest offset and all root/parent/child frames '+name);
  assertSpineAttributes(owned,moved.actor);for(const g of owned.geometries.values())g.dispose();
 }
 const acceptedRoot=rootFixture(false,false),uncorrectedState=rootStateFor(acceptedRoot.actor),uncorrectedWorld=acceptedRoot.world;
 acceptedRoot.actor.group.position.add(new T.Vector3(.071,.033,-.019));
 const acceptedWorld=actorTriangles(acceptedRoot.actor.group),acceptedCapture=acceptedRoot.actor.captureEvaluation();
 worldEqual(acceptedCapture.evaluate().worldTriangles,acceptedWorld,'Default root evaluation must preserve caller acceptance correction');
 worldEqual(acceptedCapture.evaluate({}, {rootState:uncorrectedState}).worldTriangles,uncorrectedWorld,
  'Explicit root state reruns pre-support root writer, not a hidden accepted-correction delta');
 for(const move of [false,true]){
  const fixture=rootFixture(true,move);
  fixture.parent.matrixWorldAutoUpdate=false;
  fixture.parent.matrixWorld.compose(new T.Vector3(.8,.4,-.6),new T.Quaternion().setFromEuler(new T.Euler(.2,.1,-.15)),new T.Vector3(1.2,.8,1.1));
  fixture.actor.bodyMesh.matrixAutoUpdate=false;fixture.actor.bodyMesh.matrix.makeTranslation(.04,-.02,.06);
  fixture.parent.updateMatrixWorld(true);
  fixture.capture=fixture.actor.captureEvaluation();fixture.world=actorTriangles(fixture.actor.group);
  const other=rootFixture(true,!move);
  other.parent.matrixWorldAutoUpdate=false;other.parent.matrixWorld.copy(fixture.parent.matrixWorld);
  other.actor.bodyMesh.matrixAutoUpdate=false;other.actor.bodyMesh.matrix.copy(fixture.actor.bodyMesh.matrix);
  other.parent.updateMatrixWorld(true);const expected=actorTriangles(other.actor.group),state=rootStateFor(other.actor);
  worldEqual(fixture.capture.evaluate({}, {rootState:state}).worldTriangles,expected,
   'Explicit world and manual local matrix policies must match production traversal');
  fixture.parent.matrixWorld.identity();fixture.actor.bodyMesh.matrix.identity();
  worldEqual(fixture.capture.evaluate({}, {rootState:state}).worldTriangles,expected,'Explicit parent world and child local matrices must be owned');
 }
 for(const bad of [null,0,[],{}, {position:{x:0,y:0,z:0},quaternion:{x:0,y:0,z:0,w:2}},
  {position:{x:Infinity,y:0,z:0},quaternion:{x:0,y:0,z:0,w:1}},{...rootCases.plain.rootState,bones:1}])
  assert.throws(()=>capture.evaluate({}, {rootState:bad}),/rootState/);
 assert.throws(()=>fittedCapture.evaluate({}, {rootState:rootCases.plain.rootState}),/inactive support fitting/);
 const combined=rootFixture(false,true);
 Object.assign(combined.actor.controls,spineControls);
 // Recreate the same pretransition history rather than reintegrating a posed sheet.
 const combinedCaller=make(position);collision.beginStep(combinedCaller.flight);collision.protectObject(combinedCaller.group,combinedCaller.flight);
 combinedCaller.flight.update(h);combinedCaller.flight.position.copy(combined.actor.flight.position);
 combinedCaller.flight.quaternion.copy(combined.actor.flight.quaternion);
 Object.assign(combinedCaller.controls,capture.metadata.controls,spineControls);combinedCaller.repose(h);
 const combinedWorld=actorTriangles(combinedCaller.group);
 worldEqual(capture.evaluate({}, {rootState:rootStateFor(combined.actor),spineControls}).worldTriangles,combinedWorld,
  'Root state composes coherently with the existing spine override');
 const nextRoot=rootFixture(false,false),rootNextCapture=nextRoot.capture;
 collision.beginStep(nextRoot.actor.flight);nextRoot.actor.update(h);
 const actualNextWorld=actorTriangles(nextRoot.actor.group),rootOnlyNext=rootNextCapture.evaluate({}, {rootState:rootStateFor(nextRoot.actor)}).worldTriangles;
 if(originalRoot)assert.equal(Buffer.compare(bytes(actualNextWorld),readFileSync(process.argv[21]+'/actual-next-tick.f64')),0);
 let controllerResidual=0;
 for(let k=0;k<rootOnlyNext.length;k++)controllerResidual=Math.max(controllerResidual,Math.abs(rootOnlyNext[k]-actualNextWorld[k]));
 const evolvedControlKeys=Object.keys(rootNextCapture.metadata.controls).filter(k=>rootNextCapture.metadata.controls[k]!==nextRoot.actor.controls[k]);
 assert(controllerResidual>1e-6&&evolvedControlKeys.includes('neckArch')&&evolvedControlKeys.includes('flapPhase'),
  'Executable blocker: root replay alone must not be mistaken for controller/mesh-history evolution');
 writeFileSync(out+'dragon-root-only-next.f64',bytes(rootOnlyNext));
 writeFileSync(out+'dragon-root-actual-next.f64',bytes(actualNextWorld));
 writeFileSync(out+'root-controller-blocker.json',JSON.stringify({controllerResidual,evolvedControlKeys,controllerReplay:false},null,2));
 if(process.argv[22]==='--require-controller-replay')assert.equal(controllerResidual,0,
  'BLOCKER: owned controller targets/smoothing, time and mesh pretransition histories are not replayed by rootState');
 if(process.argv[20]){
  const saved=JSON.parse(readFileSync(process.argv[20]+'/dragon-evaluation.json','utf8'));
  for(const p of ['src/dragon/dragon.js','src/dragon/anatomy.js','src/dragon/parts.js'])
   assert.equal(createHash('sha256').update(execFileSync('git',['-C',root,'show','1fcc0a2:'+p])).digest('hex'),saved.sourceSha256[p]);
  for(const [name,data]of [['dragon-evaluated-first',b.worldTriangles],['dragon-wing-phase',wingChanged.worldTriangles],
   ['dragon-leg-controls',legChanged.value.worldTriangles],['dragon-jaw-controls',jawChanged.value.worldTriangles],
   ['dragon-head-controls',headChanged.value.worldTriangles],['dragon-crest-inputs',crestChanged.value.worldTriangles],
   ['dragon-spine-controls',spineChanged.value.worldTriangles],['dragon-legs-supported',fittedWorld]])
   assert.equal(Buffer.compare(bytes(data),readFileSync(process.argv[20]+'/'+name+'.f64')),0,'Immutable1fcc full buffer '+name);
 }
 assert.deepEqual(liveState(),liveBefore,'Root replay must not mutate the accepted live actor');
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
 d._leadProfile24[8]*=1.4;d._leadRY24[9]*=1.3;
 d._leadRootRamp24[10][0][1].setRGB(0,0,0);
 const familyOwned=familyEvaluation(wingControls);
 worldEqual(familyOwned.value.worldTriangles,wingChanged.worldTriangles,'Tube options must not alias later live profile changes');
 for(const [name,geometry]of familyFirst.geometries){
  for(const k of Object.keys(geometry.attributes))
   worldEqual(familyOwned.geometries.get(name).attributes[k].array,geometry.attributes[k].array,'Owned tube ramp/profile '+name+'/'+k);
 }
 for(const node of clawNodes(d)){
  const pos=node.geometry.attributes.position;pos.setX(0,pos.getX(0)+.7);
  node.geometry.attributes.normal?.setX(0,.123);
  node.geometry.index.setX(0,(node.geometry.index.getX(0)+1)%pos.count);
  node.position.set(8,9,10);node.scale.setScalar(3);node.quaternion.set(0,0,0,1);
 }
 d.group.position.x+=3;
 const clawOwned=familyEvaluation(wingControls);
 worldEqual(clawOwned.value.worldTriangles,wingChanged.worldTriangles,'Claws must own geometry, indices and captured parent transform');
 for(const [name,geometry]of familyFirst.claws){
  const owned=clawOwned.claws.get(name);
  for(const k of Object.keys(geometry.attributes))
   worldEqual(owned.attributes[k].array,geometry.attributes[k].array,'Owned claw attribute '+name+'/'+k);
  worldEqual(owned.index.array,geometry.index.array,'Owned claw index '+name);
 }
 for(const group of [familyFirst,stripeFamily,familyOwned,clawOwned])
  for(const geometry of [...group.geometries.values(),...group.claws.values()])geometry.dispose();
 const coarse=new Dragon({lod:'far',behaviour:'player',seed:2.1,
  start:new T.Vector3(0,60,0),ground:()=>0});
 coarse.update(0);coarse.update(h,{captureEvaluation:true});
 const coarseDirty=coarse.group.matrixWorldNeedsUpdate,coarseCapture=coarse.captureEvaluation();
 assert.equal(coarse.group.matrixWorldNeedsUpdate,coarseDirty);
 const coarseWorld=coarseCapture.evaluate().worldTriangles;
 worldEqual(coarseWorld,actorTriangles(coarse.group),'Coarse finger sampling must also preserve its normal caller');
 worldEqual(coarseCapture.evaluate().worldTriangles,coarseWorld);
 const coarseFeet=legEvaluation(coarseCapture);assertFeetAttributes(coarseFeet,coarse);
 const coarseJaw=jawEvaluation(coarseCapture);assertJawAttributes(coarseJaw,coarse);
 const coarseCrest=crestEvaluation(coarseCapture);assertCrestAttributes(coarseCrest.geometry,coarse.spikes.geometry);
 worldEqual(coarseCrest.value.worldTriangles,coarseWorld);coarseCrest.geometry.dispose();
 const coarseHead=headEvaluation(coarseCapture);assertHeadAttributes(coarseHead,coarse);assertBodyAttributes(coarseHead,coarse);
 const coarseSpineCaller=new Dragon({lod:'far',behaviour:'player',seed:2.1,start:new T.Vector3(0,60,0),ground:()=>0});
 coarseSpineCaller.update(0);coarseSpineCaller.flight.update(h);
 Object.assign(coarseSpineCaller.controls,coarseCapture.metadata.controls,spineControls);coarseSpineCaller.repose(h);
 const coarseSpine=spineEvaluation(coarseCapture,{spineControls});
 worldEqual(coarseSpine.value.worldTriangles,actorTriangles(coarseSpineCaller.group),'Coarse coherent spine full caller exact');
 assertSpineAttributes(coarseSpine,coarseSpineCaller);for(const g of coarseSpine.geometries.values())g.dispose();
 const coarseCaller=new Dragon({lod:'far',behaviour:'player',seed:2.1,start:new T.Vector3(0,60,0),ground:()=>0});
 coarseCaller.update(0);coarseCaller.flight.update(h);Object.assign(coarseCaller.controls,coarseCapture.metadata.controls,headControls);coarseCaller.repose(h);
 const coarseHeadChanged=headEvaluation(coarseCapture,{headControls});
 worldEqual(coarseHeadChanged.value.worldTriangles,actorTriangles(coarseCaller.group),'Coarse four-ring neck caller exact');
 assertBodyAttributes(coarseHeadChanged,coarseCaller);assertHeadAttributes(coarseHeadChanged,coarseCaller);
 coarseHead.body.dispose();coarseHeadChanged.body.dispose();for(const geometry of coarseHeadChanged.geometries.values())geometry.dispose();
 for(const geometry of coarseHead.geometries.values())geometry.dispose();
 for(const geometry of coarseJaw.geometries.values())geometry.dispose();
 d.rig.j.legs[0].joints[1].x+=.7;
 d._legOptsForeFine.flatten[15]=.9;
 const legsOwned=legEvaluation(capture);
 worldEqual(legsOwned.value.worldTriangles,b.worldTriangles,'Leg joint and flatten inputs must be owned');
 for(const [name,geometry]of legDefault.geometries)
  for(const k of Object.keys(geometry.attributes))
   worldEqual(legsOwned.geometries.get(name).attributes[k].array,geometry.attributes[k].array,'Owned leg attribute '+name+'/'+k);
 d._toeOptsFore.radii[2]*=1.5;
 for(const leg of d.rig.j.legs)for(const claw of leg.claws){
  claw.pos.y+=.3;claw.quat.set(0,0,0,1);
 }
 for(const node of d.legs.flatMap(l=>l.claws)){
  const pos=node.geometry.attributes.position;pos.setX(0,pos.getX(0)+.4);
  node.geometry.index.setX(0,(node.geometry.index.getX(0)+1)%pos.count);
  node.position.set(5,6,7);node.scale.setScalar(2);node.quaternion.set(0,0,0,1);
 }
 const feetOwned=legEvaluation(capture);
 worldEqual(feetOwned.value.worldTriangles,b.worldTriangles,'Toe profiles and foot-claw local geometry/transforms must be owned');
 for(const kind of ['toes','footClaws'])for(const [name,geometry]of legDefault[kind]){
  const owned=feetOwned[kind].get(name);
  for(const k of Object.keys(geometry.attributes))
   worldEqual(owned.attributes[k].array,geometry.attributes[k].array,'Owned foot attribute '+name+'/'+k);
  worldEqual(owned.index.array,geometry.index.array,'Owned foot index '+name);
 }
 for(const group of [legDefault,legChanged,fitted,legsOwned,coarseFeet,feetOwned])
  for(const geometry of [...group.geometries.values(),...group.toes.values(),...group.footClaws.values()])geometry.dispose();
 d._oralWriter.inputs.cavity.cavRadiiX[2]*=1.7;
 d._oralWriter.inputs.anchors[0].upper.x+=.3;
 d._oralWriter.inputs.anchors[0].lowerNormal.y+=.4;
 d._oralWriter.state.lastCavAngle=1.7;
 for(const name of ['mouth','commissures','jaw','chin','tongue','lowerTeeth']){
  const node=d.headGroup.getObjectByName(name),pos=node.geometry.attributes.position;
  pos.setY(0,pos.getY(0)+.8);
  node.geometry.index.setX(0,(node.geometry.index.getX(0)+1)%pos.count);
  node.position.set(3,4,5);node.quaternion.set(0,0,0,1);node.scale.setScalar(2);
 }
 d.jawPivot.position.x+=.6;d.jawPivot.rotation.y+=.4;d.headGroup.position.z+=.7;
 const jawOwned=jawEvaluation(capture,{jawControls});
 worldEqual(jawOwned.value.worldTriangles,jawChanged.value.worldTriangles,'Jaw articulation must own inputs, static geometry and parent transforms');
 for(const [name,geometry]of jawChanged.geometries){
  const owned=jawOwned.geometries.get(name);
  for(const key of Object.keys(geometry.attributes))
   worldEqual(owned.attributes[key].array,geometry.attributes[key].array,'Owned oral/jaw attribute '+name+'/'+key);
  worldEqual(owned.index.array,geometry.index.array,'Owned oral/jaw index '+name);
 }
 for(const group of [jawDefault,jawChanged,historyDefault,historyChanged,jawOwned])
  for(const geometry of group.geometries.values())geometry.dispose();
 d.headGroup.scale.multiplyScalar(1.4);
 for(const name of upperHeadNames){
  const node=d.headGroup.getObjectByName(name),g=node.geometry,pos=g.attributes.position;
  pos.setX(0,pos.getX(0)+.6);g.attributes.normal?.setY(0,.123);
  g.attributes.color?.setX(0,.456);g.attributes.uv?.setX(0,.789);
  g.index.setX(0,(g.index.getX(0)+1)%pos.count);
  node.position.set(5,6,7);node.quaternion.set(0,0,0,1);node.scale.setScalar(2);
 }
 const headOwned=headEvaluation(capture,{headControls});
 worldEqual(headOwned.value.worldTriangles,headChanged.value.worldTriangles,'Upper head must own rest geometry, local transforms, scale and parent frame');
 for(const [name,g]of headChanged.geometries){
  const owned=headOwned.geometries.get(name);
  for(const key of Object.keys(g.attributes))
   worldEqual(owned.attributes[key].array,g.attributes[key].array,'Owned head attribute '+name+'/'+key);
  worldEqual(owned.index.array,g.index.array,'Owned head index '+name);
 }
 for(const result of [headDefault,headChanged,headOwned])
  for(const geometry of result.geometries.values())geometry.dispose();
 headOwned.body.dispose();
 d._neckPort[0].p.x+=.37;d._neckPort[1].n.y+=.21;d._neckPort[2].c.z+=.43;
 const bodySource=d.bodyTube.geometry;
 bodySource.attributes.position.setX(0,bodySource.attributes.position.getX(0)+.7);
 bodySource.attributes.normal.setY(0,.123);bodySource.attributes.color.setZ(0,.456);
 bodySource.index.setX(0,(bodySource.index.getX(0)+1)%bodySource.attributes.position.count);
 const neckOwned=headEvaluation(capture,{headControls});
 worldEqual(neckOwned.value.worldTriangles,headChanged.value.worldTriangles,'Neck stitching must own pre-stitch geometry and sampled skull ports');
 for(const key of Object.keys(headChanged.body.attributes))
  worldEqual(neckOwned.body.attributes[key].array,headChanged.body.attributes[key].array,'Owned neck port/base attribute '+key);
 worldEqual(neckOwned.body.index.array,headChanged.body.index.array,'Owned neck base index');
 neckOwned.body.dispose();for(const geometry of neckOwned.geometries.values())geometry.dispose();
 d._prof.radiiY[5]*=1.4;d.rig.j.body[4].x+=.3;d.rig.j.bodyUp[5].z+=.3;
 d.rig.j.bodySide[6].y+=.3;d.rig.j.bodyTangent[7].x+=.3;d.spikes.local[24]+=.3;
 d._spikeCol.setRGB(.1,.2,.3);d._spikeTip.setRGB(.8,.7,.6);
 d.spikes.geometry.index.setX(0,(d.spikes.geometry.index.getX(0)+1)%d.spikes.geometry.attributes.position.count);
 d.spikeMesh.position.set(2,3,4);d.spikeMesh.scale.setScalar(2);
 const crestOwned=crestEvaluation(capture);
 worldEqual(crestOwned.value.worldTriangles,b.worldTriangles,'Crest must own spine frames, profile, blade template, colors, index and accepted transform');
 assertCrestAttributes(crestOwned.geometry,crestDefault.geometry);
 for(const value of [crestDefault,crestChanged,crestOwned])value.geometry.dispose();
 for(const key of ['radii','radiiY','stripe','flatten','square','keel','pectoral','spineGroove','girdle'])d._tubeProf[key][19]+=.123;
 const bodyRamp=d._bodyTubeOpts.ramp(5);bodyRamp[0][1].setRGB(.03,.07,.11);
 d.bodyTube.geometry.attributes.uv.setX(0,.321);d.bodyTube.geometry.attributes.aSkin.setY(0,.444);
 d._prof.radii[14]*=1.4;d._prof.radiiY[14]*=1.3;
 const spineOwned=spineEvaluation(capture,{spineControls});
 worldEqual(spineOwned.value.worldTriangles,spineCallerWorld,'Spine controls/time/profile, body options and dependent rest/history inputs must be owned');
 for(const [name,g]of spineChanged.geometries){const owned=spineOwned.geometries.get(name);
  for(const [key,a]of [...Object.entries(g.attributes),['index',g.index]])worldEqual(a.array,(key==='index'?owned.index:owned.attributes[key]).array,'Owned spine attribute '+name+'/'+key);
 }
 for(const result of [spineChanged,spineOwned])for(const g of result.geometries.values())g.dispose();
 const sha=data=>createHash('sha256').update(Buffer.from(data.buffer,data.byteOffset,data.byteLength)).digest('hex');
 const report={status:'DRAGON_CAPTURED_ENDPOINT_CALLER_INTEGRATION_PASS',
  referenceParity:reference?'IMMUTABLE184621_EXACT':'NOT_REQUESTED',
  prior6fParity:process.argv[4]?'IMMUTABLE6F3A38F_EXACT':'NOT_REQUESTED',
  priorFfParity:process.argv[5]?'IMMUTABLEFF399F0_EXACT':'NOT_REQUESTED',
  prior3dParity:process.argv[6]?'IMMUTABLE3D50930_EXACT':'NOT_REQUESTED',
  priorD238Parity:process.argv[7]?'IMMUTABLED238D6A_EXACT':'NOT_REQUESTED',
  prior1258Parity:process.argv[8]?'IMMUTABLE1258A4C_EXACT':'NOT_REQUESTED',
  prior5588Parity:process.argv[9]?'IMMUTABLE55880B1_EXACT':'NOT_REQUESTED',
  prior5d9Parity:process.argv[10]?'IMMUTABLE5D9ED17_EXACT':'NOT_REQUESTED',
  priorBb04Parity:process.argv[12]?'IMMUTABLEBB04448_EXACT':'NOT_REQUESTED',
  prior780Parity:process.argv[14]?'IMMUTABLE78036FC_EXACT':'NOT_REQUESTED',
  crest:{explicitInputsOnly:true,changedMeshes:changedCrest,actualSpineChanges,unreplayedSpineChanges:actualSpineChanges.filter(n=>n!=='crest'),
   defaultAttributes:crestHashes(crestDefault.geometry),alternateAttributes:crestHashes(crestChanged.geometry),
   beforeEditOriginalCaller:process.argv[17]?'EXACT':'NOT_REQUESTED',prior029Parity:process.argv[16]?'EXACT':'NOT_REQUESTED',
   ownedFramesProfileTemplateColorsIndex:true,nearCoarseSupportedDefaultExact:true,spineControlReplay:false},
  root:{sharedProductionWriter:true,ownedChestParentChildFrames:true,originalCaller:process.argv[21]?'EXACT':'NOT_REQUESTED',
   prior1fccParity:process.argv[20]?'EXACT':'NOT_REQUESTED',hashes:rootHashes,localAttributeHashes:rootAttributeHashes,
   nonuniformScaledParentExact:true,defaultAcceptedEndpointPreserved:true,controllerReplay:false,controllerResidual,evolvedControlKeys},
  spine:{controls:spineControls,changedMeshes:changedSpine,wholeProductionCallerExact:true,all70LocalAttributesAndIndexExact:true,
   beforeEditOriginalCaller:process.argv[19]?'EXACT':'NOT_REQUESTED',priorA019Parity:process.argv[18]?'EXACT':'NOT_REQUESTED',
   alternateAttributeHashes:spineAttributeHashes,sha256:spineHash(spineChanged.value.worldTriangles),
   capturedControlsTimeProfileOwned:true,fullBodyWriter:true,preStitchSnapshot:false,activeSupportOverrideRejected:true,rootStateReplay:true,rootFlightReplay:false},
  neck:{sharedProductionWriter:true,fullBodyInputsOwned:true,preStitchTemplateOwned:false,skullPortsOwned:true,
   defaultAttributesSha256:neckAttributeSha256(headDefault),headAttributesSha256:neckAttributeSha256(headChanged),
   beforeEditOriginalCaller:process.argv[15]?'EXACT':'NOT_REQUESTED',fittedAndCoarseHeadCallerExact:true,
   onlyTerminalPositionNormalRowsChange:true,spineReplay:true},
  head:{controls:headControls,upperHeadNames,changedMeshes:changedHead,sha256:sha(headChanged.value.worldTriangles),
   localAttributeSha256:headAttributeSha256,positiveHistoryCallerRangesAndAttributesExact:true,
   originalBb04HeadCaller:process.argv[13]?'EXACT':'NOT_REQUESTED',inputsGeometryTransformsOwned:true,
   nearCoarseSupportedDefaultExact:true,bodyNeckBoundary:{snapshot:false,actualCallerChangedMeshes:actualHeadChanges,
    unreplayedMeshes:[],maxWorldResidual:headBodyResidual,changedCoordinates:headBodyChangedCoordinates}},
  jaw:{changedMeshes:changedJaw,controls:jawControls,sha256:sha(jawChanged.value.worldTriangles),
   localAttributeSha256:jawAttributeSha256,original5d9JawCaller:process.argv[11]?'EXACT':'NOT_REQUESTED',
   positiveHistoryCallerRangesAndAllAttributesExact:true,pretransitionDeadbandExact:true,inputsGeometryTransformsOwned:true,
   supportedAndCoarseDefaultExact:true,headPoseReplay:false},
  firstSha256:sha(b.worldTriangles),secondSha256:sha(capture.evaluate().worldTriangles),
  triangles:capture.metadata.triangleCount,meshes:70,recomputedMembranes:4,
  recomputedFingers:8,recomputedLeading:2,recomputedTendons:2,recomputedWingClaws:10,recomputedLegs:4,recomputedToes:12,recomputedFootClaws:12,recomputedOral:2,recomputedJawRigid:4,recomputedUpperHead:8,recomputedNeckStitching:1,recomputedFullBody:1,recomputedCrest:1,ownedOtherSnapshots:0,
  feet:{toeMeshes:12,footClawMeshes:12,nearAndCoarseDefaultExact:true,
   realCallerWorldAndAttributesExact:true,supportedDefaultExact:true,inputsProfilesGeometryOwned:true},
  legs:{controls:legControls,changedMeshes:changedLegs,sha256:sha(legChanged.value.worldTriangles),
   realCallerRangesAndAttributesExact:true,positiveHistory:true,repeatExact:true,inputsOwned:true,
   fittedDefaultExact:true,supportResidual,activeSupportOverrideRejected:true,supportReplay:false},
  liveStateUntouched:true,metadataImmutable:true,outputIsolated:true,
  wingTubeFamilies:{names:familyNames,realCallerAttributesExact:true,phaseStripeExact:true,profileAndRampOwned:true},
  wingClaws:{names:clawMeshes.map(m=>m.name),positiveHistoryCallerWorldExact:true,
   localAttributesAndIndexExact:true,staticGeometryOwned:true,parentTransformOwned:true},
  fingerControl:{controls:fingerControls,changedMeshes:changedFingers,
   sha256:sha(fingerChanged.worldTriangles),repeatExact:true,realCallerExact:true},
  wingControl:{controls:wingControls,changedMeshes:changedWings,sha256:sha(wingChanged.worldTriangles),
   repeatExact:true,pretransitionRealCallerExact:true,lagResetResidual:lagResidual,targetOwned:true},
  coarse:{triangles:coarseCapture.metadata.triangleCount,acceptedExact:true,repeatExact:true},
  override:{changedMeshes,sha256:sha(changed.worldTriangles),repeatExact:true},
  nextPhase:{before:phase,after:nextCapture.metadata.controls.flapPhase,
   sha256:sha(next.worldTriangles),acceptedExact:true,envelope:changedEnvelope},
  sourceSha256:Object.fromEntries(['src/dragon/dragon.js','src/dragon/anatomy.js','src/dragon/parts.js'].map(p=>[p,createHash('sha256').update(readFileSync(root+'/'+p)).digest('hex')])),
  remainingOwnershipGaps:['Original torso/neck/tail and full body writer replay with shared derived crest/wing/head/limb pose; root/support/flight remain separate',
   'Root/chest/parent transforms replay explicit rootState via the shared production writer; defaults preserve accepted endpoints, not controller/flight integration',
   'Leg/toe/foot writers default to owned post-support inputs; legControls uses existing detached rig only with inactive support',
   'Support/landing fitting, root settling, terrain queries and flight integration remain live-only',
   'Finger control alternatives do not update membranes, leading bones, claws or the rest of the actor',
   'wingControls updates fingers, membranes, leading bones, tendons and wing claws, not body/head/limb families',
   'Head controls remain a scoped fourteen-head plus terminal body neck alternative; spineControls is the coherent geometry-only spine family',
   'Loaded head assets retain snapshot behavior; head and jaw overrides require procedural families',
   'Membrane option overrides do not pose bones or other meshes'],
  acceptance:false,CPUstrict:'FAILED',strictoutside:'OPEN',continuousFullrig:'OPEN',nativeGPU:'unknown'};
 writeFileSync(out+'dragon-evaluation.json',JSON.stringify(report,null,2));
 headDefault.body.dispose();headChanged.body.dispose();
 console.log(JSON.stringify(report,null,2));
}`;
registerHooks({load(url,context,next){
 const result=next(url,context);if(url!==target)return result;
 const source=String(result.source),marker='collision.beginStep(d.flight);d.update(h);';
 if(!source.includes(marker))throw Error('Accepted tick owner marker missing');
 return {...result,source:source.replace(marker,'assert.throws(()=>d.captureEvaluation(),/Capture requires/);\ncollision.beginStep(d.flight);d.update(h,{captureEvaluation:true});')+'\n'+appended};
}});
await import(target);
