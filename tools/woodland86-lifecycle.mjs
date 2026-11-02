import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch} from './woodlanddepth71-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const report={checks:[],errors:[],cases:[]},save=()=>writeFileSync(resolve(out,'lifecycle.json'),JSON.stringify(report,null,2));
const browser=await launch();
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 page.on('pageerror',e=>report.errors.push(e.message));let mode='none';const requests=[];
 await page.setRequestInterception(true);
 page.on('request',r=>{
  requests.push(r.url());
  if(r.url().includes('/@vite/client'))return void r.respond({status:200,contentType:'application/javascript',body:'export const createHotContext=()=>({on(){},accept(){},dispose(){}});'});
  if(r.url().includes('/woodland85/island_tree_original_leaves.glb')){
   if(mode==='http')return void r.respond({status:404,body:'missing'});
   if(mode==='decode')return void r.respond({status:200,body:'invalid'});
   if(mode==='hold')return;
  }
  void r.continue();
 });
 await page.goto('http://127.0.0.1:5351/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__canopy64',{timeout:90000,polling:100});
 assert(!requests.some(u=>u.includes('/woodland85/')));report.checks.push('default OFF no island asset request');
 report.owner=await page.evaluate(async()=>{
  const h=__canopy64,g=h.game,c=g.__world.collision,T=g.__three.THREE;
  const count=c.triCount,resolve=c.resolve,protect=c.protectObject,terrain=g.__world.map.terrain;
  const geometry=terrain.geometry,material=terrain.material,forest=g.__world.map.group.getObjectByName('forest');
  const matrices=JSON.stringify(Array.from(forest.instanceMatrix.array));
  window.owner86={count,resolve,protect,c,geometry,material,matrices};
  owner86.exact=()=>c.triCount===count&&c.resolve===resolve&&c.protectObject===protect&&terrain.geometry===geometry;
  const s=await h.load({woodland86:true});if(s.status!=='loaded')throw Error(s.error);
  if(!owner86.exact()||s.woodland86.active)throw Error('Load OFF registered collision');
  h.show(true);const added=c.triCount-count;
  if(added!==34787||!s.woodland86.active||g.__dragon.instance.flight.collision!==c)throw Error('Exact trunk not shared by flight');
  h.show(true);if(s.woodland86.registrations!==1||c.triCount!==count+added)throw Error('Duplicate registration');
  let leafPoint,trunkMax=-Infinity;
  h.trial.group.updateMatrixWorld(true);
  h.trial.group.traverse(o=>{if(o.material?.name==='island_tree_01'){const b=new T.Box3().setFromObject(o);trunkMax=b.max.y;}});
  h.trial.group.traverse(o=>{
   if(o.material?.name!=='island_tree_01_leaves')return;
   const p=o.geometry.attributes.position,v=new T.Vector3();
   for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(v.y>trunkMax+.3){leafPoint=v.clone();break;}}
  });
  if(!leafPoint||c.nearest(leafPoint,.02)>=0)throw Error('Thin foliage became solid');
  h.show(false);if(!owner86.exact())throw Error('Hide failed to restore descriptors');
  h.show(true);if(s.woodland86.registrations!==2||c.triCount!==count+added)throw Error('Reshow duplicated');
  h.dispose();h.dispose();
  if(!owner86.exact()||s.disposals!==1||s.woodland86.active||s.woodland86.removals!==2)throw Error('Dispose leaked collider');
  if(terrain.material!==material||JSON.stringify(Array.from(forest.instanceMatrix.array))!==matrices)throw Error('Baseline scene not restored');
  const second=await h.load({woodland86:true});h.show(true);
  g.__three.renderer.domElement.dispatchEvent(new Event('webglcontextlost'));
  if(second.status!=='disposed'||!owner86.exact())throw Error('Context loss leaked owner');
  return {baseTriangles:count,addedTriangles:added,totalTriangles:count+added,thinLeafPassagePoint:leafPoint.toArray(),collisionObjectIdentity:true,exactDescriptorRestore:true};
 });
 report.checks.push('load OFF has zero registered collider','exact34787root triangles share flight/camera collision identity',
  'repeat show has no duplicate','thin leaf vertex remains passable','hide and reshow restore/re-register once',
  'idempotent dispose/unload restores original collision descriptors and scene','context loss removes collider');
 for(const kind of ['http','decode','hold']){
  mode=kind;const start=Date.now();
  const r=await page.evaluate(async()=>{const h=__canopy64,s=await h.load({woodland86:true});return {status:s.status,error:s.error,exact:owner86.exact(),attached:!!h.trial.group.parent,active:s.woodland86?.active??false};});
  const elapsedMs=Date.now()-start;assert.equal(r.status,'fallback');assert(r.exact&&!r.attached&&!r.active);
  if(kind==='hold')assert(elapsedMs>=4800&&elapsedMs<=6500);
  report.cases.push({kind,elapsedMs,...r});report.checks.push(kind+' failure adds no collider and restores original index');save();
 }
 const cancelled=await page.evaluate(async()=>{const h=__canopy64,p=h.load({woodland86:true});h.dispose();await p;return h.trial.state.status==='disposed'&&owner86.exact();});
 assert(cancelled);report.checks.push('cancel pending decode/load adds none');
 assert.equal(report.errors.length,0);report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{save();console.log(JSON.stringify(report));const t=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);try{await browser.close();}finally{clearTimeout(t);}}
