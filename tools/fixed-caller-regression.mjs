// CPU-only: node tools/fixed-caller-regression.mjs OUTPUT_DIR
// Reuse only the actual world/bootstrap fixtures, not prior acceptance assertions.
import {registerHooks} from 'node:module';
const body=String.raw`
 const {createDragon}=await import(out+'world/world-graph.mjs'),step=1/120;
 const makeCaller=(count=0,start=position.clone().add(new T.Vector3(0,100,0)))=>createDragon({
  scene:new T.Scene(),sunDir:new T.Vector3(0,1,0),count,heading:0,ground:map.heightAt,collision,start});
 const command={turn:-1,pitch:.2,sprint:false,manual:true,held:3};
 const caller=makeCaller(),reference=makeCaller(),d=caller.instance,f=d.flight;
 assert.equal(typeof caller.advanceFixed,'function','Existing isolated createDragon caller needs fixed advancement');
 const identity=[d,f,d.group],rows=[];
 const manual=input=>{reference.instance.flight.input=Object.freeze({...input});collision.beginStep(reference.instance.flight);
  reference.instance.update(step,{captureEvaluation:true});const response=collision.protectObject(reference.group,reference.instance.flight);
  return {hash:hash(actorTriangles(reference.group)),response:stable(response)};};
 const stable=r=>Object.fromEntries(Object.entries(r).filter(([k])=>!['ms','buildMs','solveMs'].includes(k)));
 const compare=(result,inputs)=>{assert.equal(result.endpoints.length,inputs.length);
  for(let i=0;i<inputs.length;i++){
   const expected=manual(inputs[i]),e=result.endpoints[i];
   assert.deepEqual(e.input,inputs[i]);assert.deepEqual(stable(e.response),expected.response);
   const buffer=e.pose.evaluate().worldTriangles;
   assert.equal(hash(buffer),expected.hash);
   writeFileSync(out+'endpoint-'+rows.length+'.f64',bytes(buffer));rows.push({input:e.input,hash:expected.hash});
  }
  assert.equal(hash(actorTriangles(d.group)),hash(actorTriangles(reference.group)));
  assert.deepEqual([d,f,d.group],identity);assert.equal(result.continuousCertified,false);
 };
 const original={...command},first=caller.advanceFixed(step*.4,{input:command});
 assert.equal(first.advanced,0);assert.equal(first.pending,step*.4);assert.equal(first.unadvanced,0);
 assert.throws(()=>caller.update(step),/Finish isolated/);
 command.turn=1;command.pitch=-.6;command.sprint=true;command.held=4;
 assert.throws(()=>caller.advanceFixed(.05,{input:{...command,turn:2}}),/Invalid fixed/);
 const second=caller.advanceFixed(step*2.6,{input:command});compare(second,[original,{...command},{...command}]);
 assert.equal(second.pending,0);assert.equal(second.unadvanced,0);
 // Changes while a step is incomplete do not rewrite its starting command.
 const third=caller.advanceFixed(step*.25,{input:command});assert.equal(third.advanced,0);
 const changed={...command,turn:-.3,held:5};
 caller.advanceFixed(step*.25,{input:changed});command.turn=.7;
 const fourth=caller.advanceFixed(step*1.5,{input:changed});
 compare(fourth,[{...command,turn:1},{...changed}]);assert.equal(fourth.pending,0);
 const provider=Object.create(collision),trace=[];
 provider.beginStep=x=>{assert.equal(x,f);trace.push('begin');return collision.beginStep(x);};
 provider.resolve=(x,dt)=>{assert.equal(x,f);trace.push('resolve');return collision.resolve(x,dt);};
 provider.protectObject=(group,x)=>{assert.equal(group,d.group);assert.equal(x,f);trace.push('protect');return collision.protectObject(group,x);};
 f.collision=provider;const accepted=caller.advanceFixed(step,{input:changed});compare(accepted,[changed]);
 assert.deepEqual(trace,['begin','resolve','protect']);
 f.collision=collision;const six=caller.advanceFixed(.05,{input:changed});
 compare(six,Array(6).fill(changed));assert.equal(six.pending,0);
 assert.throws(()=>makeCaller(1).advanceFixed(step,{input:changed}),/count: 0/);
 for(const dt of [-1,Infinity,.051])assert.throws(()=>caller.advanceFixed(dt,{input:changed}),/Elapsed/);
 assert.throws(()=>caller.advanceFixed(step),/Explicit current/);
 // Real initial embedded contact is committed once, not silently queued/retried.
 const b=makeCaller(0,position.clone()),bf=b.instance.flight;
 bf.speed=34;bf.manualBlend=1;bf.input.manual=true;bf.input.turn=1;bf.turnRate=.26;bf.flapBurst();
 b.update(0);
 collision.beginStep(bf);collision.protectObject(b.group,bf);
 collision.beginStep(bf);b.update(step);bf.arrive(bf.position.clone(),bf.heading);bf.perch();
 for(let i=0;i<6;i++){collision.beginStep(bf);b.update(step);}
 bf.takeOff();bf.arrive(bf.position.clone(),bf.heading);
 const donor=embedded();
 bf.arrive(donor.flight.position.clone(),donor.flight.heading);b.update(0);
 const before=vertexContainment(b.instance);assert(before>0,'Actual rendered-solid penetration fixture');
 b.advanceFixed(step*.4,{input:original});
 const stop=b.advanceFixed(step*5.6,{input:changed});
 assert.equal(stop.stopped,true);assert.equal(stop.endpoints.length,1);assert.equal(stop.pending,0);
 assert(Math.abs(stop.unadvanced-step*5)<1e-14);assert.equal(stop.endpoints[0].response.recovering,true);
 assert.equal(vertexContainment(b.instance),0);assert.equal(bf,b.instance.flight);
 const time=bf.t;b.advanceFixed(0,{input:changed});assert.equal(bf.t,time,'Stopped time was returned, not queued');
 const report={status:'FIXED_CALLER_PASS',rows,trace,stop:{before,advanced:stop.advanced,unadvanced:stop.unadvanced,
  response:stable(stop.endpoints[0].response)},continuousCertified:false,CPUstrict:'FAILED',fullrig:'OPEN',nativeGPU:'unknown',CGaccepted:false};
 writeFileSync(out+'fixed-caller.json',JSON.stringify(report,null,2));console.log('FIXED_CALLER_PASS');
`;
registerHooks({load(url,context,next){
 const result=next(url,context);let s=String(result.source);
 if(url.endsWith('/tools/world-passage-regression.mjs'))
  return {...result,source:s.replace('export {Dragon}', 'export {Dragon,createDragon}')};
 if(!url.endsWith('/tools/consecutive-collision-recovery.mjs'))return result;
 const a=s.indexOf(' const reduced='),b=s.indexOf('\n}`;',a);
 if(a<0||b<0)throw Error('Original consecutive fixture block changed');
 s=s.slice(0,a)+body+s.slice(b);
 // The nested subprocess bootstrap needs the same export, not this process's hook.
 s=s.replace("source:String(result.source).split(", "source:String(result.source).replace('export {Dragon}', 'export {Dragon,createDragon}').split(");
 return {...result,source:s};
}});
await import('./consecutive-collision-recovery.mjs');
