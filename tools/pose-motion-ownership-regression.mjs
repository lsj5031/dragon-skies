import {registerHooks} from 'node:module';
// Run the existing real-world counterexample unchanged, then observe its exact
// accepted rig. This loader changes test instrumentation only, never production.
const target=new URL('./nonlinear-intratick-regression.mjs',import.meta.url).href;
const appended=String.raw`
{
 const original=actorTriangles(d.group);
 assert.deepEqual(original,after);
 const channels=JSON.stringify(d.flight.controls),clock=d.flight.t,rootPosition=d.flight.position.toArray(),quaternion=d.flight.quaternion.toArray();
 d.repose(0);
 const zeroReplay=actorTriangles(d.group);
 for(const sheet of d.wings.flatMap(w=>[w.mem,w.memArm]))assert.deepEqual(sheet._prev,sheet._cur);
 assert.equal(d.flight.t,clock);assert.equal(JSON.stringify(d.flight.controls),channels);
 assert.deepEqual(d.flight.position.toArray(),rootPosition);assert.deepEqual(d.flight.quaternion.toArray(),quaternion);
 const changedMeshes=[];let offset=0,zeroMax=0,zeroChanged=0;
 d.group.traverseVisible(o=>{if(!o.isMesh)return;
  const n=(o.geometry.index?.count??o.geometry.attributes.position.count)*3;
  let changed=0,maxError=0;
  for(let i=offset;i<offset+n;i++){
   const error=Math.abs(original[i]-zeroReplay[i]);
   if(error){changed++;zeroChanged++;}maxError=Math.max(maxError,error);zeroMax=Math.max(zeroMax,error);
  }
  if(changed)changedMeshes.push({name:o.name,changed,maxError});
  offset+=n;
 });
 assert.equal(offset,original.length);
 assert.deepEqual(changedMeshes.map(m=>m.name).sort(),['membrane0','membrane1','membraneArm0','membraneArm1'].sort());
 assert(zeroMax>1e-6,'Endpoint reconstruction must expose the actual stateful pose blocker');
 const again=make(position);collision.beginStep(again.flight);collision.protectObject(again.group,again.flight);
 collision.beginStep(again.flight);again.update(h);collision.protectObject(again.group,again.flight);
 assert.deepEqual(actorTriangles(again.group),after,'Positive-dt probe must start from the exact same accepted tick');
 const againChannels=JSON.stringify(again.flight.controls),againClock=again.flight.t;
 const againRoot=again.flight.position.toArray(),againQuaternion=again.flight.quaternion.toArray();
 const membranes=again.wings.flatMap(w=>[w.mem,w.memArm]);
 const lagBefore=membranes.map(m=>m._prev.slice());
 again.repose(h);const positiveReplay=actorTriangles(again.group);
 assert.equal(again.flight.t,againClock);assert.equal(JSON.stringify(again.flight.controls),againChannels);
 assert.deepEqual(again.flight.position.toArray(),againRoot);assert.deepEqual(again.flight.quaternion.toArray(),againQuaternion);
 let positiveMax=0,lagChanged=0;
 for(let i=0;i<after.length;i++)positiveMax=Math.max(positiveMax,Math.abs(after[i]-positiveReplay[i]));
 membranes.forEach((m,j)=>m._prev.forEach((v,i)=>{if(v!==lagBefore[j][i])lagChanged++;}));
 assert(positiveMax>1e-6);assert(lagChanged>0);
 const paths=['src/main.js','src/dragon/flight.js','src/dragon/dragon.js','src/dragon/anatomy.js','src/dragon/parts.js','src/world/collision.js'];
 const sourceSha256=Object.fromEntries(paths.map(p=>[p,createHash('sha256').update(readFileSync(root+'/'+p)).digest('hex')]));
 const buffers={};
 for(const [name,values] of [['accepted',original],['repose-zero',zeroReplay],['repose-positive',positiveReplay]]){
  const bytes=Buffer.from(values.buffer,values.byteOffset,values.byteLength);
  writeFileSync(out+name+'.f64',bytes);buffers[name]=createHash('sha256').update(bytes).digest('hex');
 }
 const receipt={status:'AUTHORITATIVE_ALL_CONTROLS_PATH_NOT_ESTABLISHED_STATEFUL_POSE_BLOCKER',
  sourceSha256,h,actorTriangles:79088,zeroReplay:{zeroMax,zeroChanged,changedMeshes,lagResetEqualsTarget:true,clockUnchanged:true,controlsUnchanged:true,rootUnchanged:true,quaternionUnchanged:true},
  positiveReplay:{positiveMax,lagChanged,clockUnchanged:true,controlsUnchanged:true},buffers,
  existingOwnership:['main.step: one beginStep/Dragon.update/protectObject per fixed tick',
   'Dragon.update: FlightController.update(dt) then _applyPose(dt)',
   '_applyPose: rig.pose plus stateful support/wing membrane integration',
   'Membrane.update: dt<=0 resets lag; dt>0 transports and advances _prev in hinge frame',
   'collision.beginPose: presentation rollback, explicitly not intent/clock replay'],
  blocker:'No existing observationally pure evaluator captures flight, support blend, membrane lag/hinge state and endpoint-exact dense output. Endpoint controls/root/time alone fail even on the airborne fixture.',
  proposedInterpolationStatus:'NOT_INSTALLED_NOT_AUTHORITATIVE',
  productionChanged:false,acceptance:false,CPUstrict:'FAILED',strictoutside:'OPEN'};
 writeFileSync(out+'ownership-blocker.json',JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt,null,2));
}`;
registerHooks({load(url,context,next){
 const result=next(url,context);
 return url===target?{...result,source:String(result.source)+'\n'+appended}:result;
}});
await import(target);
