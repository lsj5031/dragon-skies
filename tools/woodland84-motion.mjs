import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {launch} from './woodlanddepth71-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const report={checks:[],frames:[],errors:[],mode:'ordered genuine game advance and camera orbit, not FPS'};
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
  const h=__canopy64,g=h.game,s=await h.load({woodland84:true});if(s.status!=='loaded')throw Error(s.error);
  h.trial.show(true);const THREE=await import('/node_modules/three/build/three.module.js');
  const wrapper=h.trial.group.children.find(o=>o.children.some(c=>c.name==='IslandTree84-realtime'));
  const box=new THREE.Box3().setFromObject(wrapper),p=[14,607];
  const roots=[...s.woodland74.actors.map(a=>[a.native[12],a.native[14]]),...s.placements.filter(p=>p.kind.includes('fir')).map(p=>[p.x,p.z])];
  const near=Math.min(...roots.map(([x,z])=>Math.hypot(x-p[0],z-p[1])));
  let rockOverlaps=0;g.__world.map.coast?.group.traverse(o=>{if(o.isMesh&&new THREE.Box3().setFromObject(o).intersectsBox(box))rockOverlaps++;});
  const heroBox=new THREE.Box3().setFromObject(g.__dragon.instance.group);
  return {position:p,bounds:[box.min.toArray(),box.max.toArray()],nearestBaselineRoot:near,rockAABBOverlaps:rockOverlaps,
   heroBoxDistance:box.distanceToPoint(heroBox.getCenter(new THREE.Vector3())),heroBoxIntersects:box.intersectsBox(heroBox),
   corridor:'local demonstration near x38; exact sampled flight positions recorded below; tree center x14,24m lateral separation',
   collision:g.__world.collision.triCount,colliderMismatchReleaseBlocker:true,asset:s.woodland84};
 });
 assert(!report.site.heroBoxIntersects);assert.equal(report.site.rockAABBOverlaps,0);assert(report.site.nearestBaselineRoot>3);
 report.checks.push('new tree does not intersect current hero/rock bounds and retains baseline root separation');
 for(let i=0;i<3;i++){
  const frame=await page.evaluate(i=>{
   const h=__canopy64,g=h.game;g.__pause(false);
   g.__advanceFrame(.1);
   g.__pause(true);
   const y=g.__ground(14,607),positions=[[48,30,648],[36,28,650],[23,27,651],[12,27,649]];
   g.__cam(positions[i],[27,y+6,608]);g.__three.renderer.getContext().finish();
   return {png:g.__three.renderer.domElement.toDataURL('image/png'),camera:g.__three.camera.position.toArray(),
    hero:g.__dragon.instance.group.position.toArray(),flight:g.__dragon.instance.flight.position.toArray(),
    collision:g.__world.collision.triCount,render:{...g.__three.renderer.info.render},memory:{...g.__three.renderer.info.memory}};
  },i);
  const bytes=Buffer.from(frame.png.split(',')[1],'base64');delete frame.png;
  const file=resolve(out,'orbit-'+i+'.png');writeFileSync(file,bytes);
  frame.sha256=createHash('sha256').update(bytes).digest('hex');report.frames.push({i,file,...frame});save();
  assert.equal(frame.collision,report.site.collision);assert(frame.flight.every(Number.isFinite));
 }
 assert.notDeepEqual(report.frames[0].flight,report.frames.at(-1).flight);
 report.checks.push('three ordered actual simulation/orbit views, original collision count, finite moving dragon');
 assert.equal(report.errors.length,0);report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{save();console.log(JSON.stringify(report));const timer=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);try{await browser.close();}finally{clearTimeout(timer);}}
