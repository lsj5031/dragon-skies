import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch} from './atrium36-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const browser=await launch(),report={checks:[],cases:[]};let last=Date.now();
const watch=setInterval(()=>{if(Date.now()-last>480000)browser.process()?.kill('SIGTERM');},1000);
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 await page.setRequestInterception(true);
 let mode='none';const held=[],requests=[];
 page.on('request',r=>{
  requests.push(r.url());
  if(r.url().endsWith('/woodlandlod69/fir_b_author_lod2.glb')&&mode!=='none'){
   if(mode==='timeout'){held.push(r);return;}
   void r.respond({status:mode==='http'?404:200,body:'invalid'});return;
  }
  void r.continue();
 });
 await page.goto('http://127.0.0.1:5343/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__canopy64',{timeout:90000,polling:100});
 assert(!requests.some(u=>u.includes('/woodlandlod69/')));
 report.checks.push('native LOD2 performs no default-OFF request');
 await page.evaluate(()=>{
  const g=__canopy64.game;
  window.__nativeOriginal={material:g.__world.map.terrain.material,
   matrices:JSON.stringify(Array.from(g.__world.map.group.getObjectByName('forest').instanceMatrix.array)),
   collision:g.__world.collision.triCount};
 });
 for(mode of ['http','decode','timeout']){
  const result=await page.evaluate(async()=>{
   const h=__canopy64,g=h.game,start=performance.now(),s=await h.load({woodland69:true});
   return {status:s.status,error:s.error,showing:s.showing,attached:!!h.trial.group.parent,
    elapsed:performance.now()-start,collision:g.__world.collision.triCount===__nativeOriginal.collision,
    material:g.__world.map.terrain.material===__nativeOriginal.material,
    matrices:JSON.stringify(Array.from(g.__world.map.group.getObjectByName('forest').instanceMatrix.array))===__nativeOriginal.matrices};
  });
  for(const r of held.splice(0))await r.abort().catch(()=>{});
  assert.equal(result.status,'fallback');assert(!result.showing&&!result.attached);
  assert(result.collision&&result.material&&result.matrices);
  if(mode==='timeout'){assert.equal(result.error,'Canopy timeout');assert(result.elapsed>=4800&&result.elapsed<6500);}
  report.cases.push({mode,...result});report.checks.push('native LOD2 '+mode+' fails OFF and restores original scene');
  last=Date.now();
 }
 report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{
 writeFileSync(resolve(out,'native-failures.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
 clearInterval(watch);const guard=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);
 try{await browser.close();}finally{clearTimeout(guard);}
}
