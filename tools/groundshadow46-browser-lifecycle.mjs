import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { get } from 'node:http';
import { launch } from './atrium36-browser.mjs';
assert.equal(process.env.ORIGIN,'http://127.0.0.1:5291');
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const report={status:'RUNNING',checks:[]};
const save=()=>writeFileSync(resolve(out,'browser-lifecycle.json'),JSON.stringify(report,null,2)+'\n');
const browser=await launch();save();
// Same real-asset sequencing as the paired capture, without changing a gate.
async function open(url,fault) {
  const page=await browser.newPage();
  await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
  await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
  await page.setRequestInterception(true);
  page.on('request',r=>{
    const path=new URL(r.url()).pathname;
    if(path==='/favicon.ico')return void r.respond({status:204});
    if(path==='/@vite/client')return void r.respond({status:200,contentType:'application/javascript',
      body:'export const createHotContext=()=>({on(){},accept(){},dispose(){}});'});
    if(path==='/courtyard35/sponza.gltf'&&fault==='abort')return void r.abort();
    if(path==='/src/main.js') {
      get(r.url(),{agent:false},res=>{
        let body='';res.setEncoding('utf8');res.on('data',c=>body+=c);
        res.on('end',()=>void r.respond({status:200,contentType:'application/javascript',
          body:body.replace('renderer.compile(scene, camera);','await map.coast.ready;\nrenderer.compile(scene, camera);')}));
      }).on('error',()=>void r.abort());return;
    }
    void r.continue();
  });
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(process.env.ORIGIN+'/courtyard35/ATTRIBUTION.md');
  await page.evaluate(async()=>{
    const base='/src/world/assets/namaqualand_boulder_02/';
    await Promise.all(['namaqualand_boulder_02_2k.gltf','namaqualand_boulder_02.bin',
      ...['diff','nor_gl','arm'].map(k=>`textures/namaqualand_boulder_02_${k}_2k.jpg`)].map(async p=>{
      const r=await fetch(base+p);if(!r.ok)throw Error(p);await r.arrayBuffer();
      if(p.endsWith('.jpg')){const im=new Image();im.src=base+p;await im.decode();}
    }));
  });
  await page.goto(process.env.ORIGIN+url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction('window.__groundshadow46Ready',{polling:100,timeout:90000});
  assert.deepEqual(errors,[],'no uncaught entry error, including real missing-scene fallback');
  return page;
}
const path='/src/assettrial/groundshadow46.html?q=high&contact=posed&advance=contact&exact=limb&atriumLight=trial';
try {
  const page=await open(path);
  await page.waitForFunction('window.__groundshadow46Ready',{timeout:90000});
  report.context=await page.evaluate(async()=>{
    const api=__groundshadow46,l=__world.map.group.userData.atriumLight37.state.light;
    const before=[l.shadow.bias,l.shadow.normalBias];
    api.setEnabled(true);
    if(!api.state.enabled)throw Error(api.state.unavailable);
    const ext=__three.renderer.getContext().getExtension('WEBGL_lose_context');
    if(!ext)throw Error('Actual WebGL context-loss extension required');
    const canvas=__three.renderer.domElement;
    await new Promise((resolve,reject)=>{
      const t=setTimeout(()=>reject(Error('context loss timeout')),10000);
      canvas.addEventListener('webglcontextlost',()=>{clearTimeout(t);resolve();},{once:true});
      ext.loseContext();
    });
    const lost={...api.state},values=[l.shadow.bias,l.shadow.normalBias];
    await new Promise((resolve,reject)=>{
      const t=setTimeout(()=>reject(Error('context restore timeout')),20000);
      canvas.addEventListener('webglcontextrestored',()=>{clearTimeout(t);resolve();},{once:true});
      setTimeout(()=>ext.restoreContext(),100);
    });
    api.setEnabled(true);api.dispose();api.dispose();
    return {before,values,lost,restored:{...api.state},
      sceneStatus:__world.map.group.userData.atrium36State.status,
      lightingStatus:__world.map.group.userData.atriumLight37.state.status,
      restoredValues:[l.shadow.bias,l.shadow.normalBias]};
  });
  assert.deepEqual(report.context.before,report.context.values);
  assert.deepEqual(report.context.before,report.context.restoredValues);
  assert(report.context.lost.disposed&&!report.context.lost.enabled);
  assert(report.context.restored.disposed&&!report.context.restored.enabled);
  assert.equal(report.context.sceneStatus,'disposed');assert.equal(report.context.lightingStatus,'disposed');
  report.checks.push('Actual WebGL loss restores both values; restoration cannot reactivate disposed scene owner');save();
  await page.close();
  for(const [name,url,fault] of [
    ['no-shadow-pass',path.replace('&atriumLight=trial',''),undefined],
    ['failed-scene-load',path,'abort'],
  ]) {
    const p=await open(url,fault);
    await p.waitForFunction('window.__groundshadow46Ready',{timeout:90000});
    const state=await p.evaluate(()=>{
      __groundshadow46.setEnabled(true);
      return {...__groundshadow46.state,scene:__world.map.group.userData.atrium36State.status};
    });
    assert(!state.enabled);assert.equal(state.unavailable,'loaded atrium shadow pass required');
    if(fault)assert.notEqual(state.scene,'loaded');
    report[name]=state;report.checks.push(name+' fails closed');save();await p.close();
  }
  report.status='PASS';save();console.log(JSON.stringify(report,null,2));
}catch(e){report.status='FAIL';report.error=e.stack;save();throw e;}
finally{await browser.close();}
