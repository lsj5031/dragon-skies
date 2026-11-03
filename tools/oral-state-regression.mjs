// CPU-only: node tools/oral-state-regression.mjs OUTPUT_DIR ORIGINAL_ORAL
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

 const jawAngleFor=jaw=>.200+Math.max(0,jaw-.25)*.72;
 const casesFor=[
  ['under',h/4,.7+.00005/.72],
  ['over',h,.7+.00030/.72],
  ['zero',0,.7+.00005/.72],
  ['reverse-under',h/4,.7-.00005/.72],
  ['closed-floor',h/4,.2]
 ];
 const setup=jaw=>{
  const actor=fresh();actor.controls.jaw=.7;actor.repose(h);
  actor.controls.jaw=jaw;actor.flight._target.jaw=jaw;return actor;
 };

 const original=JSON.parse(readFileSync(process.argv[3]+'/original-oral-history.json','utf8'));
 const equal=(a,b,message)=>assert.equal(Buffer.compare(bytes(a),b),0,message);
 const checkWriter=(writer,item)=>{
  assert.deepEqual(writer.state,item.oral.state,'Owned cavity deadband state');
  assert.deepEqual(encode(writer.inputs),item.oral.inputs,'Owned cavity arrays and commissure anchors');
  for(const key of ['mouth','commissures']){
   const g=writer[key];
   for(const [attr,a]of [...Object.entries(g.attributes),['index',g.index]])
    equal(a.array,readFileSync(process.argv[3]+'/'+item.oral.attributes[key][attr].file),'Owned oral pregeometry '+key+'/'+attr);
  }
 };
 const mutate=writer=>{
  writer.state.lastCavAngle=.200;writer.inputs.cavity.cavRadiiX[3]*=2;
  writer.inputs.cavity.cavRoofLift[2]+=.2;writer.inputs.anchors[0].upper.set(7,8,9);
  writer.inputs.anchors[1].lowerNormal.set(1,0,0);
  for(const key of ['mouth','commissures']){
   for(const attr of ['position','normal','color'])writer[key].attributes[attr]?.array.fill(.17);
   writer[key].index.setX(0,3);
  }
 };
 const receipts={};let attributeCount=0,endpointChecks=0;
 for(const [name,dt,jaw]of casesFor){
  const item=original.cases[name],actor=setup(jaw),source=actor._oralWriter;
  equal(actorTriangles(actor.group),readFileSync(process.argv[3]+'/'+name+'-before.f64'),'Original supplied actor channels '+name);
  const create=actor.captureOralState(),ownedFlight=actor.flight.captureAirborneEvaluation();
  const sheets=actor.wings.flatMap(w=>[w.mem.captureState(),w.memArm.captureState()]);
  const first=create();checkWriter(first,item);first.update(jawAngleFor(.95));mutate(first);
  first.mouth.dispose();first.commissures.dispose();
  const again=create();checkWriter(again,item);again.mouth.dispose();again.commissures.dispose();
  source.update(.8);mutate(source);
  const writer=create();checkWriter(writer,item);
  actor._oralWriter=writer;actor._updateOralCavity=writer.update;
  for(const key of ['mouth','commissures'])actor.headGroup.getObjectByName(key).geometry=writer[key];
  for(let i=0;i<4;i++){
   const sheet=sheets[i]();actor.wings[Math.floor(i/2)][i%2?'memArm':'mem']=sheet;
   actor.group.getObjectByName(sheet.name).geometry=sheet.geometry;
  }
  const log=[];actor.flight=ownedFlight.evaluate(dt,environmentFor(log));
  assert.deepEqual(log,item.queries,'Previous flight/environment channel supplied explicitly '+name);
  assert.deepEqual(flightState(actor.flight),item.post,'Actual computed next flight state '+name);
  actor._applyPose(dt,true);
  assert.deepEqual(writer.state,item.postOralState,'Original cavity threshold transition '+name);
  const world=actorTriangles(actor.group);
  equal(world,readFileSync(process.argv[3]+'/'+name+'-after.f64'),'Owned oral history actual next full actor buffer '+name);
  actor.group.traverse(node=>{if(!node.isMesh)return;
   for(const [key,a]of [...Object.entries(node.geometry.attributes),['index',node.geometry.index]]){
    equal(a.array,readFileSync(process.argv[3]+'/'+item.attributes[node.name][key].file),'Original full actor local array '+name+'/'+node.name+'/'+key);attributeCount++;
   }
  });
  equal(writer.mouth.attributes.normal.array,readFileSync(process.argv[3]+'/'+item.oral.attributes.mouth.normal.file),
   'Cavity writer remains position-only; captured normals do not change '+name);
  const endpoint=actor.captureEvaluation().evaluate();
  equal(endpoint.worldTriangles,bytes(world),'Existing captured oral transition compatibility '+name);endpointChecks++;
  writeFileSync(out+'oral-owned-'+name+'.f64',bytes(world));
  receipts[name]={worldResidual:0,originalResetResidual:item.resetResidual,worldSha256:hash(world),dt,
   preCavityAngle:item.oral.state.lastCavAngle,postCavityAngle:writer.state.lastCavAngle};
  const finalCopy=create();checkWriter(finalCopy,item);finalCopy.mouth.dispose();finalCopy.commissures.dispose();
 }
 const excluded=setup(.7);excluded.headAssetStatus='loaded';
 assert.throws(()=>excluded.captureOralState(),/procedural oral writer/);
 const report={status:'OWNED_ORAL_PRETRANSITION_STATE_PASS',cases:receipts,attributeCount,endpointChecks,oralHistory:true,
  otherChannels:'Explicit supplied actor/rig/static geometry; existing owned airborne flight and membrane snapshots; explicit environment',
  actorOwnership:false,collisionHistory:false,landingSupport:false,continuousFullactor:false,
  CPUstrict:'FAILED',strictoutside:'OPEN',fullrig:'OPEN',nativeGPU:'unknown',acceptance:false};
 writeFileSync(out+'oral-state.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}`;
registerHooks({load(url,context,next){
 const result=next(url,context);if(url!==target)return result;
 return {...result,source:String(result.source)+'\n'+appended};
}});
await import(target);
