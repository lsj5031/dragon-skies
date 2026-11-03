// CPU-only: node tools/support-state-regression.mjs OUTPUT_DIR ORIGINAL_SUPPORT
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


 const casesFor=[['release',h],['quarter',h/4],['zero',0],['arrival-reset',h],['no-height',h]];
 const supportState=a=>({_supportBlend:a._supportBlend,_supportArrivalRevision:a._supportArrivalRevision});
 const setup=name=>{
  const actor=fresh(),f=actor.flight;f.arrive(f.position.clone(),f.heading);f.perch();
  for(let i=0;i<6;i++){collision.beginStep(f);actor.update(h);}
  f.takeOff();
  if(name==='arrival-reset')f.arrive(f.position.clone(),f.heading);
  return actor;
 };
 const environment=(name,log)=>{const env=environmentFor(log);if(name==='no-height')env.collision.contactHeight=null;return env;};

 const original=JSON.parse(readFileSync(process.argv[3]+'/original-support-history.json','utf8'));
 const equal=(a,b,message)=>assert.equal(Buffer.compare(bytes(a),b),0,message);
 const receipts={};let attributeCount=0,endpointChecks=0;
 for(const [name,dt]of casesFor){
  const source=setup(name),item=original.cases[name];
  equal(actorTriangles(source.group),readFileSync(process.argv[3]+'/'+name+'-before.f64'),'Original supplied preactor '+name);
  assert.deepEqual(supportState(source),item.support,'Original support history '+name);
  const support=source.captureSupportEvaluation(),flight=source.flight.captureAirborneEvaluation(),oral=source.captureOralState();
  const sheets=source.wings.flatMap(w=>[w.mem.captureState(),w.memArm.captureState()]);
  const run=()=>{
   const actor=setup(name),writer=oral();
   actor._oralWriter=writer;actor._updateOralCavity=writer.update;
   for(const key of ['mouth','commissures'])actor.headGroup.getObjectByName(key).geometry=writer[key];
   for(let i=0;i<4;i++){
    const sheet=sheets[i]();actor.wings[Math.floor(i/2)][i%2?'memArm':'mem']=sheet;
    actor.group.getObjectByName(sheet.name).geometry=sheet.geometry;
   }
   const log=[];actor.flight=flight.evaluate(dt,environment(name,log));
   let result=null,rigJoints=null;
   actor._supportPose=(j,step,captured)=>{
    rigJoints=j;
    result=support.evaluate(j,step,{flight:actor.flight,group:actor.group},captured);
    assert.deepEqual(result,item.postSupport,'Owned support release/arrival state '+name);
    Object.assign(actor,result);
   };
   // Corrupt this supplied actor's old history: the captured evaluator must be the producer.
   actor._supportBlend=.97;actor._supportArrivalRevision=-91;
   actor._applyPose(dt,true);
   // Match JSON fixture encoding of signed zero; geometry bytes stay exact.
   assert.deepEqual(JSON.parse(JSON.stringify(log)),item.queries,'Explicit actual environment queries '+name);
   assert.deepEqual(JSON.parse(JSON.stringify(flightState(actor.flight))),item.post,'Owned computed next flight channel '+name);
   const world=actorTriangles(actor.group);
   equal(world,readFileSync(process.argv[3]+'/'+name+'-after.f64'),'Owned support actual next full actor buffer '+name);
   actor.group.traverse(node=>{if(!node.isMesh)return;
    for(const [key,a]of [...Object.entries(node.geometry.attributes),['index',node.geometry.index]]){
     equal(a.array,readFileSync(process.argv[3]+'/'+item.attributes[node.name][key].file),'Original full actor array '+name+'/'+node.name+'/'+key);
    }
   });
   return {actor,result,world,rigJoints};
  };
  const first=run();first.result._supportBlend=.9;first.result._supportArrivalRevision=-77;
  first.actor.flight.position.set(8,9,10);first.actor.group.position.set(17,18,19);
  first.rigJoints.legs[0].joints[0].set(4,5,6);
  source.flight.perch();source.repose(.3);
  source._supportBlend=.96;source._supportArrivalRevision=-70;
  source.group.position.set(31,32,33);source.group.updateMatrixWorld(true);
  const next=run();run();
  next.actor.group.traverse(node=>{if(node.isMesh)attributeCount+=Object.keys(node.geometry.attributes).length+1;});
  equal(next.actor.captureEvaluation().evaluate().worldTriangles,bytes(next.world),'Existing fitted endpoint compatibility '+name);endpointChecks++;
  writeFileSync(out+'support-owned-'+name+'.f64',bytes(next.world));
  receipts[name]={worldResidual:0,worldSha256:hash(next.world),originalResetResidual:item.resetResidual,pre:item.support,post:item.postSupport};
  for(const dtBad of [-1,NaN,Infinity])assert.throws(()=>support.evaluate(next.rigJoints,dtBad,{flight:next.actor.flight,group:next.actor.group}),/finite nonnegative/);
  assert.throws(()=>support.evaluate(next.rigJoints,dt,null),/explicit rig joints/);
 }
 const report={status:'OWNED_SUPPORT_HISTORY_PASS',cases:receipts,attributeCount,endpointChecks,
  supportHistory:true,otherChannels:'Explicit supplied actor/rig/profiles/static geometry/root; existing owned flight, oral and membrane producers; explicit environment',
  actorOwnership:false,collisionHistory:false,landingSupport:false,continuousFullactor:false,
  CPUstrict:'FAILED',strictoutside:'OPEN',fullrig:'OPEN',nativeGPU:'unknown',acceptance:false};
 writeFileSync(out+'support-state.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}`;
registerHooks({load(url,context,next){
 const result=next(url,context);if(url!==target)return result;
 return {...result,source:String(result.source).split('const d=make(position);')[0]+'\n'+appended};
}});
await import(target);
