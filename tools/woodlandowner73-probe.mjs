import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch} from './woodlanddepth71-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const browser=await launch(),report={premise:'Moving native crowns and subtracting coarse roots within a fixed6m radius removes overlapping coarse canopy, although coarse crowns extend beyond their roots.'};
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 await page.goto('http://127.0.0.1:5349/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__canopy64',{timeout:90000,polling:100});
 report.owner=await page.evaluate(async()=>{
  const h=__canopy64,g=h.game;
  const {nativeCrownBounds,coarseCrownOverlaps,projectedCrownOverlaps}=await g.eval("import('/src/assettrial/canopysource73-ownership.js')");
  const s=await h.load({woodland72:true});if(s.status!=='loaded')throw Error(s.error);
  const f=g.__world.map.group.getObjectByName('forest'),boxes=nativeCrownBounds(h.trial.group);
  const overlaps=coarseCrownOverlaps(f,boxes),projected=projectedCrownOverlaps(f,boxes,g.__three.camera);
  h.trial.show(true);
  const stillAssigned=overlaps.filter(row=>{
   const m=new g.__three.THREE.Matrix4();f.getMatrixAt(row.index,m);
   return m.elements[0]!==0||m.elements[5]!==0||m.elements[10]!==0;
  }).map(row=>({index:row.index,position:[row.matrix.elements[12],row.matrix.elements[13],row.matrix.elements[14]],crowns:row.crowns}));
  const projectedStillAssigned=projected.filter(row=>{
   const m=new g.__three.THREE.Matrix4();f.getMatrixAt(row.index,m);
   return m.elements[0]!==0||m.elements[5]!==0||m.elements[10]!==0;
  }).map(row=>({index:row.index,position:[row.matrix.elements[12],row.matrix.elements[13],row.matrix.elements[14]],crowns:row.crowns}));
  h.trial.show(false);
  return {forestCount:f.count,nativeCrowns:boxes.length,coverage:boxes.map(b=>[b.min.toArray(),b.max.toArray()]),
   overlaps:overlaps.map(r=>({index:r.index,crowns:r.crowns})),stillAssigned,
   projectedOverlaps:projected.length,projectedStillAssigned,
   baselineMasked:s.woodland72.subtractedCoarseTrees,collision:g.__world.collision.triCount};
 });
 assert.equal(report.owner.nativeCrowns,48);report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{
 writeFileSync(resolve(out,'ownership.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
 const guard=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);
 try{await browser.close();}finally{clearTimeout(guard);}
}
