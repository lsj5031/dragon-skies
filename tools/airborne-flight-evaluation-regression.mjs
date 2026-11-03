// CPU-only: node tools/airborne-flight-evaluation-regression.mjs OUTPUT_DIR ORIGINAL_AIRBORNE
import {registerHooks} from 'node:module';
const target=new URL('./nonlinear-intratick-regression.mjs',import.meta.url).href;
const appended=String.raw`
{
 const scalarState=f=>Object.fromEntries(Object.entries(f).filter(([k,v])=>v===null||['number','string','boolean'].includes(typeof v)));
 const flightState=f=>({scalars:scalarState(f),position:f.position.toArray(),quaternion:f.quaternion.toArray(),
  circleCenter:f.circleCenter.toArray(),controls:{...f.controls},target:{...f._target},input:{...f.input},
  state:f.state?{...f.state,position:f.state.position.toArray(),quaternion:f.state.quaternion.toArray()}:null});
 const fresh=()=>{const actor=make(position);collision.beginStep(actor.flight);collision.protectObject(actor.group,actor.flight);
  collision.beginStep(actor.flight);actor.update(h,{captureEvaluation:true});return actor;};
 const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
 const hash=a=>createHash('sha256').update(bytes(a)).digest('hex');
 const encode=v=>v===undefined?'undefined':typeof v==='number'&&!Number.isFinite(v)?String(v):
  v?.toArray?v.toArray():Array.isArray(v)?v.map(encode):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,encode(x)])):v;
 function environmentFor(log){
  const provider=Object.create(collision);
  for(const name of ['beginStep','contactHeight','flightClearanceHeight','finiteFlightBlocked','usesFiniteFlightClearance','handlesTerrain','resolve']){
   const original=collision[name];if(!original)continue;
   provider[name]=function(...args){
    const input=args.map(a=>a?.controls?flightState(a):encode(a)),value=original.apply(collision,args);
    log.push({name,input,result:encode(value),...(name==='resolve'?{after:flightState(args[0])}:{})});return value;
   };
  }
  return {collision:provider,ground:(...args)=>{const value=map.heightAt(...args);log.push({name:'ground',input:args,result:encode(value)});return value;}};
 }

 const original=JSON.parse(readFileSync(process.argv[3]+'/original-airborne.json','utf8'));
 const restore=(actor,pre)=>{
  const f=actor.flight;Object.assign(f,pre.scalars);
  f.position.fromArray(pre.position);f.quaternion.fromArray(pre.quaternion);f.circleCenter.fromArray(pre.circleCenter);
  f.controls={...pre.controls};f._target={...pre.target};f.input={...pre.input};
  if(pre.state)f.state={...pre.state,position:f.position,quaternion:f.quaternion};
 };
 const equalWorld=(a,b,message)=>assert.equal(Buffer.compare(bytes(a),b),0,message);
 const receipts={};let attributeCount=0;
 for(const [name,fixture]of Object.entries(original.cases)){
  const actor=fresh();restore(actor,fixture.pre);
  equalWorld(actorTriangles(actor.group),readFileSync(process.argv[3]+'/'+name+'-before.f64'),'Original pretransition meshes '+name);
  const f=actor.flight,owner=f.captureAirborneEvaluation(),before=flightState(f),log=[],env=environmentFor(log);
  assert.equal(owner.metadata.rootDynamics,true);assert.equal(owner.metadata.collisionHistory,false);assert.equal(owner.metadata.meshHistory,false);
  const next=owner.evaluate(fixture.dt,env);
  assert.deepEqual(flightState(next),fixture.post,'Owned next-tick flight/root/control state exact '+name);
  assert.deepEqual(log,fixture.queries,'Computed environment query coordinates/results and collision effects exact '+name);
  assert.deepEqual(flightState(f),before,'Detached integration cannot mutate live flight '+name);
  assert.notEqual(next,f);assert.equal(next.state.position,next.position);assert.equal(next.state.quaternion,next.quaternion);
  actor.flight=next;actor.repose(fixture.dt);
  const world=actorTriangles(actor.group),savedWorld=readFileSync(process.argv[3]+'/'+name+'-after.f64');
  equalWorld(world,savedWorld,'Owned computed flight/root drives actual producer meshes without original post-dynamics/root '+name);
  actor.group.traverse(node=>{if(!node.isMesh)return;
   for(const [key,a]of [...Object.entries(node.geometry.attributes),['index',node.geometry.index]]){
    const saved=fixture.attributes[node.name][key],actual=bytes(a.array);
    assert.equal(createHash('sha256').update(actual).digest('hex'),saved.sha256,'Original local array '+name+'/'+node.name+'/'+key);
    assert.equal(Buffer.compare(actual,readFileSync(process.argv[3]+'/'+saved.file)),0);attributeCount++;
   }
  });
  writeFileSync(out+'airborne-'+name+'.f64',bytes(world));
  next.position.set(8,9,10);next.quaternion.set(0,0,0,1);next.circleCenter.set(12,13,14);
  next.controls.neckArch+=2;next._target.neckArch-=3;next.input.sprint=!next.input.sprint;
  assert.deepEqual(flightState(owner.evaluate(fixture.dt,environmentFor([]))),fixture.post,'Output isolation '+name);
  f.position.set(21,22,23);f.quaternion.set(0,0,0,1);f.circleCenter.set(3,90,70);
  f.heading+=.5;f.t+=8;f.manualBlend=.2;f.speed=9;f.nextModeIn=1;f.fire=.97;f.burst=9;
  f.controls.flapAmp=.9;f._target.neckArch=.8;f.input.turn=-1;f.input.sprint=!f.input.sprint;
  f.ground=()=>{throw Error('Borrowed live ground');};f.collision=null;
  assert.deepEqual(flightState(owner.evaluate(fixture.dt,environmentFor([]))),fixture.post,'Owned prestep flight survives live edits '+name);
  for(const dt of [-1,NaN,Infinity,'0',null])assert.throws(()=>owner.evaluate(dt,env),/dt/);
  for(const bad of [null,[],{}, {ground:null},{ground:0,collision:null},{ground:null,collision:{}},
   {ground:null,collision:null,unknown:1}])assert.throws(()=>owner.evaluate(fixture.dt,bad),/explicit ground and collision/);
  const bare=owner.evaluate(fixture.dt,{ground:null,collision:null});
  assert([...bare.position.toArray(),...bare.quaternion.toArray()].every(Number.isFinite));
  receipts[name]={flight:'EXACT',queries:'EXACT',controls:'EXACT',target:'EXACT',time:'EXACT',worldResidual:0,
   priorStaleRootResidual:fixture.residual,worldSha256:hash(world),dt:fixture.dt};
 }
 const excluded=fresh();
 for(const field of ['perched','finiteSupportLanding']){
  excluded.flight[field]=true;assert.throws(()=>excluded.flight.captureAirborneEvaluation(),/excludes landing/);excluded.flight[field]=false;
 }
 excluded.flight.landing={x:1,y:2,z:3,t:0};assert.throws(()=>excluded.flight.captureAirborneEvaluation(),/excludes landing/);
 excluded.flight.landing=null;
 const boundary=excluded.flight.captureAirborneEvaluation();
 assert.throws(()=>boundary.evaluate(h,{ground:null,collision:{beginStep:f=>{f.perched=true;},resolve:()=>null}}),/supported flight state/);
 assert.throws(()=>boundary.evaluate(h,{ground:null,collision:{resolve:f=>{f.perched=true;}}}),/supported flight state/);
 const reset=fresh(),primary=original.cases.next;restore(reset,primary.pre);
 const historyOwner=reset.flight.captureAirborneEvaluation();
 reset.repose(0); // The flight capture does not own or restore mesh lag history.
 reset.flight=historyOwner.evaluate(primary.dt,environmentFor([]));reset.repose(primary.dt);
 const resetWorld=actorTriangles(reset.group),expected=readFileSync(process.argv[3]+'/next-after.f64');
 const expectedWorld=new Float64Array(expected.buffer,expected.byteOffset,expected.byteLength/8);
 let meshHistoryResidual=0;
 for(let k=0;k<resetWorld.length;k++)meshHistoryResidual=Math.max(meshHistoryResidual,Math.abs(resetWorld[k]-expectedWorld[k]));
 assert(meshHistoryResidual>1e-6,'Flight ownership must not be mistaken for owned mesh history');
 writeFileSync(out+'mesh-history-reset.f64',bytes(resetWorld));
 writeFileSync(out+'mesh-history-blocker.json',JSON.stringify({meshHistoryResidual,ownedMeshHistory:false},null,2));
 if(process.argv[4]==='--require-owned-mesh-history')assert.equal(meshHistoryResidual,0,
  'BLOCKER: actual airborne flight/root replay does not own pretransition membrane/oral mesh history');
 const report={status:'OWNED_AIRBORNE_FLIGHT_ROOT_REPLAY_PASS',cases:receipts,attributeCount,
  rootDynamics:true,originalPostDynamicsInput:false,originalPostRootInput:false,environment:'Explicit actual world queries',
  meshHistory:false,collisionHistory:false,landingPerchSupport:false,continuousFullactor:false,
  CPUstrict:'FAILED',strictoutside:'OPEN',fullrig:'OPEN',nativeGPU:'unknown',acceptance:false};
 writeFileSync(out+'airborne-flight-evaluation.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}`;
registerHooks({load(url,context,next){
 const result=next(url,context);if(url!==target)return result;
 return {...result,source:String(result.source)+'\n'+appended};
}});
await import(target);
