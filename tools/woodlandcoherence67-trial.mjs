import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {launch} from './atrium36-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const report={checks:[],captures:[],errors:[],renderer:'Headless Chrome SwiftShader, no GPU/FPS claim'};
const hash=b=>createHash('sha256').update(b).digest('hex');
const browser=await launch();let last=Date.now();
const save=()=>{last=Date.now();writeFileSync(resolve(out,'candidate.json'),JSON.stringify(report,null,2));};
const watch=setInterval(()=>{if(Date.now()-last>480000)browser.process()?.kill('SIGTERM');},1000);
const check=(name,ok)=>{assert(ok,name);report.checks.push(name);save();console.log(name);};
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 const requests=[];page.on('request',r=>requests.push(r.url()));page.on('pageerror',e=>report.errors.push(e.stack));
 await page.goto('http://127.0.0.1:5339/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__canopy64',{timeout:90000,polling:100});
 check('default OFF makes no acquired forest/ground request',!requests.some(u=>/\/canopysource64\/fir|\/forestasset63\/|\/ground-trial\//.test(u)));
 const originals=await page.evaluate(()=>{
  const g=__canopy64.game;
  const proto=g.__canopy64TextureLoader.prototype,load=proto.loadAsync;
  g.__loaded67Textures=[];
  proto.loadAsync=async function(...args){
   const texture=await load.apply(this,args);g.__loaded67Textures.push(texture);return texture;
  };
  window.__original67={material:g.__world.map.terrain.material,
   matrix:Array.from(g.__world.map.group.getObjectByName('forest').instanceMatrix.array)};
  return {collision:g.__world.collision.triCount,geometry:g.__world.map.terrain.geometry.uuid};
 });
 async function capture(name){
  const state=await page.evaluate(()=>{
   const g=__canopy64.game,c=g.__three.camera,d=g.__dragon.instance;
   return {camera:[c.position.toArray(),c.quaternion.toArray(),c.projectionMatrix.toArray()],
    time:g.__setTime(0),hero:[d.group.position.toArray(),d.group.quaternion.toArray(),{...d.controls}],
    body:Array.from(d.bodyMesh.geometry.attributes.position.array),
    lights:g.__three.scene.children.filter(o=>o.isLight).map(o=>[o.type,o.position.toArray(),o.color.toArray(),o.intensity]),
    collision:g.__world.collision.triCount,geometry:g.__world.map.terrain.geometry.uuid};
  });
  state.body=hash(JSON.stringify(state.body));
  const file=resolve(out,name+'.png');await page.screenshot({path:file});
  const b=readFileSync(file);assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);
  report.captures.push({name,file,sha256:hash(b),state,utc:new Date().toISOString()});save();return state;
 }
 const first=await page.evaluate(()=>__canopy64.load({woodland67:true}));report.asset=first;
 check('clearing loads OFF with eight intact author trees and 48 native ferns',first.status==='loaded'&&!first.showing&&first.placements.filter(p=>p.kind.includes('fir')).length===8&&first.woodland67.plants===48);
 await page.evaluate(()=>__canopy64.show(true));await capture('first-candidate-whole');
 const states={};
 for(const candidate of [false,true]){
  const loaded=await page.evaluate(candidate=>{
   __canopy64.game.__loaded67Textures=[];
   return __canopy64.load(candidate?{woodland67:true}:{woodland66:true});
  },candidate);
  check('assembly loads OFF '+candidate,loaded.status==='loaded'&&!loaded.showing);
  for(const view of ['whole','ground','crown']){
   await page.evaluate(view=>{
    const h=__canopy64,g=h.game;h.show(true);
    if(view==='crown'){const y=g.__ground(24,584);g.__cam([32,y+10,593],[24,y+10,584]);}else h.view(view);
   },view);
   const state=await capture(view+'-'+(candidate?'after':'before66'));
   if(!candidate)states[view]=state;else check('matched original camera/time/hero/light/collision/terrain '+view,JSON.stringify(states[view])===JSON.stringify(state));
  }
 }
 const lifecycle=await page.evaluate(async()=>{
  const h=__canopy64,g=h.game,t=h.trial,terrain=g.__world.map.terrain,forest=g.__world.map.group.getObjectByName('forest');
  const restored=()=>terrain.material===__original67.material&&JSON.stringify(Array.from(forest.instanceMatrix.array))===JSON.stringify(__original67.matrix);
  const surface=terrain.geometry.uuid,collision=g.__world.collision.triCount;
  const twig=[];t.group.traverse(o=>{if(o.material?.name==='fir_tree_01_twig')twig.push(o.material.alphaHash&&o.material.depthWrite&&o.material.alphaTest===0);});
  const resources=new Set(),counts=[];
  t.group.traverse(o=>{
   if(o.geometry)resources.add(o.geometry);
   for(const m of [o.material].flat().filter(Boolean)){
    resources.add(m);for(const v of Object.values(m))if(v?.isTexture)resources.add(v);
   }
  });
  resources.add(terrain.material);
  for(const texture of g.__loaded67Textures)resources.add(texture);
  const decodedMaps=g.__loaded67Textures.length;
  for(const r of resources){const c={n:0};counts.push(c);r.addEventListener('dispose',()=>c.n++);}
  h.show(false);const hiddenRestore=restored();h.show(true);
  const visible=terrain.material.name==='woodland67-continuous-grass-litter';
  h.dispose();h.dispose();
  const disposedRestore=restored(),once=counts.every(c=>c.n===1),removed=!t.group.parent;
  await h.load({woodland67:true});h.show(true);
  g.__three.renderer.domElement.dispatchEvent(new Event('webglcontextlost'));
  const context=h.trial.state.status==='disposed'&&restored();
  const pending=h.load({woodland67:true});h.dispose();await pending;
  return {hiddenRestore,visible,disposedRestore,once,removed,context,
   cancel:h.trial.state.status==='disposed'&&restored(),twig,
   collision:g.__world.collision.triCount===collision,surface:terrain.geometry.uuid===surface,resources:counts.length,decodedMaps};
 });report.lifecycle=lifecycle;
 for(const k of ['hiddenRestore','visible','disposedRestore','once','removed','context','cancel','collision','surface'])check('lifecycle '+k,lifecycle[k]);
 check('all eight exact source-alpha/depth materials retained',lifecycle.twig.length===8&&lifecycle.twig.every(Boolean));
 check('real decoded alpha and all six grass/litter PBR textures dispose exactly once',lifecycle.decodedMaps===7&&lifecycle.once);
 check('no uncaught page errors',report.errors.length===0);report.originals=originals;report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{
 save();clearInterval(watch);console.log(JSON.stringify({pass:report.pass,checks:report.checks,error:report.error}));
 const guard=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);try{await browser.close();}finally{clearTimeout(guard);}
}
