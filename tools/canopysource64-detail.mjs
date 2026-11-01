import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {launch} from './atrium36-browser.mjs';
const out=resolve(process.argv[2]),report={captures:[],checks:[]};mkdirSync(out,{recursive:true});
const hash=b=>createHash('sha256').update(b).digest('hex');
const browser=await launch();
try{
 const page=await browser.newPage();
 await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 await page.goto('http://127.0.0.1:5333/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__canopy64',{polling:100,timeout:90000});
 const loaded=await page.evaluate(()=>__canopy64.load());
 assert.equal(loaded.triangles,460176);assert.equal(loaded.status,'loaded');
 report.checks.push('exact authored assembly 460176 triangles');
 const inventory=await page.evaluate(()=>{
  const a=[];__canopy64.trial.group.traverse(o=>{
   if(o.isMesh)a.push({name:o.name,material:o.material.name,alpha:!!o.material.alphaMap,hash:o.material.alphaHash,uv:!!o.geometry.attributes.uv,
    cutoff:o.material.alphaTest,normal:!!o.material.normalMap,color:!!o.material.map,
    triangles:(o.geometry.index?.count??o.geometry.attributes.position.count)/3});
  });return a;
 });
 report.inventory=inventory;
 assert(inventory.every(m=>m.uv&&m.normal&&m.color));
 assert(inventory.filter(m=>/twig/.test(m.material)).every(m=>m.hash&&m.cutoff===0));
 assert(inventory.filter(m=>/fern_02$/.test(m.material)).every(m=>m.alpha&&m.cutoff===.5));
 report.checks.push('all source primitives retain UV/PBR; author cards use embedded continuous alpha; fern cutout retained');
 for(const name of ['fern-detail','crown-detail']){
  await page.evaluate(name=>{
   const h=__canopy64,g=h.game;
   if(name==='fern-detail'){
    const y=g.__ground(24,585.5);g.__cam([27,y+1.6,589],[24,y+.3,585.5]);
   }else{const y=g.__ground(24,584);g.__cam([32,y+10,593],[24,y+10,584]);}
  },name);
  const states=[];
  for(const on of [false,true]){
   const state=await page.evaluate(on=>{
    __canopy64.show(on);const g=__canopy64.game,c=g.__three.camera,d=g.__dragon.instance;
    return {camera:[c.position.toArray(),c.quaternion.toArray()],time:g.__setTime(0),
     dragon:[d.group.position.toArray(),d.group.quaternion.toArray(),{...d.controls}]};
   },on);
   const file=resolve(out,`${name}-${on?'after':'before'}.png`);
   await page.screenshot({path:file});const b=readFileSync(file);
   assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);
   report.captures.push({file,sha256:hash(b),state});states.push(state);
  }
  assert.deepEqual(states[0],states[1]);report.checks.push('matched '+name);
 }
 const overlap=await page.evaluate(async()=>{
  const h=__canopy64,first=h.load(),old=h.trial,second=h.load();
  const a=await first,b=await second;
  return {old:a.status,current:b.status,oldParent:!!old.group.parent,
   groups:h.game.__three.scene.children.filter(o=>o.name==='canopysource64').length};
 });
 report.overlap=overlap;
 assert.equal(overlap.old,'disposed');assert.equal(overlap.current,'loaded');
 assert.equal(overlap.oldParent,false);assert.equal(overlap.groups,1);
 report.checks.push('overlapping real loads return their own state, only latest group retained');
 report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{
 writeFileSync(resolve(out,'detail-checks.json'),JSON.stringify(report,null,2));
 console.log(JSON.stringify({pass:report.pass,checks:report.checks,error:report.error}));
 const guard=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);
 try{await browser.close();}finally{clearTimeout(guard);}
}
