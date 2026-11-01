import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {launch} from './atrium36-browser.mjs';
const out=resolve(process.argv[2]),report={captures:[],checks:[]};
const hash=b=>createHash('sha256').update(b).digest('hex');
const browser=await launch();
try{
 const page=await browser.newPage();
 await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 await page.goto('http://127.0.0.1:5329/src/assettrial/forestasset63.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__forest63',{polling:100,timeout:90000});
 const loaded=await page.evaluate(()=>__forest63.load());
 assert.equal(loaded.triangles,148234);assert.equal(loaded.status,'loaded');
 report.checks.push('exact authored assembly 148234 triangles');
 const inventory=await page.evaluate(()=>{
  const a=[];__forest63.trial.group.traverse(o=>{
   if(o.isMesh)a.push({name:o.name,material:o.material.name,alpha:!!o.material.alphaMap,
    cutoff:o.material.alphaTest,normal:!!o.material.normalMap,color:!!o.material.map,
    triangles:(o.geometry.index?.count??o.geometry.attributes.position.count)/3});
  });return a;
 });
 report.inventory=inventory;
 assert(inventory.filter(m=>/twig|fern_02$/.test(m.material)).every(m=>m.alpha&&m.cutoff===.5&&m.normal&&m.color));
 report.checks.push('visible foliage uses actual authored alpha, normal and diffuse maps');
 for(const name of ['fern-detail','crown-detail']){
  await page.evaluate(name=>{
   const h=__forest63,g=h.game;
   if(name==='fern-detail'){
    const y=g.__ground(19.8,586);g.__cam([22.8,y+1.6,590],[19.8,y+.3,586]);
   }else{const y=g.__ground(26,582);g.__cam([36,y+11,594],[26,y+10,582]);}
  },name);
  const states=[];
  for(const on of [false,true]){
   const state=await page.evaluate(on=>{
    __forest63.show(on);const g=__forest63.game,c=g.__three.camera,d=g.__dragon.instance;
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
  const h=__forest63,first=h.load(),old=h.trial,second=h.load();
  const a=await first,b=await second;
  return {old:a.status,current:b.status,oldParent:!!old.group.parent,
   groups:h.game.__three.scene.children.filter(o=>o.name==='forestasset63').length};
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
