import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch} from './woodlanddepth71-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const report={checks:[],errors:[],cases:[]};
const save=()=>writeFileSync(resolve(out,'lifecycle.json'),JSON.stringify(report,null,2));
const browser=await launch();
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 page.on('pageerror',e=>report.errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error'&&m.text().includes('THREE.WebGLProgram'))report.errors.push(m.text());});
 let fault='none';const requests=[];
 await page.setRequestInterception(true);
 page.on('request',r=>{
  requests.push(r.url());
  if(r.url().includes('/@vite/client'))return void r.respond({status:200,contentType:'application/javascript',body:'export const createHotContext=()=>({on(){},accept(){},dispose(){}});'});
  if(r.url().includes('/ground-trial/grass_path_2/')){
   if(fault==='http')return void r.respond({status:404,body:'missing'});
   if(fault==='decode')return void r.respond({status:200,body:'invalid'});
   if(fault==='hold')return;
  }
  void r.continue();
 });
 await page.goto('http://127.0.0.1:5351/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__canopy64',{timeout:90000,polling:100});
 assert(!requests.some(u=>u.includes('/ground-trial/')||u.includes('/woodland87/')));
 report.checks.push('default OFF requests no grove ground or rejected87 source');
 report.owner=await page.evaluate(async()=>{
  const h=__canopy64,g=h.game,{renderer:r,scene}=g.__three,t=g.__world.map.terrain,c=g.__world.collision;
  await c.assetsReady;
  const sun=scene.children.find(o=>o.isDirectionalLight),original=t.material,geometry=t.geometry;
  const collision=[c,c.resolve,c.protectObject,c.nearest,c.triCount],camera=g.__three.camera;
  const light=JSON.stringify([sun.position.toArray(),sun.target.position.toArray(),sun.color.toArray(),sun.intensity]);
  const shadowOn=r.shadowMap.enabled,shadowSize=sun.shadow.mapSize.toArray(),cast=t.castShadow,receive=t.receiveShadow;
  const originalMatrices=Array.from(g.__world.map.group.getObjectByName('forest').instanceMatrix.array);
  const signature=()=>{const list=[];h.trial.group.traverse(o=>{if(o.isInstancedMesh)list.push([o.name,o.count,Array.from(o.instanceMatrix.array)]);});return JSON.stringify(list.sort((a,b)=>a[0].localeCompare(b[0])));};
  window.grove88Exact=()=>t.material===original&&t.geometry===geometry&&c===collision[0]&&c.resolve===collision[1]&&
   c.protectObject===collision[2]&&c.nearest===collision[3]&&c.triCount===collision[4]&&r.shadowMap.enabled===shadowOn&&
   !sun.castShadow&&!sun.shadow.map&&JSON.stringify(sun.shadow.mapSize.toArray())===JSON.stringify(shadowSize)&&
   t.castShadow===cast&&t.receiveShadow===receive&&JSON.stringify(Array.from(g.__world.map.group.getObjectByName('forest').instanceMatrix.array))===JSON.stringify(originalMatrices);
  const baseline=await h.load({woodland79:true});if(baseline.status!=='loaded')throw Error(baseline.error);
  const actors=signature(),placements=JSON.stringify(baseline.placements);
  const s=await h.load({woodland88:true});if(s.status!=='loaded')throw Error(s.error);
  if(!grove88Exact()||s.showing)throw Error('Load OFF modified live terrain/shadows/collision');
  if(signature()!==actors||JSON.stringify(s.placements)!==placements)throw Error('208/240 source assignments changed');
  if(s.triangles!==baseline.triangles-19156||s.woodland88.removedMaskBytes!==16777216)throw Error('Overlay subtraction mismatch');
  h.show(true);
  const material=t.material;h.show(true);g.__cam();r.getContext().finish();
  if(t.material!==material||!sun.castShadow||!sun.shadow.map||!r.shadowMap.enabled)throw Error('Physical shadow ownership absent');
  if(t.geometry!==geometry||c.resolve!==collision[1]||c.triCount!==collision[4])throw Error('Physical terrain/collision changed');
  if(JSON.stringify([sun.position.toArray(),sun.target.position.toArray(),sun.color.toArray(),sun.intensity])!==light)throw Error('Solar relighting');
  const shadowTarget=sun.shadow.map,data=new Uint8Array(2048*2048*4);
  r.readRenderTargetPixels(shadowTarget,0,0,2048,2048,data);
  let nonClear=0;for(let i=0;i<data.length;i+=4)if(data[i]<250||data[i+1]<250||data[i+2]<250)nonClear++;
  if(!nonClear)throw Error('Shadow target has no actual depth casters');
  h.show(false);if(!grove88Exact())throw Error('Hide failed exact restoration');
  h.show(true);g.__cam();r.getContext().finish();
  if(sun.shadow.map===shadowTarget)throw Error('Reshow reused disposed target');
  h.dispose();h.dispose();if(!grove88Exact()||s.disposals!==1)throw Error('Dispose leaked ownership');
  const second=await h.load({woodland88:true});h.show(true);
  r.domElement.dispatchEvent(new Event('webglcontextlost'));
  if(second.status!=='disposed'||!grove88Exact())throw Error('Context-loss restoration failed');
  return {trees:208,ferns:240,actorMatricesExact:true,nearPlacementsExact:true,
   terrainGeometryExact:true,collisionExact:true,collisionTriangles:c.triCount,shadowMap:[2048,2048],nonClearShadowPixels:nonClear};
 });
 report.checks.push('load OFF leaves original material/collision/shadows exact','208 trees/240 ferns keep exact matrices and near placements',
  'subtract19156 overlay triangles/16MiB masks','repeat show has one material/shadow owner','actual2048 shadow target contains geometry depth',
  'sun position/target/color/intensity unchanged','terrain geometry and collision identity/functions/count unchanged',
  'hide restores exact material/world forest/shadow flags','reshow allocates fresh target without duplicates',
  'idempotent dispose restores original resources','context loss restores original ownership');
 for(const kind of ['http','decode','hold']){
  fault=kind;const start=Date.now();
  const item=await page.evaluate(async()=>{const h=__canopy64,s=await h.load({woodland88:true});return {status:s.status,error:s.error,exact:grove88Exact(),attached:!!h.trial.group.parent};});
  const elapsedMs=Date.now()-start;assert.equal(item.status,'fallback');assert(item.exact&&!item.attached);
  if(kind==='hold')assert(elapsedMs>=4800&&elapsedMs<=6500);
  report.cases.push({kind,elapsedMs,...item});report.checks.push(kind+' failure restores original state');save();
 }
 assert(await page.evaluate(async()=>{const h=__canopy64,p=h.load({woodland88:true});h.dispose();await p;return h.trial.state.status==='disposed'&&grove88Exact();}));
 report.checks.push('pending cancellation adds no owner');assert.equal(report.errors.length,0);report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{save();console.log(JSON.stringify(report));const t=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);try{await browser.close();}finally{clearTimeout(t);}}
