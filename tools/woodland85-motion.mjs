import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {launch} from './woodlanddepth71-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const report={checks:[],frames:[],errors:[],mode:'actual resumed game simulation; three source/84/85 frames at each ordered orbit; CPU SwiftShader, not FPS'};
const hash=b=>createHash('sha256').update(b).digest('hex');
const save=()=>writeFileSync(resolve(out,'motion.json'),JSON.stringify(report,null,2));
const browser=await launch();
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 page.on('pageerror',e=>report.errors.push(e.message));
 await page.setRequestInterception(true);page.on('request',r=>r.url().includes('/@vite/client')?
  void r.respond({status:200,contentType:'application/javascript',body:'export const createHotContext=()=>({on(){},accept(){},dispose(){}});'}):void r.continue());
 await page.goto('http://127.0.0.1:5351/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__canopy64',{timeout:90000,polling:100});
 report.site=await page.evaluate(async()=>{
  const h=__canopy64,g=h.game,s=await h.load({woodland85:true});if(s.status!=='loaded')throw Error(s.error);
  h.trial.show(true);g.__setTime(0);
  const THREE=await import('/node_modules/three/build/three.module.js');
  const wrapper=h.trial.group.children.find(o=>o.children.some(c=>c.name==='IslandTree85-original-leaves'));
  const box=new THREE.Box3().setFromObject(wrapper);
  const roots=[...s.woodland74.actors.map(a=>[a.native[12],a.native[14]]),...s.placements.filter(p=>p.kind.includes('fir')).map(p=>[p.x,p.z])];
  let rocks=0;g.__world.map.coast?.group.traverse(o=>{if(o.isMesh&&new THREE.Box3().setFromObject(o).intersectsBox(box))rocks++;});
  return {position:[14,607],bounds:[box.min.toArray(),box.max.toArray()],
   nearestBaselineRoot:Math.min(...roots.map(([x,z])=>Math.hypot(x-14,z-607))),rockAABBOverlaps:rocks,
   heroBoxIntersects:box.intersectsBox(new THREE.Box3().setFromObject(g.__dragon.instance.group)),
   collision:g.__world.collision.triCount,colliderMismatchReleaseBlocker:true,asset:s.woodland85};
 });
 assert(!report.site.heroBoxIntersects);assert.equal(report.site.rockAABBOverlaps,0);assert(report.site.nearestBaselineRoot>3);
 report.checks.push('site excludes hero/rocks and is separate from all208baseline roots');
 for(let i=0;i<3;i++){
  await page.evaluate(()=>{const g=__canopy64.game;g.__pause(false);g.__advanceFrame(.1);g.__pause(true);});
  let baseline;
  for(const variant of ['source','84','85']){
   const f=await page.evaluate(async({i,variant})=>{
    const h=__canopy64,g=h.game,s=await h.load(variant==='84'?{woodland84:true}:{woodland85:true,original85:variant==='source'});
    if(s.status!=='loaded')throw Error(s.error);h.trial.show(true);
    const y=g.__ground(14,607),cameras=[[48,30,648],[36,28,650],[23,27,651]];
    g.__cam(cameras[i],[27,y+6,608]);const r=g.__three.renderer;r.getContext().finish();
    const d=g.__dragon.instance,c=g.__three.camera;
    return {png:r.domElement.toDataURL('image/png'),render:{...r.info.render},memory:{...r.info.memory},
     state:{camera:[c.position.toArray(),c.quaternion.toArray(),c.projectionMatrix.toArray()],
      flight:d.flight.position.toArray(),hero:[d.group.position.toArray(),d.group.quaternion.toArray()],
      body:Array.from(d.bodyMesh.geometry.attributes.position.array),
      lights:g.__three.scene.children.filter(o=>o.isLight).map(o=>[o.type,o.position.toArray(),o.color.toArray(),o.intensity]),
      collision:g.__world.collision.triCount,terrain:g.__world.map.terrain.geometry.uuid}};
   },{i,variant});
   const b=Buffer.from(f.png.split(',')[1],'base64');delete f.png;
   f.state.body=hash(JSON.stringify(f.state.body));
   assert.equal(f.state.collision,report.site.collision);assert(f.state.flight.every(Number.isFinite));
   if(variant==='source')baseline=f.state;else assert.deepEqual(f.state,baseline);
   const file=resolve(out,`orbit-${i}-${variant}.png`);writeFileSync(file,b);
   report.frames.push({i,variant,file,sha256:hash(b),...f});save();
  }
  report.checks.push('same actual resumed flight/body/camera/lights/collision/terrain source84/85 step'+i);save();
 }
 assert.notDeepEqual(report.frames[0].state.flight,report.frames.at(-1).state.flight);
 assert.equal(report.errors.length,0);report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{save();console.log(JSON.stringify({pass:report.pass,checks:report.checks,error:report.error}));const timer=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);try{await browser.close();}finally{clearTimeout(timer);}}
