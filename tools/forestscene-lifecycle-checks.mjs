import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch} from './woodlanddepth71-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});const report={checks:[],errors:[],expectedNetworkErrors:[],snapshots:{}},save=()=>writeFileSync(resolve(out,'checks.json'),JSON.stringify(report,null,2));
const browser=await launch();let held=[];
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 page.on('pageerror',e=>report.errors.push(e.stack));
 let fault;
 await page.setRequestInterception(true);
 page.on('request',r=>{
  if(r.url().includes('/__forestscene/pine-forest-scene.glb')){
   if(fault==='http')return void r.respond({status:503,body:'Injected HTTP503 for fallback test'});
   if(fault==='decode')return void r.respond({status:200,body:'Injected invalid GLB'});
   if(fault==='hold'){held.push(r);return;}
  }
  void r.continue().catch(()=>{});
 });
 page.on('console',m=>{if(m.type()==='error')report.expectedNetworkErrors.push({text:m.text(),fault});});
 await page.goto('http://127.0.0.1:5351/src/assettrial/forestscene-runtime.html',{waitUntil:'networkidle0'});
 async function snapshot(name){const d=await page.evaluate(()=>__forestScene.inventory());report.snapshots[name]=d;save();return d;}
 async function clean(name){await page.evaluate(()=>__forestScene.dispose());const d=await snapshot(name);assert.equal(d.meshes,0);assert.equal(d.memory.geometries,0);assert.equal(d.memory.textures,0);}
 fault='http';await page.evaluate(()=>__forestScene.load());let d=await snapshot('http');assert.equal(d.state.status,'failed');assert.match(d.state.error,/503/);await clean('http-off');report.checks.push('HTTP503 explicit error and OFF baseline fallback');
 fault='decode';await page.evaluate(()=>__forestScene.load());d=await snapshot('decode');assert.equal(d.state.status,'failed');await clean('decode-off');report.checks.push('invalid GLB error and no retained resources');
 fault='hold';await page.evaluate(()=>__forestScene.load({timeoutMs:30}));d=await snapshot('timeout');assert.equal(d.state.status,'failed');assert.match(d.state.error,/timeout/i);for(const r of held)await r.abort().catch(()=>{});held=[];await clean('timeout-off');report.checks.push('bounded timeout abort and exact fallback');
 await page.evaluate(async()=>{const pending=__forestScene.load();__forestScene.dispose();await pending;});for(const r of held)await r.abort().catch(()=>{});held=[];d=await snapshot('pending-cancel');assert.equal(d.state.status,'OFF');assert.equal(d.meshes,0);report.checks.push('dispose cancels pending fetch without late scene');
 fault=undefined;
 for(let i=0;i<2;i++){
  await page.evaluate(()=>__forestScene.load());d=await snapshot('loaded-'+i);assert.equal(d.state.status,'loaded',d.state.error);
  await page.evaluate(()=>__forestScene.show(false));assert.equal(await page.evaluate(()=>__forestScene.root.visible),false);
  await page.evaluate(()=>__forestScene.show(true));assert.equal(await page.evaluate(()=>__forestScene.root.visible),true);
  if(i===0){
   await page.evaluate(async()=>{
    const canvas=__forestScene.renderer.domElement,extension=__forestScene.renderer.getContext().getExtension('WEBGL_lose_context');
    if(!extension)throw Error('No WEBGL_lose_context');
    await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Context recovery timeout')),10000);canvas.addEventListener('webglcontextrestored',()=>{clearTimeout(timer);__forestScene.setView('ground');resolve();},{once:true});canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>extension.restoreContext(),50),{once:true});extension.loseContext();});
   });d=await snapshot('context-restored');assert.equal(d.state.status,'loaded');assert(d.render.calls>0);report.checks.push('real WebGL context loss/restore re-renders retained source');
  }
  await clean('disposed-'+i);
 }
 report.checks.push('two load/hide/show/dispose cycles restore exact zero geometry/texture baseline');
 await page.evaluate(()=>{window.pendingLoad=__forestScene.load();});
 await page.waitForFunction("__forestScene.state.phase==='parsing'",{polling:10,timeout:20000});
 report.parseCancelPhase=await page.evaluate(()=>__forestScene.state.phase);await page.evaluate(async()=>{__forestScene.dispose();await window.pendingLoad;});
 await clean('parse-cancel');report.checks.push('dispose during actual image/GLB parse disposes late decoded resources');
 await page.evaluate(()=>__forestScene.destroy());const destroyed=await page.evaluate(async()=>{try{await __forestScene.load();return false;}catch(e){return e.message==='Sample destroyed';}});assert(destroyed);report.checks.push('terminal destroy rejects reload and disposes renderer/controls');
 assert.equal(report.errors.length,0);report.pass=true;
}catch(error){report.pass=false;report.error=error.stack;process.exitCode=1;}
finally{for(const r of held)await r.abort().catch(()=>{});save();await browser.close();console.log(JSON.stringify({pass:report.pass,error:report.error,checks:report.checks}));}
process.exit(process.exitCode??0);
