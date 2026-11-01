import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch} from './atrium36-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const report={checks:[],cases:[]};let last=Date.now();const browser=await launch();
const save=()=>{last=Date.now();writeFileSync(resolve(out,'failures.json'),JSON.stringify(report,null,2));};
const watch=setInterval(()=>{if(Date.now()-last>480000)browser.process()?.kill('SIGTERM');},1000);
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 await page.goto('http://127.0.0.1:5337/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__canopy64',{timeout:90000,polling:100});
 for(const mode of ['cancel','timeout']){
  const result=await page.evaluate(async mode=>{
   const h=__canopy64,proto=h.game.__canopy64TextureLoader.prototype,original=proto.loadAsync;
   let release,decoded,disposed,calls=0,disposals=0;
   const hold=new Promise(r=>release=r),ready=new Promise(r=>decoded=r),cleanup=new Promise(r=>disposed=r);
   proto.loadAsync=async function(...args){
    const texture=await original.apply(this,args);
    // First explicit TextureLoader is the existing fern alpha; second is
    // the real acquired forest-floor diffuse image, after actual decode.
    if(++calls===2){
     texture.addEventListener('dispose',()=>{disposals++;disposed();});
     decoded();await hold;
    }
    return texture;
   };
   try{
    const start=performance.now(),pending=h.load({woodland66:true});
    await Promise.race([ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('Ground decode interception missing')),15000))]);
    if(mode==='cancel')h.dispose();
    const state=await pending,elapsed=performance.now()-start;
    release();await Promise.race([cleanup,new Promise((_,reject)=>setTimeout(()=>reject(Error('Late ground texture cleanup missing')),5000))]);
    return {mode,status:state.status,error:state.error,elapsed,disposals,calls,
     attached:!!h.trial.group.parent,showing:h.trial.state.showing};
   }finally{release();proto.loadAsync=original;}
  },mode);
  report.cases.push(result);
  assert.equal(result.status,mode==='cancel'?'disposed':'fallback');
  assert.equal(result.disposals,1);assert(!result.attached&&!result.showing);
  if(mode==='timeout'){assert.equal(result.error,'Canopy timeout');assert(result.elapsed>=4800&&result.elapsed<6500);}
  report.checks.push('actual decoded ground texture held past '+mode+', disposed once, no attachment');save();
 }
 await page.setRequestInterception(true);
 for(const mode of ['http','decode','timeout']){
  const held=[];page.removeAllListeners('request');
  page.on('request',r=>{
   if(r.url().endsWith('/forest_floor_nor_gl_1k.jpg')){
    if(mode==='timeout'){held.push(r);return;}
    void r.respond({status:mode==='http'?404:200,contentType:'image/jpeg',body:'invalid'});return;
   }
   void r.continue();
  });
  const result=await page.evaluate(async()=>{
   const h=__canopy64,g=h.game,collision=g.__world.collision.triCount;
   const state=await h.load({woodland66:true});
   return {status:state.status,error:state.error,showing:state.showing,attached:!!h.trial.group.parent,
    collision:collision===g.__world.collision.triCount};
  });
  for(const r of held)await r.abort().catch(()=>{});
  report.cases.push({mode,...result});
  assert.equal(result.status,'fallback');assert(!result.showing&&!result.attached&&result.collision);
  if(mode==='timeout')assert.equal(result.error,'Canopy timeout');
  report.checks.push('partial ground-map '+mode+' failure stays OFF, detached, collision unchanged');save();
 }
 report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{
 save();clearInterval(watch);console.log(JSON.stringify(report));
 const guard=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);try{await browser.close();}finally{clearTimeout(guard);}
}
