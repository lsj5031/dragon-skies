import puppeteer from 'puppeteer-core';
import {mkdirSync, writeFileSync, readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const out=process.argv[2];
assert(out?.startsWith('/'));
mkdirSync(out,{recursive:true});
const report={routes:[],errors:[],captures:[]};
const browser=await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--enable-gpu','--use-angle=metal','--mute-audio'],protocolTimeout:120000});
try {
 const page=await browser.newPage();
 await page.setViewport({width:1280,height:760,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 if(process.env.BASELINE){
  await page.setRequestInterception(true);
  page.on('request',async r=>{
   if(new URL(r.url()).pathname==='/src/world/collision.js'){
    const served=await(await fetch(r.url())).text();
    const original=readFileSync(process.env.BASELINE,'utf8');
    await r.respond({status:200,contentType:'application/javascript',body:original.replace(/^import .*;$/m,served.split('\n')[0])});
   }else await r.continue();
  });
 }
 page.on('pageerror',e=>report.errors.push(e.message));
 await page.goto('http://127.0.0.1:5197/?q=high',{waitUntil:'networkidle0'});
 await page.waitForFunction('window.__ready',{polling:100});
 await page.evaluate(async()=>{__pause(true);await __world.collision.assetsReady;await __renderingReadyPromise;});
 const client=await page.createCDPSession();
 await client.send('HeapProfiler.collectGarbage');
 report.heap=await client.send('Runtime.getHeapUsage');
 report.source=await page.evaluate(()=>({triangles:__world.collision.triCount,status:__world.map.coast.state.status}));
 await page.evaluate(()=>{
  window.costEvents=[];
  for(const method of ['resolve','protectObject','clipCamera']){
   const original=__world.collision[method];
   __world.collision[method]=(...args)=>{
    const t=performance.now(),r=original(...args);
    if(method!=='resolve'||args[0]===__dragon.instance.flight)
     costEvents.push({method,ms:performance.now()-t,...(method==='protectObject'?r:{contact:!!r})});
    return r;
   };
  }
 });
 await client.send('Profiler.enable');
 await client.send('Profiler.start');
 for(const route of ['boulder','flat','slope']){
  await page.evaluate(route=>{
   window.costEvents=[];
   if(route==='boulder'){
    const f=__dragon.instance.flight;f.arrive(new __three.THREE.Vector3(60,23,624),Math.PI);
    __teleport(60,23,624,Math.PI);__key('w',true);
   }else{
    // Survey the actual rendered terrain for low and appreciable slopes.
    const m=__world.map.terrain,p=m.geometry.attributes.position,ix=m.geometry.index,T=__three.THREE;
    let site;
    for(let i=0;i<ix.count;i+=3){
     const [a,b,c]=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(p,ix.getX(i+j)).applyMatrix4(m.matrixWorld));
     const q=a.clone().add(b).add(c).multiplyScalar(1/3),n=new T.Triangle(a,b,c).getNormal(new T.Vector3());
     const slope=Math.hypot(n.x,n.z)/Math.abs(n.y);
     if(q.y>2&&q.y<20&&Math.abs(q.x)>180&&q.z<450&&q.z> -300&&(route==='flat'?slope<.015:slope>.17&&slope<.19)){site=q;break;}
    }
    if(!site)throw Error('no rendered landing site');
    __key('w',false);__teleport(site.x,site.y+4,site.z,0);
    const d=__dragon.instance,f=d.flight;f.speed=0;f.pitch=f.roll=0;f._snapshot();f.perch();d._supportBlend=0;
    window.costSite=site.toArray();
   }
  },route);
  const samples=[];
  const count=route==='boulder'?24:12;
  for(let i=0;i<count;i++){
   samples.push(await page.evaluate(route=>{
    if(route==='boulder')__setTime(__setTime(0)+.25);
    else {const d=__dragon.instance,c=__world.collision;for(let i=0;i<30;i++){c.beginStep(d.flight);d.update(1/120);c.lastEnvelope=c.protectObject(d.group,d.flight);}}
    const d=__dragon.instance,c=__world.collision,f=d.flight;
    return {position:f.position.toArray(),perched:f.perched,inside:c.insideAbove(f.position),envelope:c.lastEnvelope};
   },route));
  }
  const data=await page.evaluate(()=>({events:costEvents,site:window.costSite}));
  report.routes.push({route,samples,...data});
  await page.evaluate(route=>{
   const p=__dragon.instance.flight.position;
   if(route==='boulder')__cam([150,54,700],[62,18,582]);
   else __cam([p.x+10,p.y+1.8,p.z+5],[p.x,p.y,p.z]);
  },route);
  const meta=await page.evaluate(()=>({time:__setTime(0),position:__dragon.state.position.toArray(),camera:__three.camera.position.toArray(),quaternion:__three.camera.quaternion.toArray(),fov:__three.camera.fov}));
  const path=out+'/'+route+'.png';await page.screenshot({path});
  report.captures.push({route,path,meta,sha256:createHash('sha256').update(readFileSync(path)).digest('hex')});
  writeFileSync(out+'/report.json',JSON.stringify(report,null,2));
 }
 const {profile}=await client.send('Profiler.stop');
 writeFileSync(out+'/cpu.cpuprofile',JSON.stringify(profile));
 for(const r of report.routes){
  r.summary={};
  for(const method of ['resolve','protectObject','clipCamera']){
   const values=r.events.filter(e=>e.method===method).map(e=>e.ms).sort((a,b)=>a-b);
   r.summary[method]={n:values.length,mean:values.reduce((a,b)=>a+b,0)/values.length,p95:values[Math.floor(values.length*.95)],max:values.at(-1)};
  }
 }
 assert.equal(report.source.status,'loaded');
 assert.deepEqual(report.errors,[]);
 console.log(JSON.stringify(report.routes.map(r=>({route:r.route,summary:r.summary}))));
}catch(e){report.failure=e.stack;process.exitCode=1;console.error(e);}
finally{writeFileSync(out+'/report.json',JSON.stringify(report,null,2));await browser.close();}
