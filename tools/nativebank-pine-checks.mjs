import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch} from './woodlanddepth71-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const report={checks:[],errors:[],consoleErrors:[],frames:[]},save=()=>writeFileSync(resolve(out,'checks.json'),JSON.stringify(report,null,2));
const browser=await launch(),deadline=setTimeout(async()=>{report.pass=false;report.error='Pine proof budget exceeded';save();await browser.close();process.exit(1);},110000);
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 page.on('pageerror',e=>report.errors.push(e.stack));page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});
 await page.goto('http://127.0.0.1:5351/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});await page.waitForFunction('window.__canopy64',{polling:100,timeout:60000});
 async function capture(name){
  const row=await page.evaluate(()=>{
   const e=__canopy64,g=e.game,{scene,camera,renderer}=g.__three,rig=[],lights=[],trees=[];
   g.__dragon.group.traverse(o=>rig.push(o.matrixWorld.toArray()));
   scene.traverse(o=>{if(o.isLight)lights.push({type:o.type,matrix:o.matrixWorld.toArray(),color:o.color.toArray(),intensity:o.intensity});});
   e.trial?.root.getObjectByName('native_bank_authored_trees')?.traverse(o=>{if(o.isMesh)trees.push({geometry:o.geometry.uuid,matrix:o.matrixWorld.toArray(),positions:o.geometry.attributes.position.count,indices:o.geometry.index.count,material:o.material.name});});
   const proof={time:g.__advanceFrame(0),camera:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray(),rig,lights,trees,environment:scene.environment?.uuid,intensity:scene.environmentIntensity,exposure:renderer.toneMappingExposure,collision:g.__world.collision.triCount};
   renderer.render(scene,camera);renderer.getContext().finish();
   return {png:renderer.domElement.toDataURL('image/png'),proof,memory:{...renderer.info.memory},render:{...renderer.info.render},state:e.trial?.state,programFailures:renderer.info.programs.filter(p=>p.diagnostics?.runnable===false).length};
  });
  writeFileSync(resolve(out,name+'.png'),Buffer.from(row.png.split(',')[1],'base64'));delete row.png;report.frames.push({name,...row});save();assert.equal(row.programFailures,0);return row;
 }
 report.baseline=await capture('pine-00-reference');
 await page.evaluate(()=>{const g=__canopy64.game;g.__pause(true);window.pineRefs={geometry:g.__world.map.terrain.geometry,material:g.__world.map.terrain.material,collision:g.__world.collision,descriptors:Object.getOwnPropertyDescriptors(g.__world.collision),forest:g.__world.map.group.getObjectByName('forest').instanceMatrix.array.slice()};});
 await page.evaluate(()=>__canopy64.load({nativeBank:true,nativePineTranslucency:true}));assert.equal(await page.evaluate(()=>__canopy64.trial.state.status),'loaded');
 await page.evaluate(()=>{__canopy64.trial.setPineTranslucency(false);__canopy64.show(true);});
 const views={whole:[[49,28,626],[24,12,586]],bank:[[28,15,599],[23,12,584]]};
 async function view(args){await page.evaluate(([position,look])=>{const g=__canopy64.game,{camera,camRig}=g.__three;camRig.mode='manual';camera.position.fromArray(position);camera.lookAt(...look);camera.updateMatrixWorld(true);},args);}
 for(const [name,args] of Object.entries(views)){await view(args);report['before'+name]=await capture('pine-before-'+name);}
 await page.evaluate(()=>__canopy64.trial.setPineTranslucency(true));
 for(const [name,args] of Object.entries(views)){await view(args);report['after'+name]=await capture('pine-after-'+name);assert.deepEqual(report['before'+name].proof,report['after'+name].proof);assert.deepEqual(report['before'+name].memory,report['after'+name].memory);}
 report.checks.push('exact camera/projection/time/complete rig/lights/environment/exposure/tree geometry+matrices/collision parity, same resources; only missing source pine BTDF toggled');
 assert.equal(report.afterbank.state.pineTranslucency.sourceWeight,.4);assert.equal(report.afterbank.state.trees.uniqueTrees,5);assert.equal(report.afterbank.state.collision.nativeWoodTriangles,24326);
 report.checks.push('source .5*.8 coefficient, source sRGB mask, unchanged five occupied trees and24326wood triangles');
 await page.evaluate(async()=>{__canopy64.dispose();__canopy64.dispose();await __canopy64.trial.settled;});
 report.restored=await page.evaluate(()=>{const g=__canopy64.game,r=pineRefs,c=g.__world.collision;return g.__world.map.terrain.geometry===r.geometry&&g.__world.map.terrain.material===r.material&&c===r.collision&&Object.entries(r.descriptors).every(([k,d])=>Object.getOwnPropertyDescriptor(c,k)?.value===d.value)&&g.__world.map.group.getObjectByName('forest').instanceMatrix.array.every((v,i)=>v===r.forest[i]);});assert(report.restored);
 report.disposed=await capture('pine-disposed');assert.deepEqual(report.disposed.memory,report.baseline.memory);assert.equal(report.disposed.state.ownership.live,0);assert.equal(report.disposed.state.ownership.registered,report.disposed.state.ownership.released);
 report.checks.push('new mask bitmap/material program releases with all original references/descriptors and renderer objects restored');
 assert.equal(report.errors.length,0);assert(!report.consoleErrors.some(e=>!e.includes('404')));report.pass=true;
}catch(e){report.pass=false;report.error??=e.stack;process.exitCode=1;}
finally{clearTimeout(deadline);save();await browser.close();console.log(JSON.stringify({pass:report.pass,error:report.error,checks:report.checks}));}
