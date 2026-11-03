import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {launch} from './woodlanddepth71-browser.mjs';

const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const altitude=process.argv.includes('--low-pass')?22:32;
const nativeOnly=process.argv.includes('--native-only');
const neighbourStand=process.argv.includes('--neighbour-stand');
const playableSegment=process.argv.includes('--playable-segment');
const attributeMarker=process.argv.includes('--attribute-marker'),blobNegative=process.argv.includes('--blob-negative');
const report={checks:[],frames:[],errors:[],consoleErrors:[],method:'Deterministic actual game fixed steps (1/60s requests,1/120s physics), real keyboard events and cinematic camera. Intermediate GPU draws suppressed; accepted poses render via __advanceFrame(0), the actual main render path. NOT foreground RAF elapsed flight or display FPS.',renderer:'Headless Chrome ANGLE SwiftShader'};
report.networkFailures=[];report.httpErrors=[];report.consoleLocations=[];
report.nativeOnly=nativeOnly;report.initialPlacement='Normal teleport is setup only, never flight evidence. Native-only saved approach follows30keyboard-driven steps; no teleports are permitted during its route.';
report.playableSegment=playableSegment;
const save=()=>writeFileSync(resolve(out,'checks.json'),JSON.stringify(report,null,2));
const check=(name,ok,data)=>{report.checks.push({name,passed:!!ok,data});save();assert(ok,name);};
const started=Date.now(),browser=await launch();
const deadlineMs=playableSegment?360000:239000;
const hard=setTimeout(()=>{report.pass=false;report.error=`Shadow flight${deadlineMs/1000}s browser deadline`;save();browser.process()?.kill('SIGTERM');},deadlineMs);
let page;
try{
 async function open(){
  const p=await browser.newPage();await p.setViewport({width:1600,height:900,deviceScaleFactor:1});await p.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
  p.on('pageerror',e=>report.errors.push(e.stack));p.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});
  p.on('console',m=>{if(m.type()==='error')report.consoleLocations.push({text:m.text(),location:m.location()});});
  p.on('requestfailed',r=>report.networkFailures.push({url:r.url(),error:r.failure()?.errorText,type:r.resourceType()}));
  p.on('response',r=>{if(r.status()>=400)report.httpErrors.push({url:r.url(),status:r.status()});});
  await p.goto('http://127.0.0.1:5351/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
  await p.waitForFunction('window.__canopy64',{polling:100,timeout:60000});return p;
 }
 async function prepare(){
  const frame=page.frames().find(f=>f!==page.mainFrame()&&f.url().includes('q=high'));await frame.click('canvas');
  await frame.evaluate(()=>{window.flightKeys=[];for(const type of ['keydown','keyup'])window.addEventListener(type,e=>flightKeys.push({type:e.type,key:e.key,code:e.code,trusted:e.isTrusted,focused:document.hasFocus(),active:document.activeElement?.tagName}));});
  await page.evaluate(({altitude,nativeOnly})=>{
   const g=__canopy64.game,r=g.__three.renderer,draw=r.render;g.__pause(true);g.__world.input.reset({holdCourse:true});
   // Teleport invokes the normal camera snap and full collision envelope. Only
   // its redundant expensive GPU draw is omitted; no flight/camera fields set.
   r.render=()=>{};try{g.__teleport(26,altitude,nativeOnly?622:614,Math.PI);}finally{r.render=draw;}
   if(g.__three.camRig.mode!=='cinematic')throw Error('Normal teleport must select cinematic camera');
   window.routeTime=g.__advanceFrame(0);window.routeTicks=0;
  },{altitude,nativeOnly});
 }
 async function advance(steps){
  return page.evaluate(steps=>{
   const g=__canopy64.game,r=g.__three.renderer,draw=r.render;let min=Infinity,queries=0;
   r.render=()=>{};try{g.__pause(false);for(let i=0;i<steps;i++){
    window.routeTime=g.__advanceFrame(1/60);window.routeTicks++;
    const p=g.__dragon.state.position,y=g.__world.collision.contactHeight(p.x,p.z,p.y);queries++;
    min=Math.min(min,p.y-y-3.4);
   }}finally{r.render=draw;g.__pause(true);}
   return {steps,queries,minimumSampledBodyClearance:steps?min:null,input:{...g.__world.input.state}};
  },steps);
 }
 async function capture(name,{depth=false}={}){
  const row=await page.evaluate(depth=>{
   const e=__canopy64,g=e.game,{scene,camera,renderer,camRig}=g.__three;
   window.routeTime=g.__advanceFrame(0);renderer.getContext().finish();
   const rig=[];g.__dragon.group.traverse(o=>rig.push(o.matrixWorld.toArray()));
   const solar=e.trial?.sceneShadows?.csm.lights,refs=window.flightRefs;
   const proof={time:routeTime,ticks:routeTicks,position:g.__dragon.state.position.toArray(),heading:g.__dragon.state.heading,rig,camera:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray(),cameraMode:camRig.mode,exposure:renderer.toneMappingExposure,environment:{name:scene.environment?.name,type:scene.environment?.type,mapping:scene.environment?.mapping,intensity:scene.environmentIntensity},lights:(refs?.lights??scene.children.filter(o=>o.isLight)).map(o=>({type:o.type,color:o.color.toArray(),intensity:o.intensity,position:o.position.toArray()}))};
   const shadow=solar?.map(l=>{
    const t=l.shadow.map,gl=renderer.getContext(),row={position:l.position.toArray(),target:l.target.position.toArray(),projection:l.shadow.camera.projectionMatrix.toArray(),view:l.shadow.camera.matrixWorldInverse.toArray(),matrix:l.shadow.matrix.toArray(),bounds:[l.shadow.camera.left,l.shadow.camera.right,l.shadow.camera.bottom,l.shadow.camera.top,l.shadow.camera.near,l.shadow.camera.far],color:l.color.toArray(),intensity:l.intensity,framebufferLive:gl.isFramebuffer(renderer.properties.get(t).__webglFramebuffer),size:[t.width,t.height]};
    if(depth){
     const pixels=new Uint8Array(t.width*t.height*4);renderer.readRenderTargetPixels(t,0,0,t.width,t.height,pixels);let nonwhite=0,hash=2166136261;for(let i=0;i<pixels.length;i++){hash=Math.imul(hash^pixels[i],16777619)>>>0;if(i%4===0&&!(pixels[i]===255&&pixels[i+1]===255&&pixels[i+2]===255&&pixels[i+3]===255))nonwhite++;}
     const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d'),image=ctx.createImageData(256,256);for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=((y*8)*t.width+x*8)*4,j=(y*256+x)*4;image.data.set([pixels[i+3],pixels[i+3],pixels[i+3],255],j);}ctx.putImageData(image,0,0);row.depth={hash,nonwhite,preview:c.toDataURL('image/png')};
    }return row;
   });
   const f=g.__dragon.instance.flight;
   const doc=renderer.domElement.ownerDocument;
   const egg=g.__world.eggs.eggs.find(e=>e.region==='rainforest'),beam=egg.beam,box=new g.__three.THREE.Box3().setFromObject(beam),projected=[];
   for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])projected.push(new g.__three.THREE.Vector3(x,y,z).project(camera).toArray());
   return {png:renderer.domElement.toDataURL('image/png'),proof,marker:{region:egg.region,position:egg.group.position.toArray(),collected:egg.collected,visible:beam.visible,geometry:beam.geometry.type,parameters:beam.geometry.parameters,material:{type:beam.material.type,color:beam.material.color.getHexString(),opacity:beam.material.opacity,blending:beam.material.blending,depthWrite:beam.material.depthWrite},castShadow:beam.castShadow,receiveShadow:beam.receiveShadow,projected},inputEvidence:{focused:doc.hasFocus(),visibility:doc.visibilityState,active:doc.activeElement?.tagName,events:doc.defaultView.flightKeys??[],teleportsDuringRoute:window.flightTeleportCalls??0},flightChannels:{targetAlt:f.targetAlt,floor:f._floor(),ground:f._groundAt(f.position.x,f.position.z),wingLift:f.controls.wingLift,targetWingLift:f._target.wingLift},shadow,updateCalls:window.shadowUpdateCalls??0,memory:{...renderer.info.memory},errors:renderer.info.programs.filter(p=>p.diagnostics?.runnable===false).length};
  },depth);
  const png=Buffer.from(row.png.split(',')[1],'base64');writeFileSync(resolve(out,name+'.png'),png);row.sha256=createHash('sha256').update(png).digest('hex');delete row.png;
  row.shadow?.forEach((s,i)=>{if(s.depth?.preview){writeFileSync(resolve(out,`${name}-depth-${i}.png`),Buffer.from(s.depth.preview.split(',')[1],'base64'));delete s.depth.preview;}});
  report.frames.push({name,...row});save();assert.equal(row.errors,0);return row;
 }
 async function route(prefix,shadowed){
  const rows=[];await page.keyboard.down('s');const preroll=nativeOnly?await advance(30):null;rows.push(await capture(prefix+'-approach',{depth:shadowed}));
  async function markerNegative(phase,row){if(!attributeMarker)return;await page.evaluate(()=>{__canopy64.game.__world.eggs.eggs.find(e=>e.region==='rainforest').beam.visible=false;});const negative=await capture('negative-marker-hidden-'+phase);assert.deepEqual(negative.proof,row.proof);await page.evaluate(()=>{__canopy64.game.__world.eggs.eggs.find(e=>e.region==='rainforest').beam.visible=true;});}
  await markerNegative('approach',rows[0]);
  const approach=await advance(45);await page.keyboard.up('s');await page.keyboard.down('a');
  const turn=await advance(45);
  if(shadowed){
   // Deliberately freeze the real owner once, with the actual moved camera.
   await page.evaluate(()=>{const o=__canopy64.trial.sceneShadows;window.restoreShadowUpdate=o.update;o.update=()=>true;});
   const stale=await capture('negative-frozen-csm-turn',{depth:true});
   await page.evaluate(()=>{__canopy64.trial.sceneShadows.update=restoreShadowUpdate;});
   check('actual frozen updater negative leaves stale cascade matrices despite changed cinematic camera',
    JSON.stringify(stale.proof.camera)!==JSON.stringify(rows[0].proof.camera)&&JSON.stringify(stale.shadow.map(s=>s.matrix))===JSON.stringify(rows[0].shadow.map(s=>s.matrix)),{camera:stale.proof.camera,cascades:stale.shadow});
  }
  rows.push(await capture(prefix+'-turn',{depth:shadowed}));await page.keyboard.up('a');
  await markerNegative('turn',rows[1]);
  // Keep normal manual heading hold rather than let the wander pilot retake
  // control. A short neutral grace segment followed by S is ordinary input.
  await page.keyboard.down('s');const departure=await advance(150);await page.keyboard.up('s');
  rows.push(await capture(prefix+'-departure',{depth:shadowed}));
  report[prefix+'Route']={preroll,samples:[approach,turn,departure],rows};save();return rows;
 }
 // Preserve actual original-game images before the native scene is loaded.
 let originals;
 if(playableSegment)assert(nativeOnly&&neighbourStand,'Playable segment pins the existing native-only western stand');
 if(!nativeOnly){page=await open();await prepare();originals=await route('original',false);await page.close();}
 page=await open();
 await page.evaluate(()=>{
  const g=__canopy64.game,{scene,renderer}=g.__three,materials=new Map(),meshes=[],geometries=new Map();
  scene.traverse(o=>{if(o.geometry)geometries.set(o.geometry,{uuid:o.geometry.uuid,cached:!!o.geometry._listeners?.dispose?.some(f=>f.name==='onGeometryDispose')});if(o.isMesh){meshes.push([o,o.castShadow,o.receiveShadow]);for(const m of [o.material].flat())if(m)materials.set(m,Object.fromEntries(['onBeforeCompile','customProgramCacheKey','defines'].map(k=>[k,Object.getOwnPropertyDescriptor(m,k)])));}});
  window.flightRefs={materials,meshes,geometries,lights:scene.children.filter(o=>o.isLight),sun:scene.children.find(o=>o.isDirectionalLight),sunVisible:scene.children.find(o=>o.isDirectionalLight).visible,sunCast:scene.children.find(o=>o.isDirectionalLight).castShadow,hook:Object.getOwnPropertyDescriptor(scene,'onBeforeRender'),renderer:Object.fromEntries(['enabled','type','autoUpdate','needsUpdate'].map(k=>[k,renderer.shadowMap[k]])),terrain:g.__world.map.terrain.geometry,material:g.__world.map.terrain.material,collision:g.__world.collision,descriptors:Object.getOwnPropertyDescriptors(g.__world.collision),forest:g.__world.map.group.getObjectByName('forest'),forestData:g.__world.map.group.getObjectByName('forest').instanceMatrix.array.slice()};
 });
 if(blobNegative)await page.evaluate(()=>{const w=__canopy64.game,fetch=w.fetch.bind(w);w.nativeBlockedBlobFetches=[];w.fetch=(input,...args)=>{const url=typeof input==='string'?input:input.url;if(url.startsWith('blob:')){w.nativeBlockedBlobFetches.push(url);return Promise.reject(new TypeError('Injected embedded blob transport failure'));}return fetch(input,...args);};});
 await page.evaluate(neighbourStand=>__canopy64.load({nativeBank:true,nativeGrove:true,nativeGroveShadows:true,nativeNeighbourStand:neighbourStand,timeoutMs:80000}),neighbourStand);report.loaded=await page.evaluate(()=>__canopy64.trial.state);check('actual mature grove loaded with real shadow option',report.loaded.status==='loaded'&&report.loaded.trees.trees.length===55);
 if(blobNegative){report.blockedBlobFetches=await page.evaluate(()=>__canopy64.game.nativeBlockedBlobFetches);check('native embedded images require no blob URL fetch even when that transport is rejected',report.blockedBlobFetches.length===0&&report.loaded.assetLoads.every(r=>r.images.length&&!r.errors.length));}
 await page.evaluate(()=>{
  const e=__canopy64;e.trial.show(true);window.shadowUpdateCalls=0;const o=e.trial.sceneShadows,update=o.update;o.update=function(...args){shadowUpdateCalls++;return update.apply(this,args);};
 });
 if(neighbourStand&&!playableSegment){
  report.standCollision=await page.evaluate(()=>{
   const g=__canopy64.game,T=g.__three.THREE,root=__canopy64.trial.root.getObjectByName('native_neighbour_authored_stand'),wood=new Set(['pine_bark','pine_trunk_04','fir_bark','fir_sapling_branches']);let samples=0,maxError=0;
   root.traverse(o=>{if(!o.isMesh||!wood.has(o.material.name))return;const p=o.geometry.attributes.position,ix=o.geometry.index;for(let i=0;i<ix.count;i+=3*Math.max(1,Math.floor(ix.count/3/6))){const v=new T.Vector3();for(let j=0;j<3;j++)v.add(new T.Vector3().fromBufferAttribute(p,ix.getX(i+j)));v.multiplyScalar(1/3).applyMatrix4(o.matrixWorld);const error=g.__world.collision.nearest(v,.01);if(error<0)throw Error('Missing stand wood collider');maxError=Math.max(maxError,error);samples++;}});
   return {samples,maxError,stand:__canopy64.trial.state.neighbourStand};
  });
  check('bounded authored stand wood surfaces match actual collision and replace cone instances',report.standCollision.samples>0&&report.standCollision.maxError<1e-5&&report.standCollision.stand.removedConeIndices.length>0,report.standCollision);
 }
 await prepare();
 if(nativeOnly)await page.evaluate(()=>{const g=__canopy64.game;window.flightTeleportCalls=0;window.flightSetupTeleport=g.__teleport;g.__teleport=()=>{flightTeleportCalls++;throw Error('Teleport is forbidden during flight evidence');};});
 if(playableSegment){
  report.segment={samples:[],route:'setup(26,22,622,pi); S30 approach; S45 A45 turn; E landing until perched (max20s); settle3s; E takeoff; S12 takeoff view; S348 leave',performance:'HOLD, software functional/visual screen only; not RAF/native GPU timing'};
  const segmentCheck=(name,ok,data)=>{report.checks.push({name,passed:!!ok,data});save();};
  segmentCheck('pinned existing western cone408 and two authored actors',report.loaded.neighbourStand?.targetConeIndex===408&&report.loaded.neighbourStand.trees.length===2);
  async function state(name){
   const row=await page.evaluate(()=>{
    const g=__canopy64.game,d=g.__dragon.instance,f=d.flight,c=g.__world.collision,T=g.__three.THREE,gl=g.__three.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
    d.group.updateWorldMatrix(true,true);
    const paws=d.rig.j.legs.map(leg=>{const p=leg.joints[3].clone().applyMatrix4(d.group.matrixWorld),height=c.contactHeight(p.x,p.z,f.position.y);return {position:p.toArray(),supportHeight:height,gap:p.y-height};});
    return {ticks:routeTicks,time:routeTime,position:f.position.toArray(),perched:f.perched,landing:f.landing?{...f.landing}:null,mode:f.mode,speed:f.speed,verticalSpeed:f.verticalSpeed,ground:f._groundAt(f.position.x,f.position.z),rootClearance:f.position.y-f._groundAt(f.position.x,f.position.z),controls:{...f.controls},input:{...g.__world.input.state},paws,supportBlend:d._supportBlend??0,envelope:c.lastEnvelope,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),teleports:flightTeleportCalls};
   });report.segment.samples.push({name,...row});save();return row;
  }
  async function snap(name){const frame=await capture(name);frame.gameplay=await state(name);save();return frame.gameplay;}
  await page.keyboard.down('s');await advance(30);await snap('00-approach');
  await advance(45);await page.keyboard.up('s');await page.keyboard.down('a');await advance(45);await page.keyboard.up('a');await snap('01-turn');
  await page.keyboard.press('e');report.segment.landRequested=await state('land-request');await advance(60);await snap('02-landing');
  let landed=await state('landing-progress');
  for(let i=0;i<38&&!landed.perched&&landed.landing;i++){await advance(30);landed=await state('landing-progress');}
  if(!landed.perched){await snap('03-land-failed');throw Error('Real E landing failed to reach perched within20simulated seconds; preserve route/support evidence for collision owner');}
  await advance(180);const perch=await snap('03-land');
  const before=await state('before-takeoff');await page.keyboard.press('e');const requested=await state('takeoff-request');
  report.segment.takeoffContinuity={positionDelta:Math.hypot(...before.position.map((v,i)=>v-requested.position[i])),timeDelta:requested.time-before.time};
  await page.keyboard.down('s');await advance(12);const takeoff=await snap('04-takeoff');await advance(348);await page.keyboard.up('s');const leave=await snap('05-leave');
  segmentCheck('actual E gameplay reached perched then took off without route teleports or instantaneous position change',perch.perched&&!takeoff.perched&&!leave.perched&&report.segment.takeoffContinuity.positionDelta===0&&report.segment.takeoffContinuity.timeDelta===0&&report.segment.samples.every(s=>s.teleports===0));
  segmentCheck('land and takeoff use two trusted E presses with normal cinematic follow camera',report.frames.every(f=>f.proof.cameraMode==='cinematic'&&f.inputEvidence.focused)&&report.frames.at(-1).inputEvidence.events.filter(e=>e.type==='keydown'&&e.key==='e'&&e.trusted).length===2);
  segmentCheck('takeoff increases airborne clearance and leaves actual grove geometry footprint',leave.rootClearance>perch.rootClearance+2&&(leave.position[0]<1||leave.position[0]>45||leave.position[2]<566||leave.position[2]>610),{perch:perch.rootClearance,takeoff:takeoff.rootClearance,leave:leave.rootClearance,position:leave.position});
  report.segment.support={gaps:perch.paws.map(p=>p.gap),maximumAbsoluteGap:Math.max(...perch.paws.map(p=>Math.abs(p.gap))),scope:'actual rig paw joints versus collision contactHeight; not continuous full-rig certification'};
  segmentCheck('settled four actual paws have nonpenetrating bounded support gaps',perch.paws.every(p=>Number.isFinite(p.gap)&&p.gap>=-.005&&p.gap<.12),report.segment.support);
  await page.evaluate(async()=>{__canopy64.trial.dispose();await __canopy64.trial.settled;});
  report.disposed=await page.evaluate(()=>__canopy64.trial.state.ownership);check('segment owner releases all native resources',report.disposed.live===0&&report.disposed.registered===report.disposed.released,report.disposed);
  check('segment has no runtime asset or shader errors',!report.errors.length&&!report.networkFailures.length&&!report.httpErrors.some(r=>new URL(r.url).pathname!=='/favicon.ico')&&!report.consoleErrors.some(s=>!s.includes('404')));
  if(report.checks.some(c=>!c.passed))throw Error('Playable segment acceptance failed; inspect recorded support/control outcomes, not only perched flag');
  report.pass=true;
 }else{
 const native=await route('shadowed',true);
 if(nativeOnly){
  check('three saved native poses follow trusted keyboard-driven physics with normal following camera and no route teleports',native.every(r=>r.proof.ticks>0&&r.proof.cameraMode==='cinematic'&&r.inputEvidence.teleportsDuringRoute===0)&&native[2].inputEvidence.events.some(e=>e.key==='a'&&e.trusted)&&native[2].inputEvidence.events.some(e=>e.key==='s'&&e.trusted),native.map(r=>({ticks:r.proof.ticks,input:r.inputEvidence})));
  check('normal route enters the actual imported woodland footprint between approach and departure',native.some(r=>Math.hypot(r.proof.position[0]-23,r.proof.position[2]-588)<22),native.map(r=>r.proof.position));
  await page.evaluate(()=>{__canopy64.game.__teleport=flightSetupTeleport;});
 }
 report.poseComparison=[];
 for(let i=0;!nativeOnly&&i<3;i++){
  const {rig:a,camera:ac,...ap}=originals[i].proof,{rig:b,camera:bc,...bp}=native[i].proof;
  assert.deepEqual(bp,ap);assert.equal(a.length,b.length);
  const delta=(x,y,translation)=>Math.max(...x.flatMap((m,k)=>m.map((v,j)=>(j>=12&&j<=14)===translation?Math.abs(v-y[k][j]):0)));
  const row={pose:i,rigTranslation:delta(a,b,true),rigRotationScale:delta(a,b,false),cameraTranslation:delta([ac],[bc],true),cameraRotation:delta([ac],[bc],false),originalChannels:originals[i].flightChannels,nativeChannels:native[i].flightChannels};
  report.poseComparison.push(row);
  // Different real terrain feeds _altitudeTarget -> altErr -> wingLift.
  // Keep root/time/projection/light equality exact; bound every posed node and
  // the resulting normal camera, rather than overwrite controls/collision.
  assert(row.rigTranslation<.001&&row.cameraTranslation<.001&&row.rigRotationScale<.0001&&row.cameraRotation<.0001,JSON.stringify(row));
 }
 if(!nativeOnly)check('three ordered normal-control originals match exact root heading time projection lights and submillimetre complete-rig/camera pose bounds',true,report.poseComparison);
 check('approach turn departure physically progress through and leave the grove footprint',
  native[0].proof.position[2]>610&&Math.abs(native[1].proof.heading-native[0].proof.heading)>.02&&Math.hypot(native[2].proof.position[0]-23,native[2].proof.position[2]-588)>22,native.map(r=>({position:r.proof.position,heading:r.proof.heading,ticks:r.proof.ticks})));
 check('actual cinematic camera and CSM cascade matrices advance at both ordered intervals',native.slice(1).every((r,i)=>r.updateCalls>native[i].updateCalls&&JSON.stringify(r.proof.camera)!==JSON.stringify(native[i].proof.camera)&&r.shadow.every((s,j)=>JSON.stringify(s.matrix)!==JSON.stringify(native[i].shadow[j].matrix))));
 check('all three poses have live nonempty2048GPU cascades and changing actual shadow depth',native.every(r=>r.shadow.every(s=>s.framebufferLive&&s.size[0]===2048&&s.depth.nonwhite>100))&&native.slice(1).every((r,i)=>r.shadow.some((s,j)=>s.depth.hash!==native[i].shadow[j].depth.hash)));
 report.registration=await page.evaluate(()=>{
  const e=__canopy64,g=e.game,o=e.trial.sceneShadows,missing=[],native=[];e.trial.root.traverse(m=>{if(m.isMesh&&m.visible){native.push(m);if(!m.castShadow||!m.receiveShadow||![m.material].flat().every(v=>o.materials.has(v)))missing.push(m.name);}});
  const sun=flightRefs.sun;return {nativeMeshes:native.length,missing,terrainReceiver:g.__world.map.terrain.receiveShadow,terrainRegistered:o.materials.has(g.__world.map.terrain.material),solarReplacement:!sun.visible&&o.csm.lights.every(l=>l.intensity===sun.intensity&&l.color.equals(sun.color)),sameCollision:g.__world.collision===flightRefs.collision};
 });check('no missing visible native casters receivers or lit material registration and no detached/additive sun',report.registration.nativeMeshes>40&&!report.registration.missing.length&&report.registration.terrainReceiver&&report.registration.terrainRegistered&&report.registration.solarReplacement&&report.registration.sameCollision,report.registration);
 check('real collision contact queries retain sampled body clearance on the accepted route',report.shadowedRoute.samples.every(s=>s.queries===s.steps&&s.minimumSampledBodyClearance>=-1e-4),report.shadowedRoute.samples);
 async function hide(){
  return page.evaluate(()=>{
   const e=__canopy64,g=e.game,{scene,renderer}=g.__three,r=flightRefs,o=e.trial.sceneShadows,gl=renderer.getContext(),targets=o.csm.lights.map(l=>l.shadow.map),fbs=targets.map(t=>renderer.properties.get(t).__webglFramebuffer),disposes=targets.map(()=>0),batchDisposes=o.batches.map(()=>0);
   targets.forEach((t,i)=>t.addEventListener('dispose',()=>disposes[i]++));o.batches.forEach((b,i)=>b.addEventListener('dispose',()=>batchDisposes[i]++));
   e.trial.show(false);e.trial.show(false);o.dispose();
   const same=(a,b)=>a?.value===b?.value&&a?.get===b?.get&&a?.set===b?.set&&a?.writable===b?.writable&&a?.enumerable===b?.enumerable&&a?.configurable===b?.configurable;
   return {gpuDeleted:fbs.every(f=>!gl.isFramebuffer(f)),targetsOnce:disposes.every(v=>v===1),batchesOnce:batchDisposes.every(v=>v===1),flags:r.meshes.every(([m,c,s])=>m.castShadow===c&&m.receiveShadow===s),materials:[...r.materials].every(([m,ds])=>Object.entries(ds).every(([k,d])=>same(Object.getOwnPropertyDescriptor(m,k),d))),lights:scene.children.filter(m=>m.isLight).length===r.lights.length&&scene.children.filter(m=>m.isLight).every((l,i)=>l===r.lights[i]),sun:r.sun.visible===r.sunVisible&&r.sun.castShadow===r.sunCast,hook:same(Object.getOwnPropertyDescriptor(scene,'onBeforeRender'),r.hook),renderer:Object.entries(r.renderer).every(([k,v])=>renderer.shadowMap[k]===v),terrain:g.__world.map.terrain.geometry===r.terrain&&g.__world.map.terrain.material===r.material,collision:g.__world.collision===r.collision&&Object.entries(r.descriptors).every(([k,d])=>same(Object.getOwnPropertyDescriptor(r.collision,k),d)),forest:r.forest.visible&&r.forest.instanceMatrix.array.every((v,i)=>v===r.forestData[i]),hidden:!e.trial.root.visible};
  });
 }
 report.hides=[await hide()];check('first shadow and grove hide restores exact saved graph and disposes GPU targets/batches once',Object.values(report.hides[0]).every(Boolean),report.hides[0]);
 const reentryBaseline=await page.evaluate(()=>({memory:{...__canopy64.game.__three.renderer.info.memory},ownership:{...__canopy64.trial.state.ownership}}));
 await page.evaluate(()=>__canopy64.trial.show(true));const reentry=await capture('shadowed-departure-reentry',{depth:true});assert.deepEqual(reentry.proof,native[2].proof);
 report.hides.push(await hide());check('repeated show/draw/hide exactly restores shadow and grove state',Object.values(report.hides[1]).every(Boolean),report.hides[1]);
 const reentryAfter=await page.evaluate(()=>({memory:{...__canopy64.game.__three.renderer.info.memory},ownership:{...__canopy64.trial.state.ownership}}));assert.deepEqual(reentryAfter,reentryBaseline);report.reentry={before:reentryBaseline,after:reentryAfter};check('same-view CSM reentry returns exact renderer counts and native ownership counts without reparsing assets',true);
 await page.evaluate(async()=>{const e=__canopy64;e.trial.dispose();e.trial.dispose();await e.trial.settled;});
 report.disposed=await page.evaluate(()=>{
  const g=__canopy64.game,r=flightRefs,cached=[...r.geometries].filter(([geometry])=>geometry._listeners?.dispose?.some(f=>f.name==='onGeometryDispose'));
  return {ownership:__canopy64.trial.state.ownership,memory:{...g.__three.renderer.info.memory},originalGPUIds:cached.map(([,m])=>m.uuid).sort(),newlyCachedOriginalIds:cached.filter(([,m])=>!m.cached).map(([,m])=>m.uuid),allOriginalIdentitiesRetained:[...r.geometries].every(([geometry,m])=>geometry.uuid===m.uuid)};
 });check('all native resources release once and remaining GPU geometry consists exactly of known original identities',report.disposed.ownership.live===0&&report.disposed.ownership.registered===report.disposed.ownership.released&&report.disposed.allOriginalIdentitiesRetained&&report.disposed.memory.geometries===report.disposed.originalGPUIds.length,report.disposed);
 check('no runtime shader or asset transport errors; only attributed favicon404 allowed',!report.errors.length&&!report.networkFailures.length&&!report.httpErrors.some(r=>new URL(r.url).pathname!=='/favicon.ico')&&!report.consoleErrors.some(s=>!s.includes('404')));report.pass=true;
 }
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{clearTimeout(hard);report.elapsedMilliseconds=Date.now()-started;save();try{await browser.close();}catch(e){report.closeError=e.message;browser.process()?.kill('SIGTERM');process.exitCode=1;}console.log(JSON.stringify({pass:report.pass,error:report.error,checks:report.checks.map(c=>[c.name,c.passed])}));}
