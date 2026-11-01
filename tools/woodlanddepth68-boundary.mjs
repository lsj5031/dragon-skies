import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {launch} from './atrium36-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const report={checks:[],captures:[]},browser=await launch();let last=Date.now();
const watch=setInterval(()=>{if(Date.now()-last>480000)browser.process()?.kill('SIGTERM');},1000);
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 await page.goto('http://127.0.0.1:5341/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__canopy64',{timeout:90000,polling:100});
 let baseline;
 for(const candidate of [false,true]){
  const loaded=await page.evaluate(candidate=>__canopy64.load(candidate?{woodland68:true}:{woodland67:true}),candidate);
  assert.equal(loaded.status,'loaded');assert(!loaded.showing);
  const state=await page.evaluate(()=>{
   const h=__canopy64,g=h.game;h.show(true);
   const y=g.__ground(83,584);g.__cam([75,y+18,635],[83,y,584]);
   return {camera:[g.__three.camera.position.toArray(),g.__three.camera.quaternion.toArray()],
    hero:[g.__dragon.state.position.toArray(),g.__dragon.instance.flight.heading],
    time:g.__setTime(0),collision:g.__world.collision.triCount,terrain:g.__world.map.terrain.geometry.uuid,
    lights:g.__three.scene.children.filter(o=>o.isLight).map(o=>[o.type,o.position.toArray(),o.color.toArray(),o.intensity])};
  });
  const file=resolve(out,'ground-boundary-'+(candidate?'after68':'before67')+'.png');await page.screenshot({path:file});
  const b=readFileSync(file);assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);
  report.captures.push({file,sha256:createHash('sha256').update(b).digest('hex'),state,utc:new Date().toISOString()});
  if(!candidate)baseline=state;else assert.deepEqual(state,baseline);
  last=Date.now();
 }
 report.checks.push('old clearing edge: exact matched hero/time/camera/light/collision/terrain, original 1600x900 files');
 const masks=await page.evaluate(()=>{
  const h=__canopy64,g=h.game,f=g.__world.map.group.getObjectByName('forest');
  const before=Array.from(f.instanceMatrix.array);h.show(false);const restored=Array.from(f.instanceMatrix.array);
  const changed=[];
  for(let i=0;i<f.count;i++)if(before.slice(i*16,i*16+16).some((v,j)=>v!==restored[i*16+j]))changed.push(i);
  const selected=h.trial.state.woodland68.indices;
  const onlyOwned=changed.every(i=>selected.includes(i)||Math.hypot(restored[i*16+12]-24,restored[i*16+14]-584)<68);
  h.show(true);const repeat=JSON.stringify(before)===JSON.stringify(Array.from(f.instanceMatrix.array));
  return {onlyOwned,repeat,changed:changed.length,expected:h.trial.state.woodland67.hiddenCoarseTrees,
   allReplacementsMasked:selected.every(i=>changed.includes(i))};
 });report.masks=masks;
 assert(masks.onlyOwned&&masks.repeat&&masks.allReplacementsMasked&&masks.changed===masks.expected);
 report.checks.push('only exact near proof footprint and actual background replacements are reversibly masked; all unrelated instances untouched');
 report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{
 writeFileSync(resolve(out,'boundary.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
 clearInterval(watch);const guard=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);
 try{await browser.close();}finally{clearTimeout(guard);}
}
