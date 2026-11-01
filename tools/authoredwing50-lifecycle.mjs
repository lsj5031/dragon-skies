import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { launch, open } from './atrium36-browser.mjs';
assert.equal(process.env.ORIGIN,'http://127.0.0.1:5301');
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const report={checks:[],pass:false};
const browser=await launch(),child=browser.process();
let last=Date.now();
const close=async()=>{
  const timer=setTimeout(()=>child?.kill('SIGTERM'),5000);
  try{await browser.close();}finally{clearTimeout(timer);}
};
const watchdog=setInterval(()=>{if(Date.now()-last>480000)void close();},1000);
const bound=setTimeout(()=>void close(),1200000);
try {
  const page=await open(browser,'/?q=high');
  for(const mode of ['missing','invalid','cancel-image','timeout','remove','new-owner','context']) {
    const result=await page.evaluate(async mode=>{
      const {createAuthoredWingTrial}=await import('/src/assettrial/authoredwing50.js');
      const originalFetch=fetch,originalDecode=createImageBitmap,d=__dragon.instance;
      const bindings=d.group.children.filter(o=>o.isMesh).map(mesh=>({mesh,material:mesh.material}));
      let release,decoded=false,closed=0;
      if(mode==='missing'||mode==='invalid'||mode==='timeout')window.fetch=(url,options)=>{
        if(!String(url).includes('/authoredwing50/'))return originalFetch(url,options);
        if(mode==='missing')return Promise.reject(Error('injected missing acquired mesh'));
        if(mode==='invalid')return Promise.resolve(new Response('{"license":"wrong","wings":[]}',{status:200}));
        return new Promise((resolve,reject)=>options.signal.addEventListener('abort',
          ()=>reject(new DOMException('injected stalled request aborted','AbortError')),{once:true}));
      };
      if(mode==='cancel-image')window.createImageBitmap=async(...args)=>{
        const bitmap=await originalDecode(...args);
        decoded=true;
        await new Promise(resolve=>{release=resolve;});
        const close=bitmap.close.bind(bitmap);
        bitmap.close=()=>{closed++;close();};
        return bitmap;
      };
      const trial=createAuthoredWingTrial({scene:__three.scene,dragon:d,renderer:__three.renderer});
      try {
        if(mode==='cancel-image') {
          while(!decoded)await new Promise(r=>setTimeout(r,10));
          trial.dispose();release();
        }
        await trial.ready;
        if(mode==='remove'){trial.group.removeFromParent();trial.dispose();}
        if(mode==='new-owner') {
          const mesh=bindings.find(b=>b.mesh.name==='membrane0').mesh;
          const newer=mesh.material.clone();mesh.material=newer;trial.dispose();
          const retained=mesh.material===newer;
          mesh.material=bindings.find(b=>b.mesh===mesh).material;newer.dispose();
          if(!retained)throw Error('later material owner overwritten');
        }
        if(mode==='context'){
          const canvas=__three.renderer.domElement;
          const lost=new Promise(resolve=>canvas.addEventListener('webglcontextlost',resolve,{once:true}));
          __three.renderer.getContext().getExtension('WEBGL_lose_context').loseContext();
          await lost;
        }
        return {mode,status:trial.state.status,error:trial.state.error,closed,
          restored:bindings.every(b=>b.mesh.material===b.material),
          bodyVisible:d.group.visible,removed:!trial.group.parent,
          panelRemoved:!document.getElementById('authoredwing50-status')};
      } finally {trial.dispose();window.fetch=originalFetch;window.createImageBitmap=originalDecode;}
    },mode);
    last=Date.now();report.checks.push(result);
    writeFileSync(resolve(out,'lifecycle.json'),JSON.stringify(report,null,2));
    assert(result.restored&&result.bodyVisible&&result.removed&&result.panelRemoved,mode);
    assert.equal(result.status,['missing','invalid','timeout'].includes(mode)?'fallback':'disposed',mode);
    if(mode==='cancel-image')assert(result.closed>=1);
    console.log(mode,'PASS');
  }
  report.pass=true;
} catch(error) {report.error=error.stack;throw error;}
finally {
  clearInterval(watchdog);clearTimeout(bound);
  writeFileSync(resolve(out,'lifecycle.json'),JSON.stringify(report,null,2));await close();
}
