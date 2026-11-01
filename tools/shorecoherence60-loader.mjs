import {launch} from './atrium36-browser.mjs';
import {writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const report={prewarm:false,cases:[]};
for(let i=0;i<3;i++){
  const browser=await launch();
  try{
    const page=await browser.newPage();
    await page.evaluateOnNewDocument(()=>{
      requestAnimationFrame=()=>0;
      window.__loadTrace=[];
      const log=(event,detail)=>__loadTrace.push({event,at:performance.now(),...detail});
      const fetch0=window.fetch;
      window.fetch=async function(url,...args){
        const name=String(url),at=performance.now();log('fetch-start',{name});
        try{const r=await fetch0.call(this,url,...args);log('fetch-response',{name,duration:performance.now()-at});return r;}
        catch(e){log('fetch-error',{name,error:e.message});throw e;}
      };
      const bitmap=createImageBitmap;
      window.createImageBitmap=async function(...args){
        const at=performance.now();log('bitmap-start',{bytes:args[0].size});
        const image=await bitmap(...args);log('bitmap-end',{duration:performance.now()-at});return image;
      };
      new PerformanceObserver(list=>list.getEntries().forEach(e=>log('longtask',{start:e.startTime,duration:e.duration}))).observe({type:'longtask',buffered:true});
    });
    await page.setRequestInterception(true);
    page.on('request',r=>r.url().includes('/@vite/client')?void r.respond({status:200,contentType:'application/javascript',body:'export const createHotContext=()=>({on(){},accept(){},dispose(){}});'}):void r.continue());
    await page.goto('http://127.0.0.1:5323/?q=high',{waitUntil:'domcontentloaded'});
    await page.waitForFunction('window.__ready',{timeout:90000,polling:100});
    const item=await page.evaluate(async()=>{
      __pause(true);await __world.collision.assetsReady;
      return {release:__world.map.coast.state,trace:__loadTrace,
        resources:performance.getEntriesByType('resource').map(r=>({name:r.name,start:r.startTime,duration:r.duration}))};
    });
    report.cases.push(item);writeFileSync(resolve(out,'loader.json'),JSON.stringify(report,null,2));console.log(i,item.release.status,item.release.error);
  }finally{await browser.close();}
}
