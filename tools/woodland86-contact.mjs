import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {launch} from './woodlanddepth71-browser.mjs';
const out=resolve(process.argv[2]),fixed=process.argv.includes('--fixed');mkdirSync(out,{recursive:true});
const report={fixed,checks:[],cases:[],errors:[],mode:'actual game CPU SwiftShader; exact trunk, independent THREE triangle distance'};
const save=()=>writeFileSync(resolve(out,'contact.json'),JSON.stringify(report,null,2));
const browser=await launch();
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 page.on('pageerror',e=>report.errors.push(e.message));
 await page.setRequestInterception(true);page.on('request',r=>r.url().includes('/@vite/client')?
  void r.respond({status:200,contentType:'application/javascript',body:'export const createHotContext=()=>({on(){},accept(){},dispose(){}});'}):void r.continue());
 await page.goto('http://127.0.0.1:5351/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__canopy64',{timeout:90000,polling:100});
 report.asset=await page.evaluate(async fixed=>{
  const h=__canopy64,g=h.game,s=await h.load(fixed?{woodland86:true}:{woodland85:true});if(s.status!=='loaded')throw Error(s.error);
  h.trial.show(true);
  const T=g.__three.THREE;
  let trunk;h.trial.group.updateMatrixWorld(true);h.trial.group.traverse(o=>{if(o.material?.name==='island_tree_01')trunk=o;});
  if(!trunk)throw Error('Actual trunk missing');
  const p=trunk.geometry.attributes.position,idx=trunk.geometry.index,triangles=[];
  for(let i=0;i<idx.count;i+=3)triangles.push(new T.Triangle(...[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(p,idx.getX(i+j)).applyMatrix4(trunk.matrixWorld))));
  const q=new T.Vector3(),f=g.__dragon.instance.flight;
  window.proof86={triangles,trunk,samples:[],ground:g.__ground(14,607),
   sample:()=>{let distance=Infinity;for(const t of triangles)distance=Math.min(distance,t.closestPointToPoint(f.position,q).distanceTo(f.position));
    return {position:f.position.toArray(),distance,bodySphereMargin:distance-g.__world.collision.radius,envelope:{...g.__world.collision.lastEnvelope}};}};
  return {state:s,collisionTriangles:g.__world.collision.triCount,trunkTriangles:triangles.length};
 },fixed);
 for(const name of (fixed?['fast','grazing','embedded','foliage-pass']:['fast','embedded'])){
  const item={name,frames:[]};report.cases.push(item);
  await page.evaluate(name=>{
   const g=__canopy64.game,f=g.__dragon.instance.flight,P=proof86;
   g.__pause(true);for(const k of ['w','s','a','d','shift'])g.__key(k,false);
   const x=14+(name==='grazing'?3:name==='foliage-pass'?8:0),z=607+(name==='embedded'?0:10);
   f.arrive(new g.__three.THREE.Vector3(x,P.ground+(name==='embedded'?1.5:4.8),z),Math.PI);
   f.speed=34;f.pitch=0;f.targetAlt=f.position.y;g.__dragon.instance.repose(0);g.__key('shift',true);
   P.samples=[];const c=g.__world.collision,protect=c.protectObject;
   c.protectObject=(...args)=>{const r=protect(...args);c.lastEnvelope=r;P.samples.push(P.sample());return r;};
   P.unhook=()=>{c.protectObject=protect;};
  },name);
  for(let i=0;i<4;i++){
   const result=await page.evaluate(i=>{
    const g=__canopy64.game,P=proof86;
    if(i){g.__pause(false);g.__advanceFrame(.25);g.__pause(true);}
    g.__cam([31,P.ground+12,629],[14,P.ground+3,607]);g.__three.renderer.getContext().finish();
    return {png:g.__three.renderer.domElement.toDataURL('image/png'),sample:P.sample()};
   },i);
   const b=Buffer.from(result.png.split(',')[1],'base64'),file=resolve(out,`${name}-${i}.png`);delete result.png;writeFileSync(file,b);
   item.frames.push({i,file,sha256:createHash('sha256').update(b).digest('hex'),...result});save();
  }
  item.samples=await page.evaluate(()=>{proof86.unhook();return proof86.samples;});
  item.minimumMargin=Math.min(...item.samples.map(s=>s.bodySphereMargin));save();
 }
 if(fixed){
  for(const c of report.cases)assert(c.samples.every(s=>s.bodySphereMargin>=-1e-6),c.name+': independently measured body sphere must clear exact trunk');
  report.checks.push('all post-step body spheres nonpenetrating by independent triangle distance');
 }else{
  assert(report.cases.some(c=>c.frames.some(f=>f.sample.bodySphereMargin<-.2)||c.minimumMargin<-.2),'actual failing trunk contact required');
  report.checks.push('real visible trunk without collider permits body overlap, failing premise reproduced');
 }
 assert.equal(report.errors.length,0);report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{save();console.log(JSON.stringify({pass:report.pass,checks:report.checks,error:report.error,cases:report.cases.map(c=>({name:c.name,minimumMargin:c.minimumMargin}))}));const timer=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);try{await browser.close();}finally{clearTimeout(timer);}}
