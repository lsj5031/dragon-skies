import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {launch} from './atrium36-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const report={checks:[],captures:[],errors:[],renderer:'Headless Chrome / SwiftShader; no GPU/FPS claim'};
const hash=b=>createHash('sha256').update(b).digest('hex');
let last=Date.now();const browser=await launch();
const watchdog=setInterval(()=>{if(Date.now()-last>480000)browser.process()?.kill('SIGTERM');},1000);
function save(){last=Date.now();writeFileSync(resolve(out,'candidate.json'),JSON.stringify(report,null,2));}
function check(name,value){assert(value,name);report.checks.push(name);save();console.log(name);}
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 const requests=[];page.on('request',r=>requests.push(r.url()));page.on('pageerror',e=>report.errors.push(e.stack));
 await page.goto('http://127.0.0.1:5337/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__canopy64',{timeout:90000,polling:100});
 check('default OFF requests no canopy fern or woodland maps',!requests.some(u=>/\/canopysource64\/fir|\/forestasset63\/|\/ground-trial\//.test(u)));
 const candidate=await page.evaluate(()=>__canopy64.load({woodland66:true}));report.asset=candidate;
 check('real candidate loaded OFF with intact trees and 85 acquired plants',candidate.status==='loaded'&&!candidate.showing&&candidate.woodland.plants===85);
 async function capture(name){
  const state=await page.evaluate(()=>{
   const g=__canopy64.game,c=g.__three.camera,d=g.__dragon.instance;
   return {camera:[c.position.toArray(),c.quaternion.toArray(),c.projectionMatrix.toArray()],
    time:g.__setTime(0),hero:[d.group.position.toArray(),d.group.quaternion.toArray(),{...d.controls}],
    body:Array.from(d.bodyMesh.geometry.attributes.position.array),
    lights:g.__three.scene.children.filter(o=>o.isLight).map(o=>[o.type,o.position.toArray(),o.color.toArray(),o.intensity]),
    collision:g.__world.collision.triCount,forest:g.__world.map.group.getObjectByName('forest').count};
  });
  state.body=hash(JSON.stringify(state.body));
  const file=resolve(out,name+'.png');await page.screenshot({path:file});
  const b=readFileSync(file);assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);
  report.captures.push({name,file,sha256:hash(b),state,utc:new Date().toISOString()});save();return state;
 }
 await page.evaluate(()=>__canopy64.show(true));await capture('first-candidate-whole');
 const surface=await page.evaluate(()=>{
  const h=__canopy64,g=h.game,t=h.trial,floor=t.group.getObjectByName('woodland66-ground');
  const p=floor.geometry.attributes.position,src=g.__world.map.terrain.geometry.attributes.position;
  const original=new Set();for(let i=0;i<src.count;i++)original.add([src.getX(i),src.getY(i),src.getZ(i)].join(','));
  let exact=true;for(let i=0;i<p.count;i++)if(!original.has([p.getX(i),p.getY(i),p.getZ(i)].join(',')))exact=false;
  const twigs=[];t.group.traverse(o=>{if(o.material?.name==='fir_tree_01_twig')twigs.push(o.material.depthWrite&&o.material.alphaHash&&o.material.alphaTest===0);});
  return {exact,ground:p.count,offset:floor.material.polygonOffset,transparent:floor.material.transparent,
   allGrounded:t.state.placements.every(p=>Math.abs(p.y-(g.__ground(p.x,p.z)-.02))<1e-8),twigs};
 });report.surface=surface;
 check('ground uses exact rendered terrain vertices with feathered offset, plants use heightAt',surface.exact&&surface.ground>0&&surface.offset&&surface.transparent&&surface.allGrounded);
 check('source-alpha depth ownership retained for all three trees',surface.twigs.length===3&&surface.twigs.every(Boolean));
 const states={};
 for(const woodland of [false,true]){
  const loaded=await page.evaluate(woodland=>__canopy64.load({woodland66:woodland}),woodland);
  check('assembly loaded '+(woodland?'candidate':'baseline'),loaded.status==='loaded'&&!loaded.showing);
  if(!woodland)check('baseline exact 51 placements and 460176 triangles',loaded.placements.length===51&&loaded.triangles===460176);
  for(const view of ['whole','ground','crown']){
   await page.evaluate(view=>{
    const h=__canopy64,g=h.game;h.show(true);
    if(view==='crown'){const y=g.__ground(24,584);g.__cam([32,y+10,593],[24,y+10,584]);}else h.view(view);
   },view);
   const state=await capture(view+'-'+(woodland?'after':'baseline'));
   if(!woodland)states[view]=state;else check('identical camera time hero lights collision '+view,JSON.stringify(states[view])===JSON.stringify(state));
  }
 }
 const lifecycle=await page.evaluate(async()=>{
  const h=__canopy64,t=h.trial,resources=new Set(),counts=[];
  t.group.traverse(o=>{
   if(o.geometry)resources.add(o.geometry);
   for(const m of [o.material].flat().filter(Boolean)){
    resources.add(m);for(const v of Object.values(m))if(v?.isTexture)resources.add(v);
   }
  });
  for(const r of resources){const c={n:0};counts.push(c);r.addEventListener('dispose',()=>c.n++);}
  const collision=h.game.__world.collision.triCount;h.dispose();h.dispose();
  const result={once:counts.every(c=>c.n===1),resources:counts.length,removed:!t.group.parent,disposals:t.state.disposals};
  await h.load({woodland66:true});result.reload=h.trial.state.status==='loaded';
  h.game.__three.renderer.domElement.dispatchEvent(new Event('webglcontextlost'));
  result.context=h.trial.state.status==='disposed';
  const pending=h.load({woodland66:true});h.dispose();await pending;
  result.cancel=h.trial.state.status==='disposed'&&!h.trial.group.parent;
  result.collision=collision===h.game.__world.collision.triCount;return result;
 });report.lifecycle=lifecycle;
 check('all candidate resources dispose once, removed and idempotent',lifecycle.once&&lifecycle.removed&&lifecycle.disposals===1);
 for(const k of ['reload','context','cancel','collision'])check('candidate lifecycle '+k,lifecycle[k]);
 check('no uncaught page errors',report.errors.length===0);
 report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{
 save();clearInterval(watchdog);console.log(JSON.stringify({pass:report.pass,checks:report.checks,error:report.error}));
 const guard=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);try{await browser.close();}finally{clearTimeout(guard);}
}
