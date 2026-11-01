import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {launch} from './atrium36-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const browser=await launch(),report={checks:[],captures:[],
 mode:'Headless SwiftShader; trusted keyboard and actual atlas buttons, real fixed-step game renders, not FPS'};
let last=Date.now();
const watch=setInterval(()=>{if(Date.now()-last>480000)browser.process()?.kill('SIGTERM');},1000);
try{
 for(const vista of [false,true]){
  const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
  // The established baseline harness also isolates Vite HMR. A source metadata
  // edit must not reload the document midway through real controller stepping.
  await page.setRequestInterception(true);
  page.on('request',r=>{
   if(r.url().includes('/@vite/client'))return void r.respond({status:200,
    contentType:'application/javascript',body:'export const createHotContext=()=>({on(){},accept(){},dispose(){}});'});
   void r.continue();
  });
  await page.evaluateOnNewDocument(()=>{window.savedNativeRaf=requestAnimationFrame;requestAnimationFrame=()=>0;});
  await page.goto('http://127.0.0.1:5345/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction('window.__canopy64',{timeout:90000,polling:100});
  await page.click(vista?'#vista':'#lod');
  await page.waitForFunction('__canopy64.trial?.state.status!=="loading"',{timeout:10000,polling:100});
  assert.equal(await page.evaluate(()=>__canopy64.trial.state.status),'loaded');
  await page.click('#toggle');
  async function capture(name){
   const state=await page.evaluate(()=>{const h=__canopy64,g=h.game;return {
    time:g.__setTime(0),position:g.__dragon.state.position.toArray(),
    heading:g.__dragon.instance.flight.heading,
    camera:[g.__three.camera.position.toArray(),g.__three.camera.quaternion.toArray()],
    collision:g.__world.collision.triCount,showing:h.trial.state.showing};});
   const file=resolve(out,(vista?'after70-':'before69-')+name+'.png');
   await page.screenshot({path:file});const b=readFileSync(file);
   assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);
   report.captures.push({vista,name,file,state,utc:new Date().toISOString(),
    sha256:createHash('sha256').update(b).digest('hex')});
   last=Date.now();writeFileSync(resolve(out,'travel.json'),JSON.stringify(report,null,2));return state;
  }
  const start=await capture('01-start');
  await page.click('#play');await page.keyboard.down('a');
  for(let i=1;i<=24;i++){
   await page.evaluate(()=>{const g=__canopy64.game;g.__advanceFrame(1/12);g.__three.renderer.getContext().finish();});
   writeFileSync(resolve(out,'render-steps.json'),JSON.stringify({vista,completed:i,utc:new Date().toISOString()}));
   last=Date.now();if(i%8===0)await capture('02-turn-'+i);
  }
  await page.keyboard.up('a');await page.click('#play');
  const turn=await capture('03-before-travel');assert(Math.abs(turn.heading-start.heading)>.05);
  const frame=page.frames().find(f=>f.parentFrame()===page.mainFrame());assert(frame);
  await frame.evaluate(()=>{requestAnimationFrame=savedNativeRaf;});
  // The parent inspector overlaps the game's top-right atlas opener. Focus
  // the unobstructed game canvas and use its real M binding, not a DOM hook.
  await frame.click('canvas');await page.keyboard.press('m');
  await frame.waitForFunction('__world.hud.atlasReady',{timeout:15000,polling:100});
  await capture('04-atlas');
  await frame.click('#atlas-destinations button[data-place="scarlet"]');
  await frame.waitForFunction(()=>Number(getComputedStyle(document.querySelector('#atlas')).opacity)<.01,
   {timeout:15000,polling:100});
  const arrival=await capture('05-scarlet-arrival');
  assert(Math.hypot(arrival.position[0]-turn.position[0],arrival.position[2]-turn.position[2])>100);
  assert.equal(arrival.collision,start.collision);assert(arrival.showing);
  await page.click('#play');
  for(let i=0;i<12;i++){
   await page.evaluate(()=>{const g=__canopy64.game;g.__advanceFrame(1/12);g.__three.renderer.getContext().finish();});last=Date.now();
  }
  await page.click('#play');await capture('06-after-arrival-movement');
  report.checks.push('trusted turn, actual atlas travel, arrival and resumed movement '+(vista?'70':'69'));
  await page.close();
 }
 const before=report.captures.filter(c=>!c.vista),after=report.captures.filter(c=>c.vista);
 assert.equal(after.length,before.length);
 for(let i=0;i<before.length;i++)assert.deepEqual(after[i].state,before[i].state);
 report.checks.push('all ordered baseline/candidate game, camera, time and collision states match exactly');
 report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{
 clearInterval(watch);writeFileSync(resolve(out,'travel.json'),JSON.stringify(report,null,2));
 console.log(JSON.stringify({pass:report.pass,checks:report.checks,error:report.error}));
 const guard=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);
 try{await browser.close();}finally{clearTimeout(guard);}
}
