// CPU-only: node tools/fixed-caller-reentry-regression.mjs OUTPUT_DIR
// Reuse the real world bootstrap, without running the old caller assertions.
import {registerHooks} from 'node:module';
const body=String.raw`
 const {createDragon}=await import(out+'world/world-graph.mjs'),step=1/120;
 const input={turn:1,pitch:-.3,sprint:true,manual:true,held:4};
 const makeCaller=()=>createDragon({scene:new T.Scene(),sunDir:new T.Vector3(0,1,0),
  count:0,heading:0,ground:map.heightAt,collision,start:position.clone().add(new T.Vector3(0,100,0))});
 const cases=[];
 for(const boundary of ['input','options'])for(const operation of ['ordinary','fixed']){
  const caller=makeCaller(),f=caller.instance.flight,before=f.t,trace=[];
  const provider=Object.create(collision);
  provider.beginStep=x=>{assert.equal(x,f);
   assert.throws(()=>caller.advanceFixed(0,{input}),/Finish isolated|idle airborne/);
   trace.push('begin');return collision.beginStep(x);};
  provider.resolve=(x,dt)=>{assert.equal(x,f);trace.push('resolve');return collision.resolve(x,dt);};
  provider.protectObject=(g,x)=>{assert.equal(g,caller.group);assert.equal(x,f);
   assert.throws(()=>caller.update(step),/Finish isolated/);
   trace.push('protect');return collision.protectObject(g,x);};
  f.collision=provider;
  let reads=0,rejected=false;
  const reenter=()=>{reads++;try{
   if(operation==='ordinary')caller.update(step);else caller.advanceFixed(step,{input});
  }catch(error){assert.match(error.message,/Finish isolated|idle airborne/);rejected=true;}};
  const command=boundary==='input'?{...input,get turn(){reenter();return input.turn;}}:input;
  const options=boundary==='options'?{get input(){reenter();return command;}}:{input:command};
  const result=caller.advanceFixed(step,options);
  cases.push({boundary,operation,reads,rejected,actualAdvanced:f.t-before,reportedAdvanced:result.advanced,trace});
 }
 // Save the actual observable failure before asserting the repaired contract.
 writeFileSync(out+'caller-reentry.json',JSON.stringify({cases,continuousCertified:false},null,2));
 for(const row of cases){
  assert.equal(row.reads,1);
  assert.equal(row.rejected,true,'A public elapsed call must own its input-read boundary');
  assert(Math.abs(row.actualAdvanced-step)<1e-14,'No unreported controller advancement');
  assert.deepEqual(row.trace,['begin','resolve','protect']);
 }
 // Boundary exceptions must release ownership without altering a retained command.
 const caller=makeCaller(),f=caller.instance.flight,sentinel=new Error('input read failed');
 const original={...input,turn:-1,held:2},next={...input};
 caller.advanceFixed(step*.4,{input:original});
 const before=f.t;
 assert.throws(()=>caller.advanceFixed(step*.6,{get input(){throw sentinel;}}),e=>e===sentinel);
 assert.equal(f.t,before);original.turn=.2;
 const result=caller.advanceFixed(step*.6,{input:next});
 assert.equal(result.endpoints[0].input.turn,-1);assert.equal(result.pending,0);
 assert.throws(()=>caller.advanceFixed(step,{input:{...input,pitch:2}}),/Invalid fixed/);
 const provider=Object.create(collision),failure=new Error('provider failed after acceptance');
 provider.protectObject=(g,x)=>{collision.protectObject(g,x);throw failure;};
 f.collision=provider;const time=f.t;
 assert.throws(()=>caller.advanceFixed(step,{input}),e=>e===failure);
 assert(Math.abs(f.t-time-step)<1e-14,'Provider exceptions do not roll back');
 f.collision=collision;caller.advanceFixed(0,{input});assert(Math.abs(f.t-time-step)<1e-14,'No queued replay');
 const resumed=caller.advanceFixed(step,{input});assert.equal(resumed.endpoints.length,1);
 const report={status:'FIXED_CALLER_REENTRY_PASS',cases,boundaryExceptionRetainsCommand:true,
  providerExceptionRollsBack:false,automaticReplay:false,continuousCertified:false};
 writeFileSync(out+'caller-reentry.json',JSON.stringify(report,null,2));console.log('FIXED_CALLER_REENTRY_PASS');
`;
registerHooks({load(url,context,next){
 const result=next(url,context);
 if(!url.endsWith('/tools/fixed-caller-regression.mjs'))return result;
 const source=String(result.source),a=source.indexOf('const body=String.raw`'),b=source.indexOf('\nregisterHooks(',a);
 if(a<0||b<0)throw Error('Caller bootstrap marker changed');
 return {...result,source:source.slice(0,a)+'const body=String.raw'+String.fromCharCode(96)+body+String.fromCharCode(96)+';\n'+source.slice(b)};
}});
await import('./fixed-caller-regression.mjs');
