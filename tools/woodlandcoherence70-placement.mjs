import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch} from './atrium36-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const browser=await launch(),report={checks:[],states:[]};
let last=Date.now();
const watch=setInterval(()=>{if(Date.now()-last>480000)browser.process()?.kill('SIGTERM');},1000);
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 await page.goto('http://127.0.0.1:5345/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__canopy64',{timeout:90000,polling:100});
 await page.evaluate(()=>{
  const h=__canopy64,g=h.game,f=g.__world.map.group.getObjectByName('forest');
  window.__vistaOriginal=Array.from(f.instanceMatrix.array);
 });
 for(const vista of [false,true]){
  const state=await page.evaluate(async vista=>{
   const h=__canopy64,g=h.game,s=await h.load(vista?{woodland70:true}:{woodland69:true});
   if(s.status!=='loaded')throw Error(s.error);
   const forest=g.__world.map.group.getObjectByName('forest'),original=__vistaOriginal;
   const offExact=JSON.stringify(Array.from(forest.instanceMatrix.array))===JSON.stringify(original);
   h.show(true);h.view('whole');g.__three.renderer.getContext().finish();
   const batches=h.trial.group.children.filter(o=>o.isInstancedMesh);
   const near=[],resources=new Set();
   h.trial.group.traverse(o=>{
    if(o.isInstancedMesh)resources.add(o);
    if(o.geometry)resources.add(o.geometry);
    for(const m of [o.material].flat().filter(Boolean)){
     resources.add(m);for(const v of Object.values(m))if(v?.isTexture)resources.add(v);
    }
    if(o.isMesh&&!o.isInstancedMesh&&o.material.name.startsWith('fir_tree_01'))
     near.push({material:o.material.name,triangles:o.geometry.index.count/3,
      positions:o.geometry.attributes.position.count,uv:o.geometry.attributes.uv.count});
   });
   const changed=[],outside=[],placements=[];
   for(let i=0;i<forest.count;i++){
    const a=original.slice(i*16,i*16+16),b=Array.from(forest.instanceMatrix.array.slice(i*16,i*16+16));
    if(JSON.stringify(a)!==JSON.stringify(b)){
     changed.push(i);
     const x=a[12],z=a[14];
     if(Math.hypot(x-24,z-584)>=68&&!(Math.hypot((x-24)/180,(z-440)/220)<1&&z<600))outside.push(i);
    }
   }
   for(let j=0;j<batches[0].count;j++){
    const a=original.slice(s.woodland68.indices[j]*16,s.woodland68.indices[j]*16+16);
    const b=Array.from(batches[0].instanceMatrix.array.slice(j*16,j*16+16));
    placements.push({index:s.woodland68.indices[j],x:b[12],z:b[14],original:[a[12],a[14]],
     yawError:Math.abs(Math.atan2(b[8],b[10])-Math.atan2(a[8],a[10]))});
   }
   const renderer=g.__three.renderer;
   const result={vista,state:s,offExact,near,changed,outside,placements,
    batches:batches.map(b=>({count:b.count,triangles:b.geometry.index.count/3,
     matrixBytes:b.instanceMatrix.array.byteLength,material:b.material.name})),
    resources:resources.size,render:{...renderer.info.render},memory:{...renderer.info.memory},
    programs:renderer.info.programs.length,collision:g.__world.collision.triCount};
   h.show(false);
   result.restored=JSON.stringify(Array.from(forest.instanceMatrix.array))===JSON.stringify(original);
   return result;
  },vista);
  report.states.push(state);last=Date.now();
 }
 const [before,after]=report.states;
 assert.deepEqual(after.state.placements,before.state.placements);assert.deepEqual(after.near,before.near);
 assert.equal(after.near.length,32);report.checks.push('eight near LOD1 and all 48 fern placements byte-identical to 69');
 assert.equal(after.state.triangles,3299576);assert.equal(after.state.triangles,before.state.triangles);
 assert.equal(after.batches.length,4);assert(after.batches.every(b=>b.count===40));
 assert.equal(new Set(after.state.woodland70.indices).size,40);
 assert.equal(after.resources,before.resources);report.checks.push('same forty native LOD2, four batches, triangle count and owned resources, no new source assets');
 assert(after.placements.every(p=>p.x===p.original[0]&&p.z===p.original[1]&&p.yawError<1e-7));
 report.checks.push('all background x/z/yaw reuse actual existing coarse forest locations');
 assert.equal(after.outside.length,0);assert(after.changed.length>before.changed.length);
 assert(after.offExact&&after.restored&&before.offExact&&before.restored);
 assert.equal(after.collision,before.collision);
 report.checks.push('only bounded vista and existing near footprint masked; load OFF and hide exactly restore all instances; collision unchanged');
 report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{
 clearInterval(watch);writeFileSync(resolve(out,'placement.json'),JSON.stringify(report,null,2));
 console.log(JSON.stringify({pass:report.pass,checks:report.checks,error:report.error}));
 const guard=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);
 try{await browser.close();}finally{clearTimeout(guard);}
}
