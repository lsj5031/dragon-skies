import {spawn} from 'node:child_process';
import puppeteer from 'puppeteer-core';
const A='/Users/liu/Code/wingsoffire-cg-cglook-20261106';
const s=spawn('node',[A+'/tools/look-server.mjs'],{stdio:['ignore','pipe','inherit'],env:{...process.env,LOOK_PORT:'5390'}});
await new Promise((res,rej)=>{const t=setTimeout(()=>rej(Error('server timeout')),90000);
  s.stdout.on('data',d=>{if(String(d).includes('"port"')){clearTimeout(t);res();}});});
const b=await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,
  args:['--enable-gpu','--use-angle=metal','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--window-size=1600,900'],protocolTimeout:120000});
const p=await b.newPage(); await p.setViewport({width:1600,height:900});
p.on('pageerror',e=>console.log('PAGEERROR',e.message));
await p.goto('http://127.0.0.1:5390/?q=high',{waitUntil:'domcontentloaded',timeout:120000});
await p.waitForFunction('window.__ready===true',{timeout:120000});
await p.evaluate(()=>window.__setTime(8));
console.log(JSON.stringify(await p.evaluate(()=>{
  const r=window.__three.renderer, scene=window.__three.scene;
  const sun=scene.children.find(o=>o.isDirectionalLight);
  let cast=0,recv=0,meshes=0;
  scene.traverse(o=>{if(o.isMesh){meshes++;if(o.castShadow)cast++;if(o.receiveShadow)recv++;}});
  const d=window.__dragon;
  return {toneMapping:r.toneMapping,exposure:r.toneMappingExposure,shadows:r.shadowMap.enabled,type:r.shadowMap.type,
    sunCast:!!sun?.castShadow,sunMap:sun?.shadow?.mapSize?.toArray?.(),
    meshes,cast,recv,
    dragonVisible:d?.group?.visible,displayState:!!d?.instance?._displayState,
    dragonPos:d?.state?.position.toArray().map(v=>+v.toFixed(1)),
    groupPos:d?.group?.position.toArray().map(v=>+v.toFixed(1)),
    calls:r.info.render.calls,tris:r.info.render.triangles};
}),null,1));
await b.close(); s.kill('SIGTERM');
