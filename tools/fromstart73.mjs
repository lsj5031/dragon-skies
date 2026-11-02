import {build} from 'esbuild';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {actorTriangles,verifyRetreatSweep} from './contactretreat76-sweep.mjs';
import {installPlatform} from './fromstart73-platform.mjs';
import {writeBoundary} from './fromstart73-boundary.mjs';
import {routeProfiler} from './routeowner74-profile.mjs';
const out=resolve(process.argv[2]),root=new URL('../',import.meta.url).pathname;
mkdirSync(out,{recursive:true});
const receipt={status:'booting',originalGate:'FAIL_NOT_VERIFIED',checkpointComplete:false,
 counts:{},unsupportedPresentation:{},sourceHashes:{},unsupportedOwners:[
 'THREE.WebGLRenderer.compile/render and render-time onBeforeRender/PMREM environment',
 'Canvas2D rasterization in dragon iris, HUD and rock PBR image-derived materials',
 'ImageBitmap pixel decoding (local asset bytes and GLTF geometry are real)',
 'Trusted browser input and WebAudio device unlock',
 'Restart: collision history.meshes and its per-mesh saved WeakMaps; supportPrisms; module terrain/topology/solid/bucketBounds WeakMaps',
 'Restart: createInput.down, stancefeedback nominalRoot/sole/revision, exact-support wanted/stop and other executable closure environments',
 'Restart: Promise continuations and DOM listener closure environments'
 ]};
const save=()=>writeFileSync(resolve(out,'adapter.json'),JSON.stringify(receipt,null,2));
save();globalThis.__adapterCounts=receipt.counts;
const platform=installPlatform(root,receipt),route=process.argv.includes('--route');
const contactLimit=Number(process.env.CONTACT76_STEPS??0);
const diagnostic=process.argv.includes('--profile')?routeProfiler(out):null;
const driver=readFileSync(resolve(root,'tools/covertraversal68-game.mjs'),'utf8');
receipt.driverSha256=createHash('sha256').update(driver).digest('hex');
const between=(a,b)=>{const i=driver.indexOf(a);if(i<0)throw Error(a);const j=driver.indexOf(b,i+a.length);if(j<0)throw Error(b);return driver.slice(i+a.length,j);};
const routeCallbacks={
 setup:between('report.setup=await page.evaluate(', ',translated);\n save();'),
 register:between('report.registration=await page.evaluate(', ',{translated,candidate,sequence,floorEdge});'),
 capture:between('const state=await page.evaluate(', ');\n  writeFileSync(resolve(out,name+')
};
for(const k of Object.keys(routeCallbacks))routeCallbacks[k]=routeCallbacks[k].replace(
 /import\('\/(src|tools)\/([^']+)'\)/g,(all,dir,file)=>`import(${JSON.stringify(resolve(root,dir,file))})`);
const count=(name,signature,source)=>{
 if(!source.includes(signature))throw Error('Missing production owner '+name);
 return source.replace(signature,signature+`globalThis.__adapterCounts[${JSON.stringify(name)}]=(globalThis.__adapterCounts[${JSON.stringify(name)}]??0)+1;`);
};
try{
 const bundled=await build({entryPoints:[resolve(root,'src/main.js')],bundle:true,format:'esm',
  platform:'node',packages:'external',write:false,logLevel:'silent',sourcemap:diagnostic?'inline':false,
  define:{'import.meta.env.DEV':'true','import.meta.hot':'undefined'},
  plugins:[{name:'cpu-presentation-and-owner-receipts',setup(b){
   b.onLoad({filter:/\/src\/.*\.js$/},args=>{
    let source=readFileSync(args.path,'utf8');
    if(args.path.endsWith('/world/collision.js')&&process.env.CONTACT76_BASE)
     source=execFileSync('git',['-C',root,'show',process.env.CONTACT76_BASE+':src/world/collision.js'],{encoding:'utf8'});
    receipt.sourceHashes[args.path.slice(root.length)]=createHash('sha256').update(source).digest('hex');
    source=source.replace(/new URL\((['"])(\.[^'"]+)\1,\s*import\.meta\.url\)/g,
     (all,q,p)=>`new URL(${JSON.stringify(pathToFileURL(resolve(dirname(args.path),p)).href)})`);
    if(args.path.endsWith('/src/main.js')){
     source=source.replace('new THREE.WebGLRenderer(', 'new globalThis.__cpuRenderer(');
     source=count('main.step','function step(dt) {',source);
     if(process.env.FROMSTART73_MUTANT==='zero-step')source=source.replace('function step(dt) {','function step(dt) {dt=0;');
     for(const call of ['input?.update(dt);','tour?.update(dt);','ocean.update(dt, camera);',
      'clouds.update(dt);','surf.update(dt);','map.update(dt);','marks.update(dt);',
      'actions?.update(dt, simTime);','eggs?.update(dt);']){
      const owner=call.split(/[.?]/)[0]+'.update',signature=call;
      source=source.replace(signature,`globalThis.__adapterCounts[${JSON.stringify(owner)}]=(globalThis.__adapterCounts[${JSON.stringify(owner)}]??0)+1;${call}`);
     }
     source+='\nglobalThis.__production73={step,dragon,map,marks,rocks,collision,input,tour,actions,hud,eggs,ocean,clouds,surf,camera,scene,getTime:()=>simTime,clocks:()=>({simTime,acc,FIXED,paused,last,fpsT,fpsN,camRig})};\n';
     source+=`\nglobalThis.__route73={${Object.entries(routeCallbacks).map(([k,v])=>k+':'+v).join(',')}};\n`;
    }
    if(args.path.endsWith('/world/collision.js')){
     if(diagnostic)source=diagnostic.instrument(source);
     source=source.replace('  return {\n    // Derive the plane',`  return {
    __boundary73: (f,group) => {
      const meshes=[];group.traverse(o=>{
        if(o.isMesh)meshes.push({object:o,geometry:o.geometry,cover:coverCache.get(o.geometry),
          posed:posedCoverCache.get(o.geometry),tight:tightContactCache.get(o.geometry)});
      });
      return {query,previous:previous.get(f),history:histories.get(f),
        posedBody:posedBodies.has(f),posedPosition:posedPositions.get(f.position),
        poseTransaction:poseTransactions.has(f),pendingPose:pendingPoses.get(f),
        contactAdvancement:contactAdvancement.has(f),exactSupport:exactSupports.get(f),
        meshes,worldCover,cells,fineCells,scanCells,triCount,componentCount};
    },
    // Derive the plane`);
     for(const [name,signature]of [
      ['collision.beginStep','    beginStep: f => {'],
      ['collision.protectObject','  const protectObject = (group, f, restored = false) => {'],
      ['collision.resolve','  const resolve = (f, dt) => {']])source=count(name,signature,source);
    }
    if(args.path.endsWith('/dragon/flight.js'))source=count('flight.update','  update(dt) {',source);
    if(args.path.endsWith('/dragon/dragon.js'))source=count('rig.applyPose','  _applyPose(dt) {',source);
    return {contents:source,loader:'js'};
   });
  }}]});
 const bundle=resolve(out,'production-graph.mjs');
 save();
 // Bundle lives in evidence; external dependencies resolve via assigned worktree.
 const text=bundled.outputFiles[0].text.replace(/from "(three[^"]*)"/g,
  (all,name)=>`from ${JSON.stringify(import.meta.resolve(name))}`);
 writeFileSync(bundle,text);
 diagnostic?.setBundle(text);
 await import(pathToFileURL(bundle).href);
 const p=globalThis.__production73;receipt.status='production-step-running';save();
 if(!route)for(let i=0;i<12;i++)p.step(1/120);
 await p.map.coast.ready;await p.collision.assetsReady;
 const d=p.dragon.instance,f=d.flight;
 receipt.boundary={simTime:p.getTime(),root:f.position.toArray(),coast:p.map.coast.state,
  worldTriangles:p.collision.triCount,actorMeshes:0,actorTriangles:0,
  randomState:'seed73 deterministic Math.random, no wall-clock stepping'};
 d.group.traverseVisible(o=>{if(o.isMesh){receipt.boundary.actorMeshes++;
  receipt.boundary.actorTriangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});
 receipt.status='PARTIAL_ADAPTER_NO_RENDERING_EQUIVALENCE';save();
 const boundary=name=>{
  if(diagnostic||contactLimit)return; // Diagnostics replay from boot, not checkpoints.
  receipt.checkpoints??=[];
  const state={clocks:p.clocks(),randomState:platform.randomState(),dragon:p.dragon,
   collision:p.collision.__boundary73(f,d.group),input:p.input.state,
   actions:p.actions.state,eggs:p.eggs,world:{map:p.map,marks:p.marks,rocks:p.rocks},
   exact:window.__s52?.exact?.state,fold:window.__s52?.fold?.state,
   counts:{...receipt.counts},history:receipt.segments};
  const info=writeBoundary(resolve(out,name+'-boundary.bin'),state);
  receipt.checkpoints.push({name,simTime:p.getTime(),...info});save();
  receipt.physicsDigest=createHash('sha256').update(serializePhysics(d)).digest('hex');save();
 };
 if(route){
  // Reuse the original fixture, registration and complete-triangle observation
  // callbacks, not a newly invented sparse pose replay.
  for(const [k,v]of Object.entries(window))if(k.startsWith('__'))globalThis[k]=v;
  for(const k of ['__s52','__s52trusted'])Object.defineProperty(globalThis,k,{get:()=>window[k],configurable:true});
  receipt.setup=await __route73.setup(true);save();
  receipt.registration=await __route73.register({translated:true,candidate:true,sequence:true,floorEdge:true});save();
  receipt.segments=[];receipt.observations=[];
  const capture=name=>{
   const state=__route73.capture();
   writeFileSync(resolve(out,name+'-pose.json'),JSON.stringify(state));
   const {meshes,objects,...brief}=state;receipt.observations.push({name,...brief});save();
  };
  const press=k=>{platform.key(k);platform.key(k,false);};
  const step=async(n,phase)=>{
   __s52.phase=phase;
   await diagnostic?.begin(phase);
   const started=performance.now(),before={...receipt.counts};
   const row={phase,requestedSteps:n,completedSteps:0,boundMs:180000,status:'running',
    rejected:0,rejectionReasons:{},rejectionExamples:[],contourRetreats:0,retreatProofs:[]};
   receipt.segments.push(row);save();
   try{for(let i=0;i<n;i++){
    const profiling=diagnostic?.beforeStep(phase,i);
    if(profiling)await profiling;
    const beforeGeometry=contactLimit&&(d.flight.perched||phase==='second-approach'||phase==='second-settle')?actorTriangles(d.group):null;
    p.step(1/120);row.completedSteps++;
    const envelope=p.collision.lastEnvelope;
    if(envelope?.contourRetreat){
     row.contourRetreats++;
     if(beforeGeometry)row.retreatProofs.push(verifyRetreatSweep(beforeGeometry,actorTriangles(d.group),
      envelope.contourRetreat,__s52.surfaces));
    }
    if(envelope?.poseRejected){
     row.rejected++;
     const candidate=envelope.candidate??{};
     for(const k of ['solidSweepBlocked','newCoverHistory','solidResidual','terrainLift'])
      if(candidate[k])row.rejectionReasons[k]=(row.rejectionReasons[k]??0)+1;
     if(row.rejectionExamples.length<4)row.rejectionExamples.push({
      step:row.completedSteps,root:d.flight.position.toArray(),candidate,
      controls:{...d.flight.controls},accepted:envelope.accepted,recovering:envelope.recovering});
    }
    row.elapsedMs=performance.now()-started;
    if(row.elapsedMs>180000){
     row.status='TIMEOUT_180000MS';save();throw Error(phase+' exceeded original 180000ms bound');
    }
    if((i+1)%10===0)save();
    if(contactLimit&&phase==='second-settle'&&row.completedSteps>=contactLimit){
     row.status='BOUNDED_CONTACT_REPRO';capture('contact76-stop');save();
     throw Error('BOUNDED_CONTACT_REPRO');
    }
    if(diagnostic?.stopAfter(phase,row.completedSteps)){
     row.status='BOUNDED_DIAGNOSTIC_STOP';save();throw Error('BOUNDED_DIAGNOSTIC_STOP');
    }
   }
   row.status='completed';row.counts=Object.fromEntries(Object.entries(receipt.counts).map(([k,v])=>[k,v-(before[k]??0)]));save();
   console.log({phase,steps:row.completedSteps,elapsedMs:row.elapsedMs,counts:row.counts});
   }finally{await diagnostic?.end(row);}
  };
  capture('00-entry');press('e');
  await step(12,'first-approach');capture('00a-approach');
  await step(480,'first-contact-descent');capture('01-natural-red');
  await step(120,'first-settle');capture('02-sustained');
  press('e');await step(6,'first-departure');capture('03-departure');
  platform.key('a');await step(72,'turn');platform.key('a',false);capture('04-turn');
  press('e');await step(30,'second-approach');capture('05-second-approach');boundary('05-second-approach');
  await step(480,'second-settle');capture('06-second-settle');boundary('06-second-settle');
  await step(120,'second-sustained');capture('07-second-sustained');
  press('e');await step(24,'edge-departure');capture('08-edge-transition');
  platform.key('w');await step(180,'outside');platform.key('w',false);capture('09-outside');
  receipt.status='PARTIAL_CPU_ROUTE_COMPLETED_NOT_ORIGINAL_GATE';
 }else boundary('startup');
 save();
 console.log({status:receipt.status,counts:receipt.counts,boundary:receipt.boundary});
}catch(error){
 receipt.status=String(error).includes('BOUNDED_CONTACT_REPRO')?'BOUNDED_CONTACT_REPRO':
  String(error).includes('BOUNDED_DIAGNOSTIC_STOP')?'BOUNDED_DIAGNOSTIC_STOP':
  String(error).includes('exceeded original 180000ms bound')?'CPU_ROUTE_TIMEOUT':'UNSUPPORTED_OWNER';
 receipt.error=String(error);save();console.error(error.stack);process.exitCode=2;
}finally{diagnostic?.close();}
function serializePhysics(d){
 const meshes=[];d.group.updateMatrixWorld(true);d.group.traverseVisible(o=>{
  if(o.isMesh)meshes.push({name:o.name,matrix:o.matrixWorld.toArray(),
   position:Buffer.from(o.geometry.attributes.position.array.buffer,
    o.geometry.attributes.position.array.byteOffset,o.geometry.attributes.position.array.byteLength).toString('base64')});
 });
 return JSON.stringify({position:d.flight.position.toArray(),heading:d.flight.heading,
  pitch:d.flight.pitch,roll:d.flight.roll,speed:d.flight.speed,controls:d.controls,meshes});
}
