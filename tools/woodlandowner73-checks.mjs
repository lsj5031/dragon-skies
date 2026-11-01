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
 await page.evaluate(()=>{const g=__canopy64.game;window.original73={
  matrix:Array.from(g.__world.map.group.getObjectByName('forest').instanceMatrix.array),
  collision:g.__world.collision,triangles:g.__world.collision.triCount,
  material:g.__world.map.terrain.material,terrain:g.__world.map.terrain.geometry};});
 for(const candidate of [false,true])report.states.push(await page.evaluate(async candidate=>{
  const h=__canopy64,g=h.game,T=g.__three.THREE,f=g.__world.map.group.getObjectByName('forest'),start=performance.now();
  const s=await h.load(candidate?{woodland73:true}:{woodland72:true}),loadMs=performance.now()-start;
  if(s.status!=='loaded')throw Error(s.error);
  const exact=()=>JSON.stringify(Array.from(f.instanceMatrix.array))===JSON.stringify(original73.matrix)&&g.__world.map.terrain.material===original73.material;
  const offExact=exact(),batches=h.trial.group.children.filter(o=>o.isInstancedMesh).map(b=>({
   material:b.material.name,count:b.count,matrix:Array.from(b.instanceMatrix.array),indexCount:b.geometry.index.count,
   attributes:Object.fromEntries(Object.entries(b.geometry.attributes).map(([k,v])=>[k,[v.count,v.itemSize,v.array.byteLength]])),
   maps:!!(b.material.map&&b.material.normalMap&&b.material.roughnessMap)}));
  const {nativeCrownBounds,coarseCrownOverlaps}=await g.eval("import('/src/assettrial/canopysource73-ownership.js')");
  const expected=coarseCrownOverlaps(f,nativeCrownBounds(h.trial.group),true).map(r=>r.index);
  h.trial.show(true);const changed=[],retained=[];
  for(let i=0;i<f.count;i++){
   const original=original73.matrix.slice(i*16,i*16+16),actual=Array.from(f.instanceMatrix.array.slice(i*16,i*16+16));
   if(JSON.stringify(original)!==JSON.stringify(actual))changed.push(i);else retained.push(i);
  }
  const shownMatrix=Array.from(f.instanceMatrix.array),collisionExact=g.__world.collision===original73.collision&&g.__world.collision.triCount===original73.triangles&&g.__world.map.terrain.geometry===original73.terrain;
  // A camera-only transform, no camera implementation changes. The actor set
  // must stay frozen; no view-dependent disappearance during actual travel.
  const c=g.__three.camera,position=c.position.clone();c.position.x+=1;
  const frozen=JSON.stringify(shownMatrix)===JSON.stringify(Array.from(f.instanceMatrix.array));c.position.copy(position);
  h.trial.show(false);const hiddenExact=exact();h.trial.dispose();
  return {candidate,state:s,loadMs,offExact,hiddenExact,disposedExact:exact(),expected,changed,retained,batches,collisionExact,frozen};
 },candidate));
 const [a,b]=report.states;
 assert.deepEqual(b.state.placements,a.state.placements);assert.deepEqual(b.batches,a.batches);
 assert.equal(b.state.triangles,3299576);assert(b.batches.length===4&&b.batches.every(v=>v.count===40&&v.maps));
 report.checks.push('identical72 placements, forty LOD2/eight LOD1/48ferns, actual native geometry attributes and matrices;3299576 triangles');
 assert(b.state.woodland73.nativeCrowns===48);
 assert.deepEqual(b.state.woodland73.overlapping.map(r=>r.index),b.expected);
 assert(b.expected.every(i=>b.changed.includes(i)));
 assert(a.expected.some(i=>a.retained.includes(i)));
 report.checks.push('baseline retained XZ crown overlaps reproduced;73 subtracts every per-crown owned actor with source attribution');
 const added=b.changed.filter(i=>!a.changed.includes(i));
 assert.deepEqual(added,b.state.woodland73.added);
 assert(added.length>0&&added.every(i=>b.expected.includes(i)));
 assert(a.retained.filter(i=>!b.expected.includes(i)).every(i=>b.retained.includes(i)));
 report.checks.push('no additional actor outside bounded native world-XZ coverage changes; unrelated original matrices exact');
 assert(a.offExact&&b.offExact&&a.hiddenExact&&b.hiddenExact&&a.disposedExact&&b.disposedExact);
 assert(b.changed.length===b.state.woodland73.subtractedCoarseTrees&&b.frozen);
 report.checks.push('exact loadOFF/hide/dispose matrices and terrain material; actor ownership frozen after load');
 assert(a.collisionExact&&b.collisionExact);
 report.checks.push('same collision object, registered triangle count and terrain geometry; foliage remains passable by existing physics contract');
 assert(a.loadMs<5000&&b.loadMs<5000);report.checks.push('unchanged five-second load gate');
 report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{
 writeFileSync(resolve(out,'ownership-checks.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({pass:report.pass,checks:report.checks,error:report.error}));
 const guard=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);
 try{await browser.close();}finally{clearTimeout(guard);}
}
