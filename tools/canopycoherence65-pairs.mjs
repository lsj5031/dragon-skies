import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {launch} from './atrium36-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const report={checks:[],captures:[],renderer:'Headless SwiftShader, no GPU/FPS claim'};
const browser=await launch();let last=Date.now();
const watchdog=setInterval(()=>{if(Date.now()-last>480000)browser.process()?.kill('SIGTERM');},1000);
const hash=b=>createHash('sha256').update(b).digest('hex');
const save=()=>{last=Date.now();writeFileSync(resolve(out,'pairs.json'),JSON.stringify(report,null,2));};
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 await page.goto('http://127.0.0.1:5335/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__canopy64',{polling:100,timeout:90000});
 const loaded=await page.evaluate(()=>__canopy64.load());
 assert.equal(loaded.status,'loaded');assert.equal(loaded.triangles,460176);assert.equal(loaded.showing,false);
 report.checks.push('unchanged source assembly and default OFF');
 const initial=await page.evaluate(()=>{
  const a=[];__canopy64.trial.group.traverse(o=>{if(o.material?.name==='fir_tree_01_twig')a.push({
   depth:o.material.depthWrite,hash:o.material.alphaHash,transparent:o.material.transparent,cutoff:o.material.alphaTest});});return a;
 });
 assert(initial.length===3&&initial.every(m=>m.depth&&m.hash&&!m.transparent&&m.cutoff===0));
 report.checks.push('all three author twig materials write depth, retain continuous alphaHash and zero cutoff');
 for(const view of ['whole','ground','crown']){
  await page.evaluate(view=>{
   const h=__canopy64,g=h.game;h.show(true);
   if(view==='crown'){const y=g.__ground(24,584);g.__cam([32,y+10,593],[24,y+10,584]);}
   else h.view(view);
  },view);
  const states=[];
  for(const fixed of [false,true]){
   const state=await page.evaluate(fixed=>{
    const h=__canopy64,g=h.game,c=g.__three.camera,d=g.__dragon.instance,materials=[];
    h.trial.group.traverse(o=>{
     if(o.material?.name==='fir_tree_01_twig')o.material.depthWrite=fixed;
     if(o.isMesh)materials.push([o.material.name,o.geometry.uuid,o.material.map.uuid,o.material.normalMap.uuid,
      o.material.alphaMap?.uuid,o.material.alphaHash,o.material.alphaTest,o.material.transparent]);
    });g.__cam();
    return {camera:[c.position.toArray(),c.quaternion.toArray(),c.projectionMatrix.toArray()],
     time:g.__setTime(0),hero:[d.group.position.toArray(),d.group.quaternion.toArray(),{...d.controls}],
     body:Array.from(d.bodyMesh.geometry.attributes.position.array),
     lights:g.__three.scene.children.filter(o=>o.isLight).map(o=>[o.type,o.position.toArray(),o.color.toArray(),o.intensity]),
     collision:g.__world.collision.triCount,forest:g.__world.map.group.getObjectByName('forest').count,materials};
   },fixed);
   state.body=hash(JSON.stringify(state.body));states.push(state);
   const file=resolve(out,`${view}-${fixed?'after':'baseline'}.png`);await page.screenshot({path:file});
   const b=readFileSync(file);assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);
   report.captures.push({view,fixed,file,sha256:hash(b),state,utc:new Date().toISOString()});save();
  }
  assert.deepEqual(states[0],states[1]);
  report.checks.push('same camera/time/hero/lights/collision/forest/geometry/maps/alpha '+view);
 }
 report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{save();clearInterval(watchdog);console.log(JSON.stringify({pass:report.pass,checks:report.checks,error:report.error}));
 const guard=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);try{await browser.close();}finally{clearTimeout(guard);}}
