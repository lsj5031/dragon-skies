import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch} from './atrium36-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const report={renderer:'Headless Chrome / SwiftShader; no GPU/FPS evidence',prewarm:false,cases:[]};
for(const mode of ['cold-1','cold-2','release-timeout']){
  const browser=await launch();
  try{
    const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
    await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
    await page.setRequestInterception(true);
    page.on('request',r=>{
      if(r.url().includes('/@vite/client'))return void r.respond({status:200,contentType:'application/javascript',body:'export const createHotContext=()=>({on(){},accept(){},dispose(){}});'});
      if(mode==='release-timeout'&&r.url().endsWith('/namaqualand_boulder_02_2k.gltf')){setTimeout(()=>r.continue().catch(()=>{}),6000);return;}
      void r.continue();
    });
    const started=Date.now();await page.goto('http://127.0.0.1:5323/?q=high',{waitUntil:'domcontentloaded'});
    await page.waitForFunction('window.__ready',{timeout:90000,polling:100});
    const item=await page.evaluate(async()=>{
      __pause(true);await __world.collision.assetsReady;
      const {createShoreGround58}=await import('/src/assettrial/shoreground58.js');
      const {collision,map,ocean,marks,rocks}=__world,{scene,renderer}=__three;
      const before=Object.getOwnPropertyDescriptors(collision);
      const t=createShoreGround58({scene,renderer,dragon:__dragon,map,collision,ocean,marks,rocks});
      await t.ready;await t.coast.ready;
      const outcome={status:t.state.status,error:t.state.error,prerequisites:t.state.prerequisites,release:{...map.coast.state},scanRequests:performance.getEntriesByType('resource').filter(r=>r.name.includes('/shoreground58/')).length,seating:t.state.seating};
      t.dispose();t.dispose();
      return {...outcome,disposals:t.state.disposals,visible:t.group.visible,exactIndex:Object.entries(before).every(([k,d])=>{const n=Object.getOwnPropertyDescriptor(collision,k);return n.value===d.value&&n.get===d.get&&n.set===d.set;})};
    });
    report.cases.push({mode,elapsed:Date.now()-started,...item});
    writeFileSync(resolve(out,'coldload.json'),JSON.stringify(report,null,2)+'\n');console.log(mode,item.status,item.error||'');
    assert(item.exactIndex&&!item.visible&&item.disposals===1);
    if(mode==='release-timeout'){assert.equal(item.status,'fallback');assert.match(item.error,/timed out after 5000ms/);assert.equal(item.scanRequests,0);}
    else assert.equal(item.status,'loaded',JSON.stringify(item));
  }finally{await browser.close();}
}
report.coldReliability=report.cases.slice(0,2).every(c=>c.status==='loaded')?'2/2 observed loaded, not a reliability guarantee':'FAIL, cold fallback remains OPEN';
report.safety='PASS';writeFileSync(resolve(out,'coldload.json'),JSON.stringify(report,null,2)+'\n');
