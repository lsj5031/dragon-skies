// CPU-only: node tools/collision-exhaustion-regression.mjs OUTPUT_DIR [ORIGINAL_DIR]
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
 const expectedPath='/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/parent-20261103-1708/A/original-caller-gate/original-caller-gate.json';
 const originalArrival=JSON.parse(readFileSync(expectedPath,'utf8'));
 const specifications=[
  ['arrival-reset',h],['embedded-zero',0],['embedded-lowfps',1/20],['embedded-fast-turn',1/30],
  ['clear-turn',h],['clear-fast-lowfps',1/10],['clear-partial-work',h]
 ];
 const receipts={};
 for(const [name,dt]of specifications){
  const actor=name.startsWith('clear')?fresh():setup('arrival-reset'),f=actor.flight;
  if(name==='clear-partial-work'){f.position.y-=.1;f._snapshot();}
  if(name==='embedded-lowfps'){f.input.manual=true;f.input.turn=1;f.turnRate=.6;f.speed=60;}
  if(name==='embedded-fast-turn'){f.input.manual=true;f.input.turn=-1;f.turnRate=-.8;f.speed=95;f.burst=3;}
  if(name==='clear-fast-lowfps'){f.arrive(f.position.clone().add(new T.Vector3(0,100,0)),f.heading);f.input.manual=true;f.input.turn=1;f.speed=95;f.turnRate=.8;}
  const env=environmentFor([]);f.ground=env.ground;f.collision=env.collision;env.collision.beginStep(f);actor.update(dt);
  const before=actorTriangles(actor.group);
  let contained=0;
  if(name==='arrival-reset')actor.group.traverse(n=>{if(n.isMesh){const a=n.geometry.attributes.position;
   for(let i=0;i<a.count;i++)if(collision.insideAbove(new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(n.matrixWorld)))contained++;
  }});
  const response=collision.protectObject(actor.group,f),after=actorTriangles(actor.group);
  const stable=Object.fromEntries(Object.entries(response).filter(([k])=>!['ms','buildMs','solveMs','snapshotMs','transactionMs'].includes(k)));
  receipts[name]={dt,beforeSha256:hash(before),afterSha256:hash(after),containedVertices:contained,response:stable};
  writeFileSync(out+name+'-before.f64',bytes(before));writeFileSync(out+name+'-after.f64',bytes(after));
  if(name==='arrival-reset'){
   assert.equal(hash(before),originalArrival.beforeSha256,'Exact original arrival pre-contact buffer');
   assert.equal(hash(after),originalArrival.afterSha256,'Legitimate original contact correction must remain exact');
   assert.equal(contained,535,'Original starting pose has actual closed-solid containment');
   assert.equal(response.pushes,4);assert.equal(response.narrowphase.work,65536);assert.equal(response.narrowphase.exhausted,true);
  }
 }
 writeFileSync(out+'collision-exhaustion.json',JSON.stringify({status:'COLLISION_EXHAUSTION_CASES_SAVED',cases:receipts},null,2));
 console.log(JSON.stringify(Object.fromEntries(Object.entries(receipts).map(([k,v])=>[k,{contained:v.containedVertices,response:v.response}])),null,2));
 if(process.argv[3]&&process.argv[3]!=='--record-original'){
  const baseline=JSON.parse(readFileSync(process.argv[3]+'/collision-exhaustion.json','utf8')).cases;
  for(const [name,item]of Object.entries(receipts)){
   const old=baseline[name],{recovering,...oldRest}=old.response,{recovering:now,...rest}=item.response;
   assert.deepEqual(rest,oldRest,'Preserve original collision work, correction, thresholds and all other response fields '+name);
   assert.equal(!!now,!!recovering||!!item.response.narrowphase?.exhausted,'Only unresolved work changes recovery '+name);
   equalBinary(item,name+'-before.f64');equalBinary(item,name+'-after.f64');
   function equalBinary(item,file){assert.equal(Buffer.compare(readFileSync(out+file),readFileSync(process.argv[3]+'/'+file)),0,'Original full actor contact geometry preserved '+file);}
  }
 }
 assert.equal(receipts['clear-turn'].response.pushes,0,'Clear turning actor must not gain correction');
 assert.equal(!!receipts['clear-turn'].response.recovering,false,'Clear turn must not enter recovery');
 assert.equal(receipts['clear-fast-lowfps'].response.pushes,0,'Clear fast lowFPS must not gain correction');
 // Range rejection changes enumeration cost, not this completed nonzero-work
 // control: neither zero work nor an unresolved budget is the case under test.
 const partial=receipts['clear-partial-work'].response.narrowphase;
 assert(partial.work>0&&partial.work<partial.budget,'Discriminating completed nonzero work control');
 assert.equal(receipts['clear-partial-work'].response.narrowphase.exhausted,false);
 assert.equal(receipts['clear-partial-work'].response.pushes,0);
 assert.equal(receipts['clear-partial-work'].response.recovering,false,'Completed nonzero work must not force recovery');
 let exhausted=0;
 for(const [name,item]of Object.entries(receipts))if(item.response.narrowphase?.exhausted){
  exhausted++;assert.equal(item.response.recovering,true,
   'Unresolved collision narrowphase must remain recovering, not report settled: '+name);
 }
 assert(exhausted>=1);
 console.log('COLLISION_EXHAUSTION_RECOVERY_PASS',exhausted);
}`;
registerHooks({load(url,context,next){const result=next(url,context);if(url!==target)return result;
 return {...result,source:String(result.source).split('const d=make(position);')[0]+'\n'+appended};}});
await import(target);
