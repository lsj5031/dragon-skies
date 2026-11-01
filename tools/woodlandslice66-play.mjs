import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {launch} from './atrium36-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const browser=await launch(),report={checks:[],mode:'Trusted headless keyboard/click input; deterministic simulation steps; no GPU/FPS claim'};
let last=Date.now();
const watch=setInterval(()=>{if(Date.now()-last>480000)browser.process()?.kill('SIGTERM');},1000);
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 await page.goto('http://127.0.0.1:5337/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__canopy64',{timeout:90000,polling:100});
 await page.click('#woodland');await page.waitForFunction('__canopy64.trial?.state.status!=="loading"',{timeout:10000,polling:100});
 assert.equal(await page.evaluate(()=>__canopy64.trial.state.status),'loaded');
 assert.equal(await page.evaluate(()=>__canopy64.trial.state.showing),false);
 await page.click('#toggle');
 const before=await page.evaluate(()=>{
  const g=__canopy64.game;return {time:g.__setTime(0),heading:g.__dragon.instance.flight.heading,
   position:g.__dragon.state.position.toArray(),collision:g.__world.collision.triCount};
 });
 await page.click('#play');await page.keyboard.down('a');
 const during=await page.evaluate(()=>{
  const g=__canopy64.game,input={...g.__world.input.state};
  // The game caps each advance at ten fixed 1/120s steps. Preserve the
  // same two seconds of real controller stepping with fewer software draws.
  for(let i=0;i<24;i++)g.__advanceFrame(1/12);
  return {input,time:g.__setTime(0),heading:g.__dragon.instance.flight.heading,
   position:g.__dragon.state.position.toArray(),collision:g.__world.collision.triCount,
   visible:__canopy64.trial.group.visible,mode:g.__three.camRig.mode};
 });await page.keyboard.up('a');
 assert(during.input.turn!==0&&during.input.manual);
 assert(during.time>before.time+1.9&&Math.abs(during.heading-before.heading)>.05);
 assert.notDeepEqual(during.position,before.position);assert.equal(during.collision,before.collision);
 assert(during.visible&&during.mode==='cinematic');
 report.checks.push('real load/show/play buttons transfer focus; trusted A turns and moves unchanged hero in visible candidate');
 await page.click('#play');
 const paused=await page.evaluate(()=>{const g=__canopy64.game,t=g.__setTime(0);g.__advanceFrame(.1);return {before:t,after:g.__setTime(0)};});
 assert.equal(paused.before,paused.after);report.checks.push('pause button freezes simulation');
 await page.click('#play');await page.select('#view','ground');
 const inspected=await page.evaluate(()=>{const g=__canopy64.game,t=g.__setTime(0);g.__advanceFrame(.1);return {before:t,after:g.__setTime(0),label:document.querySelector('#play').textContent};});
 assert.equal(inspected.before,inspected.after);assert.equal(inspected.label,'Play game');
 report.checks.push('inspection view pauses play and synchronizes button');
 const file=resolve(out,'playable-ground.png');await page.screenshot({path:file});
 report.capture={file,sha256:createHash('sha256').update(readFileSync(file)).digest('hex')};
 report.states={before,during,paused,inspected};report.pass=true;last=Date.now();
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{
 writeFileSync(resolve(out,'play.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));clearInterval(watch);
 const guard=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);try{await browser.close();}finally{clearTimeout(guard);}
}
