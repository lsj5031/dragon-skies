// CPU-only: node tools/composed-actor-regression.mjs OUTPUT_DIR ORIGINAL_COMPOSED
import {registerHooks} from 'node:module';
const target=new URL('./nonlinear-intratick-regression.mjs',import.meta.url).href;
const adapterImport='import {captureOwnedActorCandidate} from '+JSON.stringify(new URL('./owned-actor-candidate.mjs',import.meta.url).href)+';\n';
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


 const casesFor=[['release',h],['quarter',h/4],['zero',0],['arrival-reset',h],['no-height',h],['turn',h],['arrival-moved',h],['turn-phase',h]];
 const supportState=a=>({_supportBlend:a._supportBlend,_supportArrivalRevision:a._supportArrivalRevision});
 const setup=name=>{
  const actor=fresh(),f=actor.flight;
  if(name==='turn-phase'){f.flapPhase=f.controls.flapPhase=f._target.flapPhase=Math.PI-.15;actor.repose(h);return actor;}
  if(name==='turn')return actor;f.arrive(f.position.clone(),f.heading);f.perch();
  for(let i=0;i<6;i++){collision.beginStep(f);actor.update(h);}
  f.takeOff();
  if(name==='arrival-reset')f.arrive(f.position.clone(),f.heading);
  if(name==='arrival-moved'){f.arrive(f.position.clone().add(new T.Vector3(1.2,.3,-.6)),f.heading+.4);const parent=new T.Group();parent.position.set(-3,4,2);parent.rotation.set(.1,.2,.05);parent.scale.set(1.1,.9,1.2);parent.add(actor.group);parent.updateMatrixWorld(true);}
  return actor;
 };
 const environment=(name,log)=>{const env=environmentFor(log);if(name==='no-height')env.collision.contactHeight=null;return env;};
 const originals=JSON.parse(readFileSync(process.argv[3]+'/original-composed-history.json','utf8')).cases;
 const equal=(a,b,message)=>assert.equal(Buffer.compare(bytes(a),b),0,message);
 const contaminate=actor=>{
  actor._chestOffset.set(.8,.7,.6);actor._neckPort[0].p.addScalar(.4);actor._neckPort[1].n.set(1,0,0);
  actor._prof.radiiY[3]+=.5;actor.rig.prof.radii[5]+=.3;actor._bodyTubeOpts.radii[4]+=.2;
  actor._leadRootRamp24[2][0][1].setRGB(.1,.2,.3);actor.spikes.local.fill(.27);
  actor.headGroup.scale.set(1.8,.7,1.1);actor.group.scale.set(1.2,.8,1.3);
  actor.group.traverse(n=>{if(n.isMesh){for(const a of Object.values(n.geometry.attributes))a.array.fill(.13);n.geometry.index?.array.fill(0);}});
  for(let p=actor.group.parent;p;p=p.parent){p.position.addScalar(3);p.scale.set(2,3,4);p.updateMatrixWorld(true);}
  actor.flight.position.set(5,6,7);actor.flight.controls.tailPitch=.8;actor.flight._target.wingFold=.9;
  actor._supportBlend=.96;actor._supportArrivalRevision=-70;
 };
 let attributeCount=0;const receipts={};
 for(const [name,dt]of casesFor){
  const source=setup(name),item=originals[name];
  equal(actorTriangles(source.group),readFileSync(process.argv[3]+'/'+name+'-before.f64'),'Original composed preactor '+name);
  const replay=captureOwnedActorCandidate(source);
  const check=()=>{
   const log=[],result=replay.evaluate(dt,environment(name,log));
   assert.deepEqual(JSON.parse(JSON.stringify(log)),item.queries,'Composed original production query trace '+name);
   equal(result.worldTriangles,readFileSync(process.argv[3]+'/'+name+'-after.f64'),'Composed original fullbuffer '+name);
   equal(actorTriangles(result.actor.group),bytes(result.worldTriangles),'Actual actor and owned endpoint agree '+name);
   result.actor.group.traverse(n=>{if(n.isMesh)for(const [key,a]of [...Object.entries(n.geometry.attributes),['index',n.geometry.index]])
    equal(a.array,readFileSync(process.argv[3]+'/'+item.attributes[n.name][key].file),'Composed original local array '+name+'/'+n.name+'/'+key);});
   return result;
  };
  const first=check();contaminate(first.actor);first.worldTriangles.fill(.22);
  contaminate(source);
  const next=check();check();
  next.actor.group.traverse(n=>{if(n.isMesh)attributeCount+=Object.keys(n.geometry.attributes).length+1;});
  writeFileSync(out+'composed-owned-'+name+'.f64',bytes(next.worldTriangles));
  const gateActor=check().actor,beforeGate=actorTriangles(gateActor.group);
  const response=collision.protectObject(gateActor.group,gateActor.flight),afterGate=actorTriangles(gateActor.group);
  let gateResidual=0;for(let i=0;i<beforeGate.length;i++)gateResidual=Math.max(gateResidual,Math.abs(beforeGate[i]-afterGate[i]));
  receipts[name]={worldResidual:0,worldSha256:hash(next.worldTriangles),callerGate:{status:'ENDPOINT_OBSERVATION_NOT_ACCEPTANCE',
   pushes:response.pushes,narrowphase:response.narrowphase,geometryResidual:gateResidual,
   beforeSha256:hash(beforeGate),afterSha256:hash(afterGate)}};
 }
 const report={status:'COMPOSED_OWNED_ACTOR_CANDIDATE_PASS',cases:receipts,attributeCount,
  geometryInputsOwned:true,sourceAndOutputIsolation:true,actualProductionPose:true,
  environmentAndCollisionMaps:'explicit external providers, NOT owned',callerAcceptance:false,continuousFullrig:false,
  CPUstrict:'FAILED',strictoutside:'OPEN',fullrig:'OPEN',nativeGPU:'unknown',CGaccepted:false};
 writeFileSync(out+'composed-state.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}`;
registerHooks({load(url,context,next){
 const result=next(url,context);if(url!==target)return result;
 return {...result,source:adapterImport+String(result.source).split('const d=make(position);')[0]+'\n'+appended};
}});
await import(target);
