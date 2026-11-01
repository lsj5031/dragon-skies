import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch} from './atrium36-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const browser=await launch(),report={checks:[],cases:[]};
try{
  const page=await browser.newPage();
  await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
  await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
  await page.goto('http://127.0.0.1:5333/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction('window.__canopy64',{polling:100,timeout:90000});
  for(const mode of ['cancel','timeout']){
    const result=await page.evaluate(async mode=>{
      const h=__canopy64,g=h.game;
      const moduleURL=g.performance.getEntriesByType('resource')
        .find(e=>e.name.includes('GLTFLoader')&&e.name.includes('/.vite/deps/'))?.name;
      if(!moduleURL)throw Error('Actual game loader module URL missing');
      const {GLTFLoader}=await g.eval(`import(${JSON.stringify(moduleURL)})`);
      const proto=GLTFLoader.prototype,original=proto.parseAsync;
      let release,decoded,allDisposed;
      const hold=new Promise(r=>{release=r;});
      const ready=new Promise(r=>{decoded=r;});
      const cleanup=new Promise(r=>{allDisposed=r;});
      const counts=[];
      proto.parseAsync=async function(...args){
        const result=await original.apply(this,args),resources=new Set();
        result.scene.traverse(o=>{
          if(o.geometry)resources.add(o.geometry);
          for(const m of [o.material].flat().filter(Boolean)){
            resources.add(m);for(const v of Object.values(m))if(v?.isTexture)resources.add(v);
          }
        });
        for(const resource of resources){
          const c={count:0};counts.push(c);
          resource.addEventListener('dispose',()=>{
            c.count++;if(counts.every(c=>c.count>=1))allDisposed();
          });
        }
        decoded();await hold;return result;
      };
      try{
        const pending=h.load();
        await Promise.race([ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('Actual decode interception missing')),15000))]);
        if(mode==='cancel')h.dispose();
        const state=await Promise.race([pending,new Promise((_,reject)=>setTimeout(()=>reject(Error('Cancellation did not settle')),6000))]);
        release();
        await Promise.race([cleanup,new Promise((_,reject)=>setTimeout(()=>reject(Error('Late cleanup missing')),5000))]);
        return {mode,status:state.status,error:state.error,resources:counts.length,
          once:counts.every(c=>c.count===1),attached:!!h.trial.group.parent,
          showing:h.trial.state.showing};
      }finally{release();proto.parseAsync=original;}
    },mode);
    report.cases.push(result);
    assert.equal(result.status,mode==='cancel'?'disposed':'fallback');
    if(mode==='timeout')assert.equal(result.error,'Canopy timeout');
    assert(result.resources>10&&result.once&&!result.attached&&!result.showing);
    report.checks.push(`real decode held past ${mode}, all late resources disposed once, no scene attachment`);
  }
  report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{
  writeFileSync(resolve(out,'late-decode.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));
  const guard=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);
  try{await browser.close();}finally{clearTimeout(guard);}
}
