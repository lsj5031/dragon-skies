// CPU-only: node tools/flight-control-evaluation-regression.mjs OUTPUT_DIR ORIGINAL_CONTROLLER
import {registerHooks} from 'node:module';
const target=new URL('./nonlinear-intratick-regression.mjs',import.meta.url).href;
const appended=String.raw`
{
 const original=JSON.parse(readFileSync(process.argv[3]+'/original-controller.json','utf8'));
 const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
 const equalWorld=(a,b,message)=>assert.equal(Buffer.compare(bytes(a),b),0,message);
 const configure=(actor,pre)=>{
  const f=actor.flight;
  for(const key of ['t','seed','behaviour','burst','flapPhase','fire','perched','landing'])f[key]=pre[key];
  Object.assign(f,pre.dynamics);
  Object.assign(f.controls,pre.controls);Object.assign(f._target,pre.target);Object.assign(f.input,pre.input);
 };
 const fresh=()=>{
  const actor=make(position);collision.beginStep(actor.flight);collision.protectObject(actor.group,actor.flight);
  collision.beginStep(actor.flight);actor.update(h,{captureEvaluation:true});return actor;
 };
 const view=f=>JSON.stringify(Object.fromEntries(Object.entries(f).filter(([k])=>!['collision','ground'].includes(k))));
 const receipts={};let attributeCount=0;
 for(const [name,fixture]of Object.entries(original.cases)){
  const actor=fresh();configure(actor,fixture.pre);
  const f=actor.flight,owner=f.captureControlEvaluation(),before=view(f),context={...fixture.context};
  assert.equal(owner.metadata.rootDynamics,false);assert.equal(owner.metadata.meshHistory,false);
  const result=owner.evaluate(fixture.dt,context);
  assert.deepEqual(result.controls,fixture.post.controls,'Original production controls exact '+name);
  assert.deepEqual(result.target,fixture.post.target,'Original production target history exact '+name);
  assert.equal(result.time,fixture.post.t,'Original production time exact '+name);
  assert.equal(view(f),before,'Detached smoothing cannot mutate the live controller '+name);
  assert.deepEqual(context,fixture.context,'Post-dynamics input must not be mutated');
  result.controls.neckArch+=2;result.target.neckArch-=3;result.time+=8;
  assert.deepEqual(owner.evaluate(fixture.dt,context).controls,fixture.post.controls,'Output control isolation');
  assert.deepEqual(owner.evaluate(fixture.dt,context).target,fixture.post.target,'Output target isolation');
  f.controls.neckArch+=.7;f._target.neckArch-=.8;f.fire=.97;f.seed+=3;f.t+=9;
  f.burst=9;f.flapPhase+=.1;f.input.sprint=!f.input.sprint;f.behaviour='circle';
  const owned=owner.evaluate(fixture.dt,context);
  assert.deepEqual(owned.controls,fixture.post.controls,'Captured controls/static inputs must own later live edits '+name);
  assert.deepEqual(owned.target,fixture.post.target,'Captured target history must own later live edits '+name);
  assert.equal(owned.time,fixture.post.t);
  assert.deepEqual(context,fixture.context);
  for(const dt of [-1,NaN,Infinity,'0',null])assert.throws(()=>owner.evaluate(dt,context),/dt/);
  for(const bad of [null,[],{}, {...context,altErr:NaN},{...context,mode:'perched'},{...context,unknown:1}]){
   assert.throws(()=>owner.evaluate(fixture.dt,bad),/post-dynamics context/);
  }
  const live=fresh();configure(live,fixture.pre);collision.beginStep(live.flight);live.update(fixture.dt);
  assert.deepEqual(live.controls,fixture.post.controls,'Refactored live production controls exact '+name);
  assert.deepEqual(live.flight._target,fixture.post.target,'Refactored live targets exact '+name);
  const liveWorld=actorTriangles(live.group),savedWorld=readFileSync(process.argv[3]+'/'+name+'-after.f64');
  equalWorld(liveWorld,savedWorld,'Original live full actor exact '+name);
  const replay=fresh();configure(replay,fixture.pre);
  equalWorld(actorTriangles(replay.group),readFileSync(process.argv[3]+'/'+name+'-before.f64'),'Pretransition geometry/history exact '+name);
  const rf=replay.flight,values=rf.captureControlEvaluation().evaluate(fixture.dt,fixture.context);
  Object.assign(rf.controls,values.controls);Object.assign(rf._target,values.target);rf.t=values.time;
  for(const key of ['heading','pitch','roll','mode'])rf[key]=fixture.context[key];
  rf.position.set(fixture.rootState.position.x,fixture.rootState.position.y,fixture.rootState.position.z);
  rf._snapshot();replay.repose(fixture.dt);
  const replayWorld=actorTriangles(replay.group);
  equalWorld(replayWorld,savedWorld,'Detached controller outputs feed actual mesh writers with preserved prehistory '+name);
  if(name==='next')replay.group.traverse(node=>{if(!node.isMesh)return;
   for(const [key,a]of [...Object.entries(node.geometry.attributes),['index',node.geometry.index]]){
    const saved=fixture.attributes[node.name][key],actual=bytes(a.array);
    assert.equal(createHash('sha256').update(actual).digest('hex'),saved.sha256,'Original local array '+node.name+'/'+key);
    assert.equal(Buffer.compare(actual,readFileSync(process.argv[3]+'/'+saved.file)),0);attributeCount++;
   }
  });
  writeFileSync(out+'controller-'+name+'.f64',bytes(replayWorld));
  receipts[name]={controls:'EXACT',target:'EXACT',time:'EXACT',worldResidual:0,priorRootOnlyResidual:fixture.residual,
   worldSha256:createHash('sha256').update(bytes(replayWorld)).digest('hex'),dt:fixture.dt};
 }
 const blocked=fresh();blocked.flight.perched=true;
 assert.throws(()=>blocked.flight.captureControlEvaluation(),/airborne flight/);
 blocked.flight.perched=false;blocked.flight.landing={x:1,z:2,y:3,t:0};
 assert.throws(()=>blocked.flight.captureControlEvaluation(),/airborne flight/);
 const report={status:'OWNED_AIRBORNE_CONTROL_TARGET_REPLAY_PASS',cases:receipts,attributeCount,
  scope:'Actual shared airborne posture/wing beat/smoothing and root control writer; owned prestep controls/targets/time/static action inputs; supplied post-dynamics context',
  rootDynamics:false,ownedMeshHistory:false,landingPerchSupport:false,continuousFullactor:false,
  CPUstrict:'FAILED',strictoutside:'OPEN',fullrig:'OPEN',nativeGPU:'unknown',acceptance:false};
 writeFileSync(out+'flight-control-evaluation.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}`;
registerHooks({load(url,context,next){
 const result=next(url,context);if(url!==target)return result;
 return {...result,source:String(result.source)+'\n'+appended};
}});
await import(target);
