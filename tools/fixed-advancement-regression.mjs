// CPU-only: node tools/fixed-advancement-regression.mjs OUTPUT_DIR ORIGINAL_CONSECUTIVE_DIR
import {registerHooks} from 'node:module';
const body=String.raw` const step=1/120,dt=1/20,baseline=JSON.parse(readFileSync(process.argv[3]+'/consecutive-recovery.json','utf8')).cases.lowfps;
 const stable=r=>Object.fromEntries(Object.entries(r).filter(([k])=>!['ms','buildMs','solveMs'].includes(k)));
 const ready=()=>{const a=embedded(),f=a.flight;f.input.manual=true;f.input.turn=1;f.turnRate=.6;f.speed=60;
  collision.beginStep(f);a.update(dt,{captureEvaluation:true});collision.protectObject(a.group,f);
  assert.equal(hash(actorTriangles(a.group)),baseline.ticks[0].worldSha256,'Immutable original ready actor');return a;};
 const encode=v=>ArrayBuffer.isView(v)?Array.from(v):v?.toArray?v.toArray():Array.isArray(v)?v.map(encode):
  v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,encode(x)])):v;
 const history=a=>({flight:Object.fromEntries(Object.entries(a.flight).filter(([k,v])=>!['collision','ground'].includes(k)).map(([k,v])=>[k,encode(v)])),
  support:[a._supportBlend,a._supportArrivalRevision],sheets:a.wings.flatMap(w=>[w.mem,w.memArm]).map(m=>
   Object.fromEntries(['_prev','_cur','_lagOrigin','_lagNormal','_lagAxis','_lagTangent','_hingeReady','_lagShape'].map(k=>[k,encode(m[k])])))});
 const manual=(a,input,n)=>{const rows=[];a.flight.input=Object.freeze({...input});for(let i=0;i<n;i++){
  collision.beginStep(a.flight);a.update(step,{captureEvaluation:true});const response=collision.protectObject(a.group,a.flight);
  rows.push({hash:hash(actorTriangles(a.group)),response:stable(response)});
 }return rows;};
 const one=ready(),partition=ready(),reference=ready(),original=ready(),command={...one.flight.input};
 collision.beginStep(original.flight);original.update(dt,{captureEvaluation:true});const originalResponse=collision.protectObject(original.group,original.flight);
 assert.equal(hash(actorTriangles(original.group)),baseline.ticks[1].worldSha256,'Normal historical full step unchanged');
 assert.deepEqual(stable(originalResponse),baseline.ticks[1].response);
 const expected=manual(reference,command,6),flightIdentity=one.flight,groupIdentity=one.group,trace=[];
 const provider=Object.create(collision);
 provider.beginStep=f=>{assert.throws(()=>one.advanceFixed(step),/idle airborne/);trace.push('begin');return collision.beginStep(f);};
 provider.resolve=(...args)=>{trace.push('resolve');return collision.resolve(...args);};
 provider.protectObject=(...args)=>{trace.push('protect');return collision.protectObject(...args);};
 one.flight.collision=provider;
 const full=one.advanceFixed(dt,{input:command});
 assert.equal(full.endpoints.length,6,'1/20 must execute six canonical steps');assert.equal(full.stopped,false);assert.equal(full.remaining,0);
 assert.deepEqual(trace,Array.from({length:6},()=>['begin','resolve','protect']).flat(),'Each step uses actual collision lifecycle');
 for(let i=0;i<6;i++){
  const e=full.endpoints[i],buffer=e.pose.evaluate().worldTriangles;assert.equal(hash(buffer),expected[i].hash,'Canonical manual endpoint '+i);
  assert.deepEqual(stable(e.response),expected[i].response);assert.equal(intersections(buffer).hits,0);
  writeFileSync(out+'canonical-'+i+'.f64',bytes(buffer));
 }
 const first=partition.advanceFixed(dt/2,{input:command}),second=partition.advanceFixed(dt/2,{input:command});
 assert.equal(first.endpoints.length+second.endpoints.length,6);
 assert.equal(hash(actorTriangles(one.group)),hash(actorTriangles(partition.group)),'Caller partition preserves NEW canonical result');
 assert.deepEqual(history(one),history(partition));assert.deepEqual(history(one),history(reference));
 assert.equal(one.flight,flightIdentity);assert.equal(one.group,groupIdentity);
 assert.notEqual(hash(actorTriangles(one.group)),baseline.ticks[1].worldSha256,'NEW contract is not historical full-step trajectory');
 const saved=hash(full.endpoints[0].pose.evaluate().worldTriangles);command.turn=-1;
 full.endpoints[0].pose.evaluate().worldTriangles.fill(123);
 assert.equal(hash(full.endpoints[0].pose.evaluate().worldTriangles),saved,'Owned endpoint has no output alias');
 assert.equal(full.endpoints[0].input.turn,1);assert.equal(one.flight.input.turn,1,'Command snapshot has no caller alias');
 const changed=ready(),changedRef=ready(),left={...changed.flight.input},right={...left,turn:-1,pitch:-.6,sprint:true};
 changed.advanceFixed(dt/2,{input:left});const switched=changed.advanceFixed(dt/2,{input:right});
 manual(changedRef,left,3);manual(changedRef,right,3);
 assert.equal(hash(actorTriangles(changed.group)),hash(actorTriangles(changedRef.group)),'Boundary control switch equals canonical reference');
 assert.deepEqual(history(changed),history(changedRef));
 assert.notEqual(hash(actorTriangles(changed.group)),hash(actorTriangles(partition.group)),'Control change must affect actual meshes');
 const solid=embedded(),solidProvider=Object.create(collision);let solidBefore=0;
 solidProvider.protectObject=(...args)=>{solidBefore=Math.max(solidBefore,vertexContainment(solid));return collision.protectObject(...args);};
 solid.flight.collision=solidProvider;
 const solidResult=solid.advanceFixed(dt);assert(solidResult.endpoints[0].response.pushes>0,'Registered solid contact physically resolves');
 assert(solidBefore>0,'Actual proposed mesh has closed-solid containment before contact response');
 assert.equal(solidResult.stopped,true);assert.equal(solidResult.endpoints.length,1,'Unresolved committed prefix must not continue');
 assert.equal(solidResult.remaining,5*step);assert.equal(vertexContainment(solid),0);assert.equal(intersections(actorTriangles(solid.group)).hits,0);
 const {createTerrainEnvelope}=await import(root+'/src/world/collision.js'),terrainEnvelope=createTerrainEnvelope(map.terrain);
 const terrainPos=position.clone();terrainPos.z+=40;
 terrainPos.y=terrainEnvelope.floor(new T.Vector3(terrainPos.x,-Infinity,terrainPos.z),0)+100;
 assert(Number.isFinite(terrainPos.y),'Registered rendered terrain under fixture');
 const makeTerrain=p=>{const a=new Dragon({lod:'near',behaviour:'player',seed:2.1,start:p,ground:map.heightAt,collision});collision.beginStep(a.flight);a.update(0);return a;};
 const measuring=makeTerrain(terrainPos),v=new T.Vector3();let terrainGap=Infinity;
 measuring.group.updateMatrixWorld(true);measuring.group.traverse(n=>{if(!n.isMesh)return;const p=n.geometry.attributes.position;
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(n.matrixWorld);const height=terrainEnvelope.floor(new T.Vector3(v.x,-Infinity,v.z),0);if(Number.isFinite(height)&&Number.isFinite(v.y))terrainGap=Math.min(terrainGap,v.y-height);}});
 assert(Number.isFinite(terrainGap),'Finite rendered terrain gap');terrainPos.y-=terrainGap+.05;
 const terrainActor=makeTerrain(terrainPos),terrainResult=terrainActor.advanceFixed(dt);
 assert(terrainResult.endpoints.some(e=>e.response.terrainLift>0),'Actual registered terrain must lift full rig');
 assert.equal(vertexContainment(terrainActor),0);assert.equal(intersections(actorTriangles(terrainActor.group)).hits,0);
 for(const [name,a,result]of [['solid',solid,solidResult],['terrain',terrainActor,terrainResult]]){
  for(const e of result.endpoints)assert.equal(intersections(e.pose.evaluate().worldTriangles).hits,0,'Contact endpoint geometry '+name);
  assert.equal(hash(result.endpoints.at(-1).pose.evaluate().worldTriangles),hash(actorTriangles(a.group)),'Last committed endpoint '+name);
 }
 const invalid=ready(),before=hash(actorTriangles(invalid.group)),beforeHistory=history(invalid);
 for(const bad of [step/2,-1,Infinity,.1])assert.throws(()=>invalid.advanceFixed(bad),RangeError);
 assert.throws(()=>invalid.advanceFixed(step,{input:{turn:NaN,pitch:0,sprint:false,manual:true}}),TypeError);
 assert.equal(hash(actorTriangles(invalid.group)),before);assert.deepEqual(history(invalid),beforeHistory);
 assert.equal(invalid.advanceFixed(0).endpoints.length,0);assert.deepEqual(history(invalid),beforeHistory);
 const records=result=>({advanced:result.advanced,remaining:result.remaining,stopped:result.stopped,continuousCertified:result.continuousCertified,
  endpoints:result.endpoints.map(e=>({time:e.time,position:e.position,quaternion:e.quaternion,input:e.input,response:stable(e.response),hash:hash(e.pose.evaluate().worldTriangles)}))});
 const report={status:'OPT_IN_CANONICAL_FIXED_ADVANCEMENT_PASS',semantics:'live airborne actor; at most6 accepted1/120steps; stop on committed unresolved endpoint; no continuous bound',
  canonical:records(full),partition:[records(first),records(second)],changed:records(switched),solid:records(solidResult),terrain:records(terrainResult),
  solidProposalContained:solidBefore,terrainInitialPosition:terrainPos.toArray(),canonicalHash:hash(actorTriangles(one.group)),historicalHash:baseline.ticks[1].worldSha256,
  continuousFullrig:false,CPUstrict:'FAILED',fullrig:'OPEN',nativeGPU:'unknown',CGaccepted:false};
 writeFileSync(out+'fixed-advancement.json',JSON.stringify(report,null,2));console.log('FIXED_ADVANCEMENT_PASS actual canonical/partition/control/solid/terrain behavior');`;
registerHooks({load(url,context,next){
 const result=next(url,context);if(!url.endsWith('/tools/consecutive-collision-recovery.mjs'))return result;
 let s=String(result.source),a=s.indexOf(' const reduced='),b=s.indexOf('\n}`;',a);
 if(a<0||b<0)throw Error('Original consecutive fixture block changed');s=s.slice(0,a)+body+s.slice(b);
 s=s.replace('[marks.group,rocks.mesh,map.coast.group]','[marks.group,rocks.mesh,map.coast.group,map.terrain]');
 s=s.replace('new T.Vector3(540,-20,70)','new T.Vector3(540,-100,70)');
 s=s.replace("assert.equal(registered,collision.triCount,'All registered rendered solid triangles represented');",
  "assert.equal(registered,collision.triCount+map.terrain.geometry.index.count/3,'All registered solid and terrain triangles');");
 return {...result,source:s};
}});
await import('./consecutive-collision-recovery.mjs');
