import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch} from './woodlanddepth71-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const browser=await launch(),report={checks:[],states:[]};
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 await page.goto('http://127.0.0.1:5349/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__canopy64',{timeout:90000,polling:100});
 await page.evaluate(()=>{const g=__canopy64.game;window.original72={
  matrix:Array.from(g.__world.map.group.getObjectByName('forest').instanceMatrix.array),
  material:g.__world.map.terrain.material,collision:g.__world.collision.triCount};});
 for(const edge of [false,true]){
  report.states.push(await page.evaluate(async edge=>{
   const h=__canopy64,g=h.game,f=g.__world.map.group.getObjectByName('forest'),start=performance.now();
   const state=await h.load(edge?{woodland72:true}:{woodland71:true}),loadMs=performance.now()-start;
   if(state.status!=='loaded')throw Error(state.error);
   const exact=()=>JSON.stringify(Array.from(f.instanceMatrix.array))===JSON.stringify(original72.matrix)&&g.__world.map.terrain.material===original72.material;
   const offExact=exact(),resources=new Set(),near=[];
   h.trial.group.traverse(o=>{
    if(o.isInstancedMesh)resources.add(o);if(o.geometry)resources.add(o.geometry);
    for(const m of [o.material].flat().filter(Boolean)){resources.add(m);for(const v of Object.values(m))if(v?.isTexture)resources.add(v);}
    if(o.isMesh&&!o.isInstancedMesh&&o.material.name.startsWith('fir_tree_01'))
     near.push([o.material.name,o.geometry.index.count,o.geometry.attributes.uv.count]);
   });
   // Placement/restoration assertions need no rasterization or camera mutation.
   h.trial.show(true);const changed=[],outside=[];
   for(let i=0;i<f.count;i++){
    const a=original72.matrix.slice(i*16,i*16+16),b=Array.from(f.instanceMatrix.array.slice(i*16,i*16+16));
    if(JSON.stringify(a)!==JSON.stringify(b)){changed.push(i);
     if(edge&&Math.hypot(a[12]-24,a[14]-584)>=68&&!state.woodland72.positions.some(q=>Math.hypot(a[12]-q[0],a[14]-q[1])<6))outside.push(i);
    }
   }
   const batches=h.trial.group.children.filter(o=>o.isInstancedMesh).map(b=>({
    count:b.count,matrixBytes:b.instanceMatrix.array.byteLength,material:b.material.name,
    triangles:b.geometry.index.count/3,attributes:Object.fromEntries(Object.entries(b.geometry.attributes).map(([k,v])=>[k,[v.count,v.itemSize,v.array.byteLength]])),
    maps:!!(b.material.map&&b.material.normalMap&&b.material.roughnessMap)}));
   h.trial.show(false);return {edge,state,loadMs,offExact,restored:exact(),changed,outside,near,batches,resources:resources.size,collision:g.__world.collision.triCount};
  },edge));
 }
 const [a,b]=report.states;
 assert.deepEqual(b.state.placements.slice(0,40),a.state.placements.slice(0,40));
 assert.deepEqual(b.state.placements.slice(48),a.state.placements.slice(48));
 assert.deepEqual(b.near,a.near);assert.equal(b.state.placements.filter(p=>p.kind.includes('fern')).length,48);
 report.checks.push('eight full native LOD1, first32 and final8 ferns unchanged; all48 ferns retained');
 assert.deepEqual(b.batches,a.batches);assert.equal(b.batches.length,4);
 assert(b.batches.every(v=>v.count===40&&v.matrixBytes===2560&&v.maps));
 assert.equal(b.resources,a.resources);assert.equal(b.state.triangles,3299576);assert.equal(b.state.triangles,a.state.triangles);
 report.checks.push('same40 nativeLOD2, four batches, native attributes, PBR maps, 10240 matrix bytes, resource count and3299576 triangles');
 const old=a.state.woodland71.positions,now=b.state.woodland72.positions;
 assert.equal(now.length,40);assert.deepEqual(now.slice(0,30),old.filter((_,i)=>i%8<6));
 assert.equal(b.state.woodland72.removedAssignments,10);assert.equal(b.state.woodland72.leftEdgeTrees,10);
 assert.deepEqual(now[30],[-47.712745666503906,557.2144775390625]);
 report.checks.push('remove ten right assignments before reusing ten at left; first30 retained positions exact');
 assert(b.changed.includes(741));assert.equal(b.outside.length,0);
 assert.equal(b.changed.length,b.state.woodland72.subtractedCoarseTrees);
 assert(a.offExact&&b.offExact&&a.restored&&b.restored);assert.equal(b.collision,a.collision);
 report.checks.push('741 replaced; masks only within original near footprint or6m native-site radius; exact OFF/hide restoration');
 assert(a.loadMs<5000&&b.loadMs<5000);report.checks.push('original five-second load deadline unchanged');
 report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{
 writeFileSync(resolve(out,'placement.json'),JSON.stringify(report,null,2));
 console.log(JSON.stringify({pass:report.pass,checks:report.checks,error:report.error}));
 const guard=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);
 try{await browser.close();}finally{clearTimeout(guard);}
}
