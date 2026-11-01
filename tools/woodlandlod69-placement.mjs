import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch} from './atrium36-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const browser=await launch(),report={checks:[]};
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 await page.goto('http://127.0.0.1:5343/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__canopy64',{timeout:90000,polling:100});
 const states=[];
 for(const native of [false,true])states.push(await page.evaluate(async native=>{
  const h=__canopy64,g=h.game,s=await h.load(native?{woodland69:true}:{woodland68:true});
  if(s.status!=='loaded')throw Error(s.error);
  const batches=h.trial.group.children.filter(o=>o.isInstancedMesh);
  const near=[];h.trial.group.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.material.name.startsWith('fir_tree_01'))
   near.push({material:o.material.name,triangles:o.geometry.index.count/3,positions:o.geometry.attributes.position.count,uv:o.geometry.attributes.uv.count});});
  return {placements:s.placements,indices:s.woodland68.indices,near,total:s.triangles,
   matrices:Array.from(batches[0].instanceMatrix.array),collision:g.__world.collision.triCount,
   native:s.woodland69??null};
 },native));
 const [before,after]=states;report.states=states;
 assert.deepEqual(after.placements,before.placements);assert.deepEqual(after.near,before.near);
 assert.equal(after.near.length,32);
 report.checks.push('all eight foreground fullLOD1 primitives and 48 fern placements remain identical');
 assert.deepEqual(after.indices,before.indices);assert.equal(after.indices.length,40);
 // Native mesh bottom alignment can differ by authored geometry; x/z/yaw
 // and the original index must stay exact. No new geometry is synthesized.
 for(let i=0;i<40;i++)for(const j of [0,1,2,3,4,5,6,7,8,9,10,11,12,14,15])
  assert.equal(after.matrices[i*16+j],before.matrices[i*16+j]);
 report.rootOffsets=Array.from({length:40},(_,i)=>after.matrices[i*16+13]-before.matrices[i*16+13]);
 assert.equal(after.collision,before.collision);assert.equal(before.total,6241056);assert.equal(after.total,3299576);
 report.checks.push('same 40 exact coarse indices, x/z/yaw and unchanged collision; complete native source triangles measured');
 report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{
 writeFileSync(resolve(out,'placement.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({pass:report.pass,checks:report.checks,error:report.error}));
 const guard=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);try{await browser.close();}finally{clearTimeout(guard);}
}
