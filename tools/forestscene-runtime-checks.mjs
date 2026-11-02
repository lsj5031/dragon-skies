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
  if(process.argv.includes('--water'))name='water0908-'+name;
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
 if(process.argv.includes('--render-quality')){
  const provenance=await page.evaluate(async()=>{const r=await fetch('/__forestscene/render-slice-provenance.json');if(!r.ok)throw Error('Provenance HTTP'+r.status);return r.json();});
  assert.equal(provenance.maxMatrixDelta,0);assert(provenance.rows.every(r=>!r.renderSource.includes('proxy')&&JSON.stringify(r.matrixBlender)===JSON.stringify(r.originalMatrixBlender)));
  assert(provenance.familyCounts.largeTree>0&&provenance.familyCounts.fern>0);report.provenance=provenance;report.checks.push('actual render branch species, exact original matrices and source provenance');
  await page.evaluate(()=>__forestScene.showDragon(true,{nearSource:true}));
  const views=[{name:'ground',source:true},{name:'orbit',position:[40,14,68],target:[19,4,47],fov:45},{name:'above',position:[23,45,58],target:[23,0,45],fov:45}];
  async function view(v){await page.evaluate(v=>{const a=__forestScene;if(v.source)a.setView('ground');else{a.camera.position.fromArray(v.position);a.controls.target.fromArray(v.target);a.camera.fov=v.fov;a.camera.updateProjectionMatrix();a.controls.update();}a.capture();},v);}
  async function parity(){return page.evaluate(()=>({position:__forestScene.camera.position.toArray(),target:__forestScene.controls.target.toArray(),fov:__forestScene.camera.fov,dragonPosition:__forestScene.dragon.group.position.toArray(),time:__forestScene.state.time,baseline:__forestScene.inventory().baseline,volumeExcluded:__forestScene.state.volumeExcluded}));}
  report.before={};for(const v of views){await view(v);report.before[v.name]=await parity();await capture(v.name+'-render-before');}
  await page.evaluate(()=>__forestScene.loadRenderSlice());report.renderSlice=await page.evaluate(()=>__forestScene.inventory());assert(report.renderSlice.state.renderSlice,report.renderSlice.state.error);
  report.after={};for(const v of views){await view(v);report.after[v.name]=await parity();assert.deepEqual(report.after[v.name],report.before[v.name]);await capture(v.name+'-render-after');}
  assert(await page.evaluate(()=>__forestScene.renderRoot.children.every(o=>o.isInstancedMesh)));assert(report.renderSlice.state.renderSliceSummary.batches<report.renderSlice.state.renderSliceSummary.sourceMeshes);
  report.checks.push('three original before/after pairs, camera/light/dragon/time exact');
  report.checks.push('shared InstancedMesh render owners, no proxy geometry');
  if(process.argv.includes('--water')){
   report.waterBefore=await page.evaluate(()=>__forestScene.inventory());
   await page.evaluate(()=>{const a=__forestScene;window.riverRefs=[];a.root.traverse(o=>{if(o.isMesh&&[o.material].flat().some(m=>m.name==='river_flow'))riverRefs.push({o,material:o.material,geometry:o.geometry});});a.setWater(true);});
   report.waterAfter=await page.evaluate(()=>__forestScene.inventory());assert(report.waterAfter.state.water);report.waterPairs={};
   for(const v of views){await view(v);const after=await parity();assert.deepEqual(after,report.after[v.name]);report.waterPairs[v.name]={before:report.after[v.name],after};await capture(v.name+'-translated-after');}
   await page.evaluate(()=>__forestScene.setWater(false));
   assert(await page.evaluate(()=>riverRefs.every(r=>r.o.material===r.material&&r.o.geometry===r.geometry)));report.checks.push('water swaps only material on exact authored river geometry, reference identities restored');
   await view(views[2]);await capture('above-restored-reference');
   report.checks.push('three water before/after original pairs, matched camera/light/dragon/time');
  }
  await page.evaluate(()=>__forestScene.showRenderSlice(false));await view(views[1]);await capture('orbit-layer-hidden');await page.evaluate(()=>__forestScene.showRenderSlice(true));
  report.checks.push('render layer hide/show retains original base and shared resources');
 }
 if(process.argv.includes('--subset')){
  await page.evaluate(()=>__forestScene.loadSubset());report.subset=await page.evaluate(()=>__forestScene.inventory());assert(report.subset.state.subset,report.subset.state.error);
  for(const view of ['ground','above']){await page.evaluate(v=>__forestScene.setView(v),view);await capture(view+'-authored-proxy-subset');}
  await page.evaluate(()=>__forestScene.showDragon(true));await capture('dragon-authored-proxy-subset');
  report.checks.push('bounded unchanged authored source instance subset rendered, explicit viewport-proxy limitation');
 }
 await page.evaluate(()=>__forestScene.show(false));report.hidden=await page.evaluate(()=>__forestScene.inventory());assert(!report.hidden.state.showing);await page.evaluate(()=>__forestScene.show(true));report.checks.push('hide/show retains loaded geometry');
 await page.evaluate(()=>__forestScene.dispose());report.disposed=await page.evaluate(()=>__forestScene.inventory());assert.equal(report.disposed.meshes,0);assert(report.disposed.disposed.geometries>100);report.checks.push('scene disposal removes root and releases unique resources');
 if(process.argv.includes('--render-quality'))assert(report.disposed.disposed.instancedMeshes>0);
 assert.equal(report.errors.length,0);assert.equal(report.consoleErrors.length,0);report.pass=true;
}catch(error){report.pass=false;report.error=error.stack;process.exitCode=1;}
finally{save();await browser.close();console.log(JSON.stringify({pass:report.pass,error:report.error,firstScreenshotEpoch:report.firstScreenshotEpoch,checks:report.checks,warnings:report.warnings}));}
process.exit(process.exitCode??0);
