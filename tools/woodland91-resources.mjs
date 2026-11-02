import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch} from './woodlanddepth71-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});const browser=await launch();
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 await page.setRequestInterception(true);
 page.on('request',r=>r.url().includes('/@vite/client')?void r.respond({status:200,contentType:'application/javascript',body:'export const createHotContext=()=>({on(){},accept(){},dispose(){}});'}):void r.continue());
 await page.goto('http://127.0.0.1:5351/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__canopy64',{timeout:90000,polling:100});
 const report=await page.evaluate(async()=>{
  const h=__canopy64,g=h.game,r=g.__three.renderer,gl=r.getContext(),live=new Map(),labels=new Map();let id=0;
  const create=gl.createTexture.bind(gl),del=gl.deleteTexture.bind(gl);
  gl.createTexture=()=>{const t=create();live.set(t,++id);return t;};
  gl.deleteTexture=t=>{live.delete(t);return del(t);};
  const label=(t,name)=>{if(t?.isTexture){const raw=r.properties.get(t).__webglTexture;if(raw)labels.set(raw,name+':'+t.uuid+':'+t.image?.width);}};
  const frames=[];
  for(const variant of [90,91,90]){
   const s=await h.load({['woodland'+variant]:true});if(s.status!=='loaded')throw Error(s.error);
   h.show(true);g.__cam();gl.finish();
   g.__three.scene.traverse(o=>{for(const m of [o.material].flat().filter(Boolean)){
    for(const [key,t] of Object.entries(m))label(t,m.name+':'+key);
    for(const [key,u] of Object.entries(r.properties.get(m).uniforms??{}))label(u?.value,m.name+':uniform:'+key);
   }});
   frames.push({variant,memory:{...r.info.memory},live:[...live].map(([raw,n])=>({id:n,label:labels.get(raw)??'unlabelled'}))});
  }
  h.dispose();g.__cam();gl.finish();
  return {frames,afterDispose:{...r.info.memory},liveAfterDispose:[...live].map(([raw,n])=>({id:n,label:labels.get(raw)??'unlabelled'}))};
 });
 report.pass=report.liveAfterDispose.length===0&&report.frames[0].memory.textures===report.frames[2].memory.textures;
 writeFileSync(resolve(out,'resources.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
 if(!report.pass)throw Error('Authored litter left GPU textures after disposal');
}finally{await browser.close();}
