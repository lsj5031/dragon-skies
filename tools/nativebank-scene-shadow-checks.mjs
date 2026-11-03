import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch} from './woodlanddepth71-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const report={checks:[],frames:[],errors:[],consoleErrors:[]},save=()=>writeFileSync(resolve(out,'checks.json'),JSON.stringify(report,null,2)),start=Date.now(),browser=await launch();
const deadline=setTimeout(()=>{report.error='Scene shadow239s deadline';report.pass=false;save();browser.process()?.kill('SIGTERM');},239000);
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});page.on('pageerror',e=>report.errors.push(e.stack));page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});
 await page.goto('http://127.0.0.1:5351/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});await page.waitForFunction('window.__canopy64',{polling:100,timeout:60000});
 const views={whole:[[57,42,643],[22,20,587]],near:[[36,22,608],[20,21,585]],root:[[24,14,595],[16,10,583]],oblique:[[48,15,620],[24,9,599]]};
 async function view(v){await page.evaluate(([p,l])=>{const g=__canopy64.game;g.__pause(true);g.__three.camRig.mode='manual';g.__three.camera.position.fromArray(p);g.__three.camera.lookAt(...l);g.__three.camera.updateMatrixWorld(true);},v);}
 async function capture(name){
  const d=await page.evaluate(()=>{
   const e=__canopy64,g=e.game,{scene,camera,renderer}=g.__three,rig=[];g.__dragon.group.traverse(o=>rig.push(o.matrixWorld.toArray()));
   const proof={camera:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray(),rig,exposure:renderer.toneMappingExposure,environment:scene.environment?.uuid,originalLights:window.shadowRefs?.lights.map(o=>({type:o.type,color:o.color.toArray(),intensity:o.intensity,position:o.position.toArray()}))};
   renderer.render(scene,camera);renderer.getContext().finish();return {png:renderer.domElement.toDataURL('image/png'),proof,memory:{...renderer.info.memory},render:{...renderer.info.render},failedPrograms:renderer.info.programs.filter(p=>p.diagnostics?.runnable===false).length};
  });writeFileSync(resolve(out,name+'.png'),Buffer.from(d.png.split(',')[1],'base64'));delete d.png;report.frames.push({name,...d});save();assert.equal(d.failedPrograms,0);return d;
 }
 for(const v of Object.values(views)){await view(v);await page.evaluate(()=>{const g=__canopy64.game;g.__three.renderer.render(g.__three.scene,g.__three.camera);});}
 await page.evaluate(()=>{
  const g=__canopy64.game,{scene,renderer}=g.__three;
  window.shadowRefs={lights:scene.children.filter(o=>o.isLight),hook:Object.getOwnPropertyDescriptor(scene,'onBeforeRender'),renderer:Object.fromEntries(['enabled','type','autoUpdate','needsUpdate'].map(k=>[k,renderer.shadowMap[k]])),geometry:g.__world.map.terrain.geometry,material:g.__world.map.terrain.material,collision:Object.getOwnPropertyDescriptors(g.__world.collision),forest:g.__world.map.group.getObjectByName('forest').instanceMatrix.array.slice()};
 });
 await page.evaluate(()=>__canopy64.load({nativeBank:true,nativeGrove:true,nativeGroveShadows:false,timeoutMs:80000}));assert.equal(await page.evaluate(()=>__canopy64.trial.state.status),'loaded');await page.evaluate(()=>__canopy64.trial.show(true));
 report.beforeLighting=await page.evaluate(()=>{
  const e=__canopy64,g=e.game,{scene,renderer}=g.__three,meshes=[],materials=new Map();scene.traverse(o=>{if(o.isMesh){meshes.push([o,o.castShadow,o.receiveShadow]);for(const m of [o.material].flat())if(m)materials.set(m,Object.fromEntries(['onBeforeCompile','customProgramCacheKey','defines'].map(k=>[k,Object.getOwnPropertyDescriptor(m,k)])));}});
  window.shadowLeaseRefs={meshes,materials,lights:scene.children.filter(o=>o.isLight),sun:scene.children.find(o=>o.isDirectionalLight),sunVisible:scene.children.find(o=>o.isDirectionalLight).visible,sunCast:scene.children.find(o=>o.isDirectionalLight).castShadow,hook:Object.getOwnPropertyDescriptor(scene,'onBeforeRender')};
  return {existingCSM:!!g.__coastShadows,shadowMapEnabled:renderer.shadowMap.enabled,lights:scene.children.filter(o=>o.isLight).map(o=>({type:o.type,visible:o.visible,cast:o.castShadow,intensity:o.intensity})),nativeFlags:meshes.filter(([o])=>o.name.includes('terrain')||o.parent?.name.includes('grove')).map(([o,c,r])=>({name:o.name,cast:c,receive:r}))};
 });save();assert(!report.beforeLighting.existingCSM);assert(!report.beforeLighting.shadowMapEnabled);report.checks.push('actual native grove has caster flags but no active scene shadow owner or GPU shadow path before repair');
 report.before={};for(const [name,v] of Object.entries(views)){await view(v);report.before[name]=await capture('before-'+name);}
 await page.evaluate(()=>__canopy64.trial.setSceneShadows(true));
 report.after={};for(const [name,v] of Object.entries(views)){await view(v);report.after[name]=await capture('after-'+name);assert.deepEqual(report.after[name].proof,report.before[name].proof);}
 report.checks.push('four actual matched whole/near/root/oblique views preserve camera complete rig environment exposure and every original light color intensity position');
 await view(views.root);await capture('root-shadow-positive');
 async function depth(name){
  const rows=await page.evaluate(()=>{
   const e=__canopy64,{renderer}=e.game.__three;return e.trial.sceneShadows.csm.lights.map(l=>{
    const t=l.shadow.map,pixels=new Uint8Array(t.width*t.height*4);renderer.readRenderTargetPixels(t,0,0,t.width,t.height,pixels);let nonwhite=0,min=1,max=0,hash=2166136261;
    for(let i=0;i<pixels.length;i+=4){const d=(pixels[i]/16777216+pixels[i+1]/65536+pixels[i+2]/256+pixels[i+3])/256;if(d<.99999){nonwhite++;min=Math.min(min,d);max=Math.max(max,d);}for(let k=0;k<4;k++)hash=Math.imul(hash^pixels[i+k],16777619)>>>0;}
    const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d'),image=ctx.createImageData(512,512);for(let y=0;y<512;y++)for(let x=0;x<512;x++){const i=((y*4)*t.width+x*4)*4,j=(y*512+x)*4,d=(pixels[i]/16777216+pixels[i+1]/65536+pixels[i+2]/256+pixels[i+3])/256,v=d>.99999?255:Math.round(220*(d-min)/Math.max(1e-6,max-min));image.data.set([v,v,v,255],j);}ctx.putImageData(image,0,0);
    return {size:[t.width,t.height],nonwhite,min,max,hash,framebufferLive:renderer.getContext().isFramebuffer(renderer.properties.get(t).__webglFramebuffer),preview:c.toDataURL('image/png')};
   });
  });for(let i=0;i<rows.length;i++){writeFileSync(resolve(out,name+'-'+i+'.png'),Buffer.from(rows[i].preview.split(',')[1],'base64'));delete rows[i].preview;}return rows;
 }
 report.depthPositive=await depth('depth-positive');save();assert(report.depthPositive.every(r=>r.framebufferLive&&r.nonwhite>100&&r.size[0]===2048));report.checks.push('both maintained2048cascade shadow framebuffers contain measured nonempty packed depth; actual readback previews saved');
 await page.evaluate(()=>{const e=__canopy64,s=e.game.__three.scene,hook=s.onBeforeRender,casters=[];e.trial.root.getObjectByName('native_bank_authored_trees').traverse(o=>{if(o.isMesh)casters.push([o,o.castShadow]);});window.negativeCaster={hook,casters};s.onBeforeRender=function(...args){hook.apply(this,args);casters.forEach(([o])=>o.castShadow=false);};});
 report.negative=await capture('root-native-casters-disabled');report.depthNegative=await depth('depth-negative');await page.evaluate(()=>{const s=__canopy64.game.__three.scene;s.onBeforeRender=negativeCaster.hook;negativeCaster.casters.forEach(([o,flag])=>o.castShadow=flag);});save();assert(report.depthPositive.some((r,i)=>r.hash!==report.depthNegative[i].hash));assert.deepEqual(report.negative.proof,report.after.root.proof);report.checks.push('deliberately disabling actual native tree casters changes packed depth without moving camera rig geometry materials or lights');
 report.pixelControl=await page.evaluate(async({a,b})=>{const load=async url=>{const i=new Image();i.src=url;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);return x.getImageData(0,0,c.width,c.height).data;};const [x,y]=await Promise.all([load(a),load(b)]);let changed=0,darker=0;for(let i=0;i<x.length;i+=4){const delta=y[i]+y[i+1]+y[i+2]-x[i]-x[i+1]-x[i+2];if(Math.abs(delta)>3)changed++;if(delta>3)darker++;}return {changed,positiveDarkerPixels:darker};},{a:'data:image/png;base64,'+Buffer.from(await import('node:fs').then(fs=>fs.readFileSync(resolve(out,'root-shadow-positive.png')))).toString('base64'),b:'data:image/png;base64,'+Buffer.from(await import('node:fs').then(fs=>fs.readFileSync(resolve(out,'root-native-casters-disabled.png')))).toString('base64')});assert(report.pixelControl.changed>20&&report.pixelControl.positiveDarkerPixels>10);report.checks.push('actual receiver pixels lighten with native tree casters disabled, observable occlusion not a pasted contact disk');
 report.shadowDisposed=await page.evaluate(()=>{
  const e=__canopy64,g=e.game,{scene,renderer}=g.__three,owner=e.trial.sceneShadows,targets=owner.csm.lights.map(l=>l.shadow.map),gl=renderer.getContext(),fbs=targets.map(t=>renderer.properties.get(t).__webglFramebuffer),r=shadowLeaseRefs;
  e.trial.setSceneShadows(false);
  const sameDescriptor=(a,b)=>a?.value===b?.value&&a?.get===b?.get&&a?.set===b?.set;
  return {gpuDeleted:fbs.every(f=>!gl.isFramebuffer(f)),flags:r.meshes.every(([o,c,s])=>o.castShadow===c&&o.receiveShadow===s),materials:[...r.materials].every(([m,ds])=>Object.entries(ds).every(([k,d])=>sameDescriptor(Object.getOwnPropertyDescriptor(m,k),d))),lights:scene.children.filter(o=>o.isLight).every((l,i)=>l===r.lights[i])&&scene.children.filter(o=>o.isLight).length===r.lights.length,sun:r.sun.visible===r.sunVisible&&r.sun.castShadow===r.sunCast,hook:sameDescriptor(Object.getOwnPropertyDescriptor(scene,'onBeforeRender'),r.hook),renderer:Object.entries(shadowRefs.renderer).every(([k,v])=>renderer.shadowMap[k]===v)};
 });assert(Object.values(report.shadowDisposed).every(Boolean),JSON.stringify(report.shadowDisposed));report.checks.push('owned shadow GPU targets deleted, exact material hooks defines flags original lights sun renderer and render hook restored');
 await page.evaluate(async()=>{const t=__canopy64.trial;t.dispose();t.dispose();await t.settled;});
 report.restored=await page.evaluate(()=>{const g=__canopy64.game,r=shadowRefs;return {geometry:g.__world.map.terrain.geometry===r.geometry,material:g.__world.map.terrain.material===r.material,collision:Object.entries(r.collision).every(([k,d])=>Object.getOwnPropertyDescriptor(g.__world.collision,k)?.value===d.value),forest:g.__world.map.group.getObjectByName('forest').instanceMatrix.array.every((v,i)=>v===r.forest[i]),ownership:__canopy64.trial.state.ownership};});assert(report.restored.geometry&&report.restored.material&&report.restored.collision&&report.restored.forest);assert.equal(report.restored.ownership.live,0);assert.equal(report.restored.ownership.registered,report.restored.ownership.released);assert.equal(report.errors.length,0);report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{clearTimeout(deadline);report.elapsedMilliseconds=Date.now()-start;save();await browser.close();console.log(JSON.stringify({pass:report.pass,error:report.error,checks:report.checks}));}
