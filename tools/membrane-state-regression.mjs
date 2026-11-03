// CPU-only: node tools/membrane-state-regression.mjs OUTPUT_DIR ORIGINAL_MEMBRANE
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

 const original=JSON.parse(readFileSync(process.argv[3]+'/original-membrane-history.json','utf8'));
 const fields=['_prev','_cur','_lagOrigin','_lagNormal','_lagAxis','_lagTangent','_hingeReady','_palette','_lagShape'];
 const sheets=actor=>actor.wings.flatMap(w=>[w.mem,w.memArm]);
 const restore=(actor,pre)=>{const f=actor.flight;Object.assign(f,pre.scalars);
  f.position.fromArray(pre.position);f.quaternion.fromArray(pre.quaternion);f.circleCenter.fromArray(pre.circleCenter);
  f.controls={...pre.controls};f._target={...pre.target};f.input={...pre.input};
  if(pre.state)f.state={...pre.state,position:f.position,quaternion:f.quaternion};};
 const equal=(a,b,message)=>assert.equal(Buffer.compare(bytes(a),b),0,message);
 const checkState=(sheet,saved)=>{
  for(const key of fields){
   const value=sheet[key],expected=saved.fields[key];
   if(ArrayBuffer.isView(value))equal(value,readFileSync(process.argv[3]+'/'+expected.file),'Owned pretransition array '+sheet.name+'/'+key);
   else assert.deepEqual(encode(value),expected,'Owned pretransition frame/palette '+sheet.name+'/'+key);
  }
  for(const [key,a]of [...Object.entries(sheet.geometry.attributes),['index',sheet.geometry.index]])
   equal(a.array,readFileSync(process.argv[3]+'/'+saved.attributes[key].file),'Owned pretransition geometry '+sheet.name+'/'+key);
 };
 const mutate=sheet=>{
  sheet._prev?.fill(17);sheet._cur.fill(19);sheet._lagShape.fill(.9);
  for(const key of ['_lagOrigin','_lagNormal','_lagAxis','_lagTangent'])sheet[key].set(7,8,9);
  sheet._palette.forEach(c=>c.setRGB(0,0,0));sheet._hingeReady=false;
  sheet.geometry.attributes.position.array.fill(23);sheet.geometry.attributes.color.array.fill(.1);
  sheet.geometry.index.setX(0,3);
 };
 const Membrane=d.wings[0].mem.constructor,update=Membrane.prototype.update;
 let checking=false,endpointChecks=0;
 Membrane.prototype.update=function(...args){
  if(checking)return update.apply(this,args);
  const evaluation=this.captureEvaluation(...args),result=update.apply(this,args);
  checking=true;let geometry;
  try{
   geometry=evaluation();
   for(const [key,a]of [...Object.entries(this.geometry.attributes),['index',this.geometry.index]])
    equal(a.array,bytes((key==='index'?geometry.index:geometry.attributes[key]).array),'Existing captureEvaluation compatibility '+this.name+'/'+key);
   endpointChecks++;
  }finally{checking=false;geometry?.dispose();}
  return result;
 };
 const receipts={};let attributeCount=0;
 try{
  for(const [name,item]of Object.entries(original.cases)){
   const actor=fresh();restore(actor,item.pre);
   equal(actorTriangles(actor.group),readFileSync(process.argv[3]+'/'+name+'-before.f64'),'Original full pretransition actor '+name);
   const sources=sheets(actor),factories=sources.map(sheet=>sheet.captureState()),ownedFlight=actor.flight.captureAirborneEvaluation();
   for(let i=0;i<4;i++){
    const copy=factories[i]();checkState(copy,item.history[sources[i].name]);mutate(copy);copy.geometry.dispose();
    const again=factories[i]();checkState(again,item.history[sources[i].name]);again.geometry.dispose();
   }
   actor.repose(0);
   for(const source of sources)mutate(source);
   for(let i=0;i<4;i++){
    const sheet=factories[i]();checkState(sheet,item.history[sources[i].name]);
    const mesh=actor.group.getObjectByName(sheet.name);assert(mesh);
    mesh.geometry=sheet.geometry;actor.wings[Math.floor(i/2)][i%2?'memArm':'mem']=sheet;
   }
   actor.flight=ownedFlight.evaluate(item.dt,environmentFor([]));actor.repose(item.dt);
   const world=actorTriangles(actor.group);
   equal(world,readFileSync(process.argv[3]+'/'+name+'-after.f64'),'Owned membrane history repairs complete actual next producer buffer '+name);
   actor.group.traverse(node=>{if(!node.isMesh)return;
    for(const [key,a]of [...Object.entries(node.geometry.attributes),['index',node.geometry.index]]){
     const saved=item.attributes[node.name][key];equal(a.array,readFileSync(process.argv[3]+'/'+saved.file),'Original full actor local array '+name+'/'+node.name+'/'+key);attributeCount++;
    }
   });
   writeFileSync(out+'membrane-owned-'+name+'.f64',bytes(world));
   receipts[name]={worldResidual:0,originalResetResidual:item.resetResidual,worldSha256:hash(world),dt:item.dt};
  }
 }finally{Membrane.prototype.update=update;}
 const report={status:'OWNED_MEMBRANE_PRETRANSITION_STATE_PASS',cases:receipts,attributeCount,endpointChecks,
  membraneHistory:true,oralHistory:false,collisionHistory:false,landingSupport:false,
  scope:'Fresh owned four-sheet producers reused by actual Dragon.repose; owned airborne flight, explicit environment; other actor/oral history still supplied',
  CPUstrict:'FAILED',strictoutside:'OPEN',fullrig:'OPEN',nativeGPU:'unknown',continuousFullactor:false,acceptance:false};
 writeFileSync(out+'membrane-state.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}`;
registerHooks({load(url,context,next){
 const result=next(url,context);if(url!==target)return result;
 return {...result,source:String(result.source)+'\n'+appended};
}});
await import(target);
