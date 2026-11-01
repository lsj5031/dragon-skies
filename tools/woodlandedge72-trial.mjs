// Lifecycle-only continuation: matched game-canvas pairs already exist.
// One public action per task, with its original render drained before the next.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch} from './woodlanddepth71-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const report={checks:[],phases:[],errors:[],mode:'Real native assets; original public inspection actions; no captures or deadline changes'};
const save=()=>writeFileSync(resolve(out,'candidate.json'),JSON.stringify(report,null,2));
const check=(name,ok)=>{assert(ok,name);report.checks.push(name);save();};
const browser=await launch();
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 await page.setRequestInterception(true);const requests=[];
 page.on('request',r=>{requests.push(r.url());r.url().includes('/@vite/client')?
  void r.respond({status:200,contentType:'application/javascript',body:'export const createHotContext=()=>({on(){},accept(){},dispose(){}});'}):void r.continue();});
 page.on('pageerror',e=>{report.errors.push(e.message);save();});
 await page.goto('http://127.0.0.1:5349/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__canopy64',{timeout:90000,polling:100});
 async function phase(name,fn){
  const row={name,start:new Date().toISOString()};report.phases.push(row);save();
  const start=performance.now(),value=await page.evaluate(fn);
  row.elapsedMs=performance.now()-start;row.end=new Date().toISOString();save();console.log(name,row.elapsedMs);
  return value;
 }
 check('default OFF makes no acquired forest/ground request',!requests.some(u=>/\/canopysource64\/fir|\/forestasset63\/|\/ground-trial\/|\/woodlandlod69\//.test(u)));
 await phase('record original identities and decoded textures',()=>{
  const g=__canopy64.game,forest=g.__world.map.group.getObjectByName('forest'),terrain=g.__world.map.terrain;
  window.proof72={material:terrain.material,matrix:JSON.stringify(Array.from(forest.instanceMatrix.array)),
   surface:terrain.geometry.uuid,collision:g.__world.collision.triCount,textures:[]};
  proof72.restored=()=>terrain.material===proof72.material&&JSON.stringify(Array.from(forest.instanceMatrix.array))===proof72.matrix;
  const renderer=g.__three.renderer,render=renderer.render;
  proof72.renderTimings=[];
  renderer.render=function(...args){const start=performance.now();try{return render.apply(this,args);}finally{proof72.renderTimings.push(performance.now()-start);}};
  proof72.drain=()=>{const context=renderer.getContext();if(context.isContextLost())throw Error('Unexpected actual WebGL context loss');const start=performance.now();context.finish();return performance.now()-start;};
  const proto=g.__canopy64TextureLoader.prototype,load=proto.loadAsync;
  proto.loadAsync=async function(...args){const t=await load.apply(this,args);proof72.textures.push(t);return t;};
 });
 report.asset=await phase('load candidate72 OFF',()=>__canopy64.load({woodland72:true}));
 check('loads OFF with eight intact author trees and 48 native ferns',report.asset.status==='loaded'&&!report.asset.showing&&report.asset.placements.filter(p=>p.kind.includes('fir')).length===8&&report.asset.woodland67.plants===48);
 report.accounting=await phase('count actual assets and arm disposal observers',()=>{
  const h=__canopy64,g=h.game,t=h.trial,p=proof72,resources=new Set(),twig=[];
  p.trial=t;p.counts=[];
  t.group.traverse(o=>{
   if(o.isInstancedMesh)resources.add(o);if(o.geometry)resources.add(o.geometry);
   if(o.material?.name==='fir_tree_01_twig')twig.push(o.material.alphaHash&&o.material.depthWrite&&o.material.alphaTest===0);
   for(const m of [o.material].flat().filter(Boolean)){resources.add(m);for(const v of Object.values(m))if(v?.isTexture)resources.add(v);}
  });
  // Borrowed terrain material belongs to this trial, not the original game.
  for(const texture of p.textures)resources.add(texture);
  p.resources=resources;p.observe=r=>{if(p.observed?.has(r))return;p.observed??=new Set();p.observed.add(r);const c={n:0};p.counts.push(c);r.addEventListener('dispose',()=>c.n++);};
  for(const r of resources)p.observe(r);
  return {offExact:p.restored(),triangles:t.state.triangles,decodedMaps:p.textures.length,twig,
   batches:t.group.children.filter(o=>o.isInstancedMesh).map(b=>({count:b.count,maps:!!(b.material.map&&b.material.normalMap&&b.material.roughnessMap),matrixBytes:b.instanceMatrix.array.byteLength}))};
 });
 check('actual four native LOD2 batches each contain exactly forty trees',report.accounting.batches.length===4&&report.accounting.batches.every(b=>b.count===40&&b.maps&&b.matrixBytes===2560)&&report.accounting.triangles===3299576);
 check('all eight near and one background exact source-alpha/depth materials retained',report.accounting.twig.length===9&&report.accounting.twig.every(Boolean));
 check('load OFF restores original material and every forest matrix',report.accounting.offExact);
 report.show=await phase('public show: exactly one render then drain',()=>{
  const start=performance.now();__canopy64.show(true);const actionMs=performance.now()-start,p=proof72;
  p.observe(__canopy64.game.__world.map.terrain.material);
  return {actionMs,drainMs:p.drain(),renderMs:p.renderTimings.at(-1),visible:__canopy64.trial.state.status==='loaded'&&__canopy64.game.__world.map.terrain.material.name==='woodland67-continuous-grass-litter'};
 });
 check('visible borrowed ground material',report.show.visible);
 check('hide restores exact original scene',await phase('public hide: one render then drain',()=>{__canopy64.show(false);proof72.drain();return proof72.restored();}));
 await phase('public reshow: one render then drain',()=>{__canopy64.show(true);return proof72.drain();});
 check('reshow remains loaded with healthy actual WebGL context',await page.evaluate(()=>__canopy64.trial.state.status==='loaded'&&__canopy64.trial.state.showing&&!__canopy64.game.__three.renderer.getContext().isContextLost()));
 report.disposal=await phase('first public dispose: one render then drain',()=>{
  __canopy64.dispose();const drainMs=proof72.drain();
  return {drainMs,restored:proof72.restored(),removed:!proof72.trial.group.parent,once:proof72.counts.every(c=>c.n===1),resources:proof72.counts.length};
 });
 await phase('second public dispose: one render then drain',()=>{__canopy64.dispose();return proof72.drain();});
 check('dispose is idempotent, removes group and restores exact scene',report.disposal.restored&&report.disposal.removed&&await page.evaluate(()=>proof72.restored()&&proof72.counts.every(c=>c.n===1)));
 check('real decoded alpha and all six grass/litter PBR textures dispose exactly once',report.accounting.decodedMaps===7&&report.disposal.once);
 await phase('fresh context-test load OFF',()=>__canopy64.load({woodland72:true}));
 await phase('context-test public show then drain',()=>{__canopy64.show(true);return proof72.drain();});
 check('context loss disposes and restores original scene',await phase('dispatch real context-loss event',()=>{
  const h=__canopy64;h.game.__three.renderer.domElement.dispatchEvent(new Event('webglcontextlost'));
  return h.trial.state.status==='disposed'&&proof72.restored();
 }));
 check('cancel pending load restores original scene',await phase('cancel pending real load',async()=>{
  const h=__canopy64,pending=h.load({woodland72:true});h.dispose();await pending;
  return h.trial.state.status==='disposed'&&proof72.restored();
 }));
 check('collision and terrain geometry identities unchanged',await page.evaluate(()=>{
  const g=__canopy64.game;return g.__world.collision.triCount===proof72.collision&&g.__world.map.terrain.geometry.uuid===proof72.surface;
 }));
 check('no uncaught page errors',report.errors.length===0);report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{
 save();console.log(JSON.stringify({pass:report.pass,checks:report.checks,error:report.error}));
 const guard=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);
 try{await browser.close();}finally{clearTimeout(guard);}
}
