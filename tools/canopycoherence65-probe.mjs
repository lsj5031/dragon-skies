import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {launch} from './atrium36-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const report={captures:[],checks:[],renderer:'Headless SwiftShader, not GPU/FPS or CG acceptance'};
const browser=await launch();let last=Date.now();
const watchdog=setInterval(()=>{if(Date.now()-last>480000)browser.process()?.kill('SIGTERM');},1000);
function save(){last=Date.now();writeFileSync(resolve(out,'probe.json'),JSON.stringify(report,null,2));}
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 await page.goto('http://127.0.0.1:5335/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__canopy64',{polling:100,timeout:90000});
 const loaded=await page.evaluate(()=>__canopy64.load());assert.equal(loaded.status,'loaded');
 report.asset=loaded;
 report.rawImportedMaterial=await page.evaluate(async()=>{
  const h=__canopy64,g=h.game,Loader=g.__canopy64GLTFLoader;
  const bytes=await (await g.fetch('/canopysource64/fir_b_author_lod1.glb')).arrayBuffer();
  const raw=await new Loader().parseAsync(bytes,''),materials=[],resources=new Set();
  raw.scene.traverse(o=>{
   if(o.geometry)resources.add(o.geometry);
   for(const m of [o.material].flat().filter(Boolean)){
    resources.add(m);for(const v of Object.values(m))if(v?.isTexture)resources.add(v);
    if(m.name==='fir_tree_01_twig')materials.push({depthWrite:m.depthWrite,transparent:m.transparent});
   }
  });
  for(const r of resources)r.dispose();return materials;
 });
 report.materials=await page.evaluate(()=>{
  const a=[];__canopy64.trial.group.traverse(o=>{if(o.isMesh)a.push({name:o.name,
   material:o.material.name,depthWrite:o.material.depthWrite,transparent:o.material.transparent,
   alphaHash:o.material.alphaHash,triangles:(o.geometry.index?.count??o.geometry.attributes.position.count)/3});});return a;
 });
 for(const mode of ['baseline','depth-write','no-twig','no-cloud']){
  await page.evaluate(mode=>{
   const h=__canopy64,g=h.game,y=g.__ground(24,584);
   h.show(true);g.__cam([32,y+10,593],[24,y+10,584]);
   h.trial.group.traverse(o=>{if(o.material?.name==='fir_tree_01_twig'){
    o.material.depthWrite=mode==='depth-write';o.visible=mode!=='no-twig';
   }});
   g.__three.scene.traverse(o=>{if(o.material?.uniforms?.uOpacity&&o.material?.uniforms?.uSunDir)o.visible=mode!=='no-cloud';});
   g.__cam();
  },mode);
  const state=await page.evaluate(()=>{
   const g=__canopy64.game,c=g.__three.camera,d=g.__dragon.instance;
   return {camera:[c.position.toArray(),c.quaternion.toArray(),c.projectionMatrix.toArray()],
    time:g.__setTime(0),hero:[d.group.position.toArray(),d.group.quaternion.toArray(),{...d.controls}],
    lights:g.__three.scene.children.filter(o=>o.isLight).map(o=>[o.type,o.position.toArray(),o.color.toArray(),o.intensity]),
    collision:g.__world.collision.triCount,forest:g.__world.map.group.getObjectByName('forest').count};
  });
  const file=resolve(out,mode+'.png');await page.screenshot({path:file});
  const bytes=readFileSync(file);assert.equal(bytes.readUInt32BE(16),1600);assert.equal(bytes.readUInt32BE(20),900);
  report.captures.push({mode,file,sha256:createHash('sha256').update(bytes).digest('hex'),state,utc:new Date().toISOString()});save();
 }
 assert(report.rawImportedMaterial.length>0&&report.rawImportedMaterial.every(m=>!m.depthWrite&&m.transparent));
 report.checks.push('BLEND import retained depthWrite=false after switching to opaque alphaHash');
 for(const c of report.captures)assert.deepEqual(c.state,report.captures[0].state);
 report.checks.push('all isolated toggles preserve actual game camera/time/hero/light/collision/forest');report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{save();clearInterval(watchdog);console.log(JSON.stringify({pass:report.pass,checks:report.checks,error:report.error}));
 const guard=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);try{await browser.close();}finally{clearTimeout(guard);}}
