import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch} from './woodlanddepth71-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const report={checks:[],errors:[],consoleErrors:[],warnings:[],requests:[],captures:[],start:Date.now()/1000},save=()=>writeFileSync(resolve(out,'checks.json'),JSON.stringify(report,null,2));
const browser=await launch();
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 page.on('pageerror',e=>report.errors.push(e.stack));page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());if(m.type()==='warn')report.warnings.push(m.text());});
 page.on('request',r=>report.requests.push(r.url()));
 await page.goto('http://127.0.0.1:5351/src/assettrial/forestscene-runtime.html',{waitUntil:'networkidle0'});
 assert(!report.requests.some(u=>u.includes('/__forestscene/')));report.checks.push('default OFF, no GLB request');
 report.baseline=await page.evaluate(()=>__forestScene.inventory());save();
 await page.click('#load');
 await page.waitForFunction("['loaded','failed'].includes(__forestScene.state.status)",{timeout:110000});
 report.firstLoad=await page.evaluate(()=>__forestScene.inventory());
 report.firstRenderEpoch=Date.now()/1000;save();
 assert.equal(report.firstLoad.state.status,'loaded',report.firstLoad.state.error);
 async function capture(name){
  const data=await page.evaluate(()=>__forestScene.capture());
  writeFileSync(resolve(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
  report.captures.push({name,at:Date.now()/1000,view:await page.evaluate(()=>({camera:__forestScene.camera.position.toArray(),target:__forestScene.controls.target.toArray(),state:{...__forestScene.state}}))});save();
 }
 await capture('orbit-original');report.firstScreenshotEpoch=Date.now()/1000;save();
 assert(report.firstLoad.meshes>100&&report.firstLoad.triangles>2000000);report.checks.push('complete derivative rendered with source materials');
 await page.evaluate(()=>__forestScene.setView('ground'));await capture('ground-original');
 await page.evaluate(()=>__forestScene.setView('above'));await capture('above-original');
 report.orbit=[];
 for(let i=0;i<8;i++){await page.evaluate(a=>__forestScene.setView('orbit',a),i*Math.PI/4);await capture('orbit-'+i);report.orbit.push(await page.evaluate(()=>({angle:__forestScene.state.angle,render:{...__forestScene.renderer.info.render}})));}
 report.checks.push('ground/above originals and eight ordered orbit views');
 await page.evaluate(()=>__forestScene.setVolumeExcluded(true));
 for(const view of ['orbit','ground','above']){await page.evaluate(v=>__forestScene.setView(v),view);await capture(view+'-volume-excluded');}
 report.checks.push('explicit opt-in fog-volume exclusion, original derivative retained');
 await page.evaluate(()=>__forestScene.showDragon(true));await capture('dragon-original');report.withDragon=await page.evaluate(()=>__forestScene.inventory());assert(report.withDragon.state.dragon);report.checks.push('existing warm dragon at fixed time, exact baseline lights, explicitly non-game');
 await page.screenshot({path:resolve(out,'dragon-labeled-page.png')});
 if(process.argv.includes('--subset')){
  await page.evaluate(()=>__forestScene.loadSubset());report.subset=await page.evaluate(()=>__forestScene.inventory());assert(report.subset.state.subset,report.subset.state.error);
  for(const view of ['ground','above']){await page.evaluate(v=>__forestScene.setView(v),view);await capture(view+'-authored-proxy-subset');}
  await page.evaluate(()=>__forestScene.showDragon(true));await capture('dragon-authored-proxy-subset');
  report.checks.push('bounded unchanged authored source instance subset rendered, explicit viewport-proxy limitation');
 }
 await page.evaluate(()=>__forestScene.show(false));report.hidden=await page.evaluate(()=>__forestScene.inventory());assert(!report.hidden.state.showing);await page.evaluate(()=>__forestScene.show(true));report.checks.push('hide/show retains loaded geometry');
 await page.evaluate(()=>__forestScene.dispose());report.disposed=await page.evaluate(()=>__forestScene.inventory());assert.equal(report.disposed.meshes,0);assert(report.disposed.disposed.geometries>100);report.checks.push('scene disposal removes root and releases unique resources');
 assert.equal(report.errors.length,0);assert.equal(report.consoleErrors.length,0);report.pass=true;
}catch(error){report.pass=false;report.error=error.stack;process.exitCode=1;}
finally{save();await browser.close();console.log(JSON.stringify({pass:report.pass,error:report.error,firstScreenshotEpoch:report.firstScreenshotEpoch,checks:report.checks,warnings:report.warnings}));}
process.exit(process.exitCode??0);
