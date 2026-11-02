import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch} from './woodlanddepth71-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const prefix=process.argv.find(x=>x.startsWith('--prefix='))?.slice(9)??'water0908-final';
const report={checks:[],errors:[],consoleErrors:[],pairs:{},requests:[]},save=()=>writeFileSync(resolve(out,'checks.json'),JSON.stringify(report,null,2));
const browser=await launch();
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 page.on('pageerror',e=>report.errors.push(e.stack));page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});page.on('request',r=>report.requests.push(r.url()));
 await page.goto('http://127.0.0.1:5351/src/assettrial/forestscene-runtime.html',{waitUntil:'networkidle0'});
 assert(!report.requests.some(u=>u.includes('/__forestscene/')));assert(!await page.evaluate(()=>__forestScene.state.water));report.checks.push('default OFF without asset requests');
 await page.evaluate(async()=>{const a=__forestScene;await a.load();a.setVolumeExcluded(true);await a.loadRenderSlice();await a.showDragon(true,{nearSource:true});window.riverRefs=[];a.root.traverse(o=>{if(o.isMesh&&o.material.name==='river_flow')riverRefs.push({o,geometry:o.geometry,material:o.material,matrix:o.matrixWorld.toArray()});});});
 assert(await page.evaluate(()=>__forestScene.state.renderSlice));
 const views=[{name:'ground',source:true},{name:'orbit',position:[40,14,68],target:[19,4,47],fov:45},{name:'above',position:[23,45,58],target:[23,0,45],fov:45}];
 async function capture(v,stage){
  const result=await page.evaluate(v=>{
   const a=__forestScene,c=a.camera;
   if(v.source){const source=a.root.getObjectByName('Camera1');source.getWorldPosition(c.position);source.getWorldDirection(a.controls.target);a.controls.target.multiplyScalar(25).add(c.position);c.fov=source.fov;}
   else{c.position.fromArray(v.position);a.controls.target.fromArray(v.target);c.fov=v.fov;}
   c.updateProjectionMatrix();a.controls.update();
   const png=a.capture();
   return {png,parity:{position:c.position.toArray(),quaternion:c.quaternion.toArray(),projection:c.projectionMatrix.toArray(),target:a.controls.target.toArray(),fov:c.fov,dragon:a.dragon.group.matrixWorld.toArray(),time:a.state.time,baseline:a.inventory().baseline,volumeExcluded:a.state.volumeExcluded},inventory:a.inventory()};
  },v);
  const name=`${prefix}-${v.name}-${stage}.png`;writeFileSync(resolve(out,name),Buffer.from(result.png.split(',')[1],'base64'));delete result.png;result.file=name;report.pairs[v.name]??={};report.pairs[v.name][stage]=result;save();
 }
 for(const v of views)await capture(v,'before');
 const requests=report.requests.length;await page.evaluate(()=>__forestScene.setWater(true));assert.equal(report.requests.length,requests);report.water=await page.evaluate(()=>__forestScene.water.report);assert.equal(report.water.groundPopulated,report.water.groundSamples);
 for(const v of views){await capture(v,'after');assert.deepEqual(report.pairs[v.name].after.parity,report.pairs[v.name].before.parity);}
 report.checks.push('three exact camera/projection/dragon/time/light before-after pairs on authored mesh','terrain field fully populated with explicit neighbour-filled holes','enable has no external resource requests');
 await page.evaluate(()=>__forestScene.setWater(false));assert(await page.evaluate(()=>riverRefs.every(r=>r.o.geometry===r.geometry&&r.o.material===r.material&&JSON.stringify(r.o.matrixWorld.toArray())===JSON.stringify(r.matrix))));
 await capture(views[2],'restored');report.checks.push('reference material, geometry and matrices restored exactly');
 await page.evaluate(()=>__forestScene.dispose());report.disposed=await page.evaluate(()=>__forestScene.inventory());assert.equal(report.disposed.memory.textures,1);assert.equal(report.disposed.memory.geometries,56);report.checks.push('dispose restores retained dragon-only GPU baseline, no water targets');
 assert.equal(report.errors.length,0);assert.equal(report.consoleErrors.length,0);report.pass=true;
}catch(e){report.error=e.stack;report.pass=false;process.exitCode=1;}
finally{save();await browser.close();console.log(JSON.stringify({pass:report.pass,error:report.error,checks:report.checks}));}
process.exit(process.exitCode??0);
