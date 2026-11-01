import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch} from './woodlanddepth71-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const browser=await launch(),report={checks:[],states:[]};let last=Date.now();
const watch=setInterval(()=>{if(Date.now()-last>480000)browser.process()?.kill('SIGTERM');},1000);
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 await page.goto('http://127.0.0.1:5349/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__canopy64',{timeout:90000,polling:100});
 await page.evaluate(()=>{const h=__canopy64,g=h.game;
  window.original71=Array.from(g.__world.map.group.getObjectByName('forest').instanceMatrix.array);
 });
 for(const compact of [false,true]){
  const state=await page.evaluate(async compact=>{
   const h=__canopy64,g=h.game,start=performance.now();
   const s=await h.load(compact?{woodland71:true}:{woodland70:true});
   if(s.status!=='loaded')throw Error(s.error);
   const loadMs=performance.now()-start,f=g.__world.map.group.getObjectByName('forest');
   const exact=()=>JSON.stringify(Array.from(f.instanceMatrix.array))===JSON.stringify(original71);
   const offExact=exact();h.show(true);h.view('whole');g.__three.renderer.getContext().finish();
   const changed=[],outside=[],resources=new Set(),near=[];
   for(let i=0;i<f.count;i++){
    const a=original71.slice(i*16,i*16+16),b=Array.from(f.instanceMatrix.array.slice(i*16,i*16+16));
    if(JSON.stringify(a)!==JSON.stringify(b)){
     changed.push(i);
     if(compact&&Math.hypot(a[12]-24,a[14]-584)>=68&&
       Math.hypot((a[12]+2)/47,(a[14]-543)/36)>=1)outside.push(i);
    }
   }
   h.trial.group.traverse(o=>{
    if(o.isInstancedMesh)resources.add(o);
    if(o.geometry)resources.add(o.geometry);
    for(const m of [o.material].flat().filter(Boolean)){
     resources.add(m);for(const v of Object.values(m))if(v?.isTexture)resources.add(v);
    }
    if(o.isMesh&&!o.isInstancedMesh&&o.material.name.startsWith('fir_tree_01'))
     near.push([o.material.name,o.geometry.index.count,o.geometry.attributes.uv.count]);
   });
   const batches=h.trial.group.children.filter(o=>o.isInstancedMesh);
   const r=g.__three.renderer;
   const result={compact,state:s,loadMs,offExact,changed,outside,near,resources:resources.size,
    batches:batches.map(b=>({count:b.count,triangles:b.geometry.index.count/3,
     matrixBytes:b.instanceMatrix.array.byteLength,material:b.material.name})),
    render:{...r.info.render},memory:{...r.info.memory},programs:r.info.programs.length,
    collision:g.__world.collision.triCount};
   h.show(false);result.restored=exact();return result;
  },compact);
  report.states.push(state);last=Date.now();
 }
 const [before,after]=report.states;
 assert.deepEqual(after.state.placements.filter(p=>p.kind.includes('fir')),
  before.state.placements.filter(p=>p.kind.includes('fir')));
 assert.deepEqual(after.near,before.near);
 assert.equal(after.state.placements.filter(p=>p.kind.includes('fern')).length,48);
 assert.deepEqual(after.state.placements.slice(8,40),before.state.placements.slice(8,40));
 assert(after.state.placements.slice(40).every(p=>after.state.woodland71.positions.some(
  q=>Math.hypot(p.x-q[0],p.z-q[1])<2)));
 report.checks.push('eight near full LOD1 and first 32 native ferns unchanged, all 48 ferns retained');
 assert.equal(after.state.triangles,3299576);assert.equal(after.state.triangles,before.state.triangles);
 assert.equal(after.batches.length,4);assert(after.batches.every(b=>b.count===40));
 assert.equal(after.resources,before.resources);assert.deepEqual(after.batches,before.batches);
 report.checks.push('same forty native LOD2, four batches, triangles, matrix bytes and resource count');
 const positions=after.state.woodland71.positions;
 assert.equal(positions.length,40);
 assert(Math.max(...positions.map(p=>p[0]))-Math.min(...positions.map(p=>p[0]))<70);
 assert(Math.max(...positions.map(p=>p[1]))-Math.min(...positions.map(p=>p[1]))<45);
 const connected=new Set([0]),pending=[0];
 while(pending.length){
  const p=positions[pending.pop()];
  positions.forEach((q,j)=>{
   if(!connected.has(j)&&Math.hypot(p[0]-q[0],p[1]-q[1])<12){connected.add(j);pending.push(j);}
  });
 }
 assert.equal(connected.size,40);
 report.checks.push('all forty positions form a connected compact edge below 70 by 45m, no isolated distant budget');
 assert.equal(after.outside.length,0);assert(after.changed.length<before.changed.length);
 assert.equal(after.changed.length,after.state.woodland71.subtractedCoarseTrees);
 assert(after.offExact&&after.restored&&before.offExact&&before.restored);
 assert.equal(after.collision,before.collision);
 report.checks.push('mask stays within authored edge plus original near footprint, fewer removals, exact load OFF and hide restoration');
 assert(after.loadMs<5000&&before.loadMs<5000);
 report.checks.push('unchanged five-second load deadline, measured software load cost recorded');
 report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{
 clearInterval(watch);writeFileSync(resolve(out,'placement.json'),JSON.stringify(report,null,2));
 console.log(JSON.stringify({pass:report.pass,checks:report.checks,error:report.error}));
 const guard=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);
 try{await browser.close();}finally{clearTimeout(guard);}
}
