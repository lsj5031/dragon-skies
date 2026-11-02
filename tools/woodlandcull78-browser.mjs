import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {launch} from './woodlanddepth71-browser.mjs';
const out=resolve(process.argv[2]),root=resolve(out,'..');mkdirSync(out,{recursive:true});
const active=JSON.parse(readFileSync(resolve(root,'active.json'))),release=JSON.parse(readFileSync(resolve(root,'release.json')));
assert(Date.now()/1000-active.started_at>=720);assert(release.verified);
const report={checks:[],captures:[],frames:[],errors:[]},save=()=>writeFileSync(resolve(out,'browser.json'),JSON.stringify(report,null,2));
const browser=await launch(),watch=setTimeout(()=>browser.process()?.kill('SIGTERM'),Math.max(1,(active.started_at+905)*1000-Date.now()));
process.once('SIGTERM',()=>browser.process()?.kill('SIGTERM'));
const hash=b=>createHash('sha256').update(b).digest('hex');
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{window.savedNativeRaf=requestAnimationFrame;requestAnimationFrame=()=>0;});
 await page.setRequestInterception(true);page.on('request',r=>r.url().includes('/@vite/client')?void r.respond({status:200,contentType:'application/javascript',body:'export const createHotContext=()=>({on(){},accept(){},dispose(){}});'}):void r.continue());
 page.on('pageerror',e=>report.errors.push(e.message));
 await page.goto('http://127.0.0.1:5351/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__canopy64',{timeout:30000,polling:100});
 await page.evaluate(()=>{
  const g=__canopy64.game,f=g.__world.map.group.getObjectByName('forest');
  window.original78={material:g.__world.map.terrain.material,geometry:g.__world.map.terrain.geometry,collision:g.__world.collision,matrices:JSON.stringify(Array.from(f.instanceMatrix.array))};
  window.proof78=()=>{
   const h=__canopy64,g=h.game,T=g.__three.THREE,c=g.__three.camera;c.updateMatrixWorld(true);h.trial.group.updateMatrixWorld(true);
   const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)),m=new T.Matrix4();
   let falseCulls=0,badBounds=0,wrongMatrices=0,submitted=0,visibleCells=0,actors=0;
   h.trial.group.children.filter(o=>o.userData.native78).forEach(b=>{
    const world=b.boundingSphere.clone().applyMatrix4(b.matrixWorld),visible=frustum.intersectsSphere(world);
    if(visible){visibleCells++;submitted+=b.count*(b.geometry.index?.count??b.geometry.attributes.position.count)/3;}
    b.userData.native78.indices.forEach((id,i)=>{
     b.getMatrixAt(i,m);const expected=new Float32Array(h.trial.state.woodland74.actors[id].native);
     if(m.elements.some((v,k)=>v!==expected[k]))wrongMatrices++;
     const sphere=b.geometry.boundingSphere.clone().applyMatrix4(m).applyMatrix4(b.matrixWorld);
     if(sphere.center.distanceTo(world.center)+sphere.radius>world.radius+1e-7)badBounds++;
     if(frustum.intersectsSphere(sphere)&&!visible)falseCulls++;actors++;
    });
   });
   return {falseCulls,badBounds,wrongMatrices,actors,submitted,visibleCells,camera:[c.position.toArray(),c.quaternion.toArray()],render:{...g.__three.renderer.info.render}};
  };
 });
 async function proof(label){const p=await page.evaluate(()=>proof78());assert.equal(p.falseCulls+p.badBounds+p.wrongMatrices,0);assert.equal(p.actors,800);report.frames.push({label,...p});save();}
 async function capture(name,route=false){
  const d=await page.evaluate(()=>{
   const h=__canopy64,g=h.game,r=g.__three.renderer,c=g.__three.camera,time=g.__setTime(0);r.getContext().finish();
   const gl=r.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info'),ferns=[];
   h.trial.group.traverse(o=>{if(o.isInstancedMesh&&o.name.includes('native-fern'))ferns.push(Array.from(o.instanceMatrix.array));});
   return {png:r.domElement.toDataURL('image/png'),state:{time,position:g.__dragon.state.position.toArray(),heading:g.__dragon.instance.flight.heading,camera:[c.position.toArray(),c.quaternion.toArray()],collision:g.__world.collision.triCount,showing:h.trial.state.showing,atlasOpen:g.__world.hud.atlasOpen},
    matched:{camera:[c.position.toArray(),c.quaternion.toArray(),c.projectionMatrix.toArray()],hero:[g.__dragon.instance.group.position.toArray(),g.__dragon.instance.group.quaternion.toArray(),{...g.__dragon.instance.controls}],body:Array.from(g.__dragon.instance.bodyMesh.geometry.attributes.position.array),lights:g.__three.scene.children.filter(o=>o.isLight).map(o=>[o.type,o.position.toArray(),o.color.toArray(),o.intensity]),ferns,actors:h.trial.state.woodland74.actors,floor:h.trial.state.woodland77},
    render:{...r.info.render},memory:{...r.info.memory},renderer:gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL??gl.RENDERER),partition:h.trial.state.woodland78};
  });
  const b=Buffer.from(d.png.split(',')[1],'base64');delete d.png;assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);
  d.matched.body=hash(JSON.stringify(d.matched.body));d.matched.ferns=hash(JSON.stringify(d.matched.ferns));
  const file=resolve(out,name+'.png');writeFileSync(file,b);const row={name,file,route,...d,sha256:hash(b),utc:new Date().toISOString()};report.captures.push(row);save();return row;
 }
 for(const view of ['whole','ground']){
  let baseline;
  for(const version of [77,78]){
   const s=await page.evaluate(async v=>{const h=__canopy64,s=await h.load({['woodland'+v]:true});if(s.status!=='loaded'||s.showing)throw Error(s.error??'load OFF failed');h.trial.show(true);return s;},version);
   assert.equal(s.triangles,12389464);
   await page.evaluate(v=>{const g=__canopy64.game;g.__setTime(0);g.__cam(...(v==='whole'?[[49,28,626],[24,12,586]]:[[31,12,609],[23,8,588]]));g.__three.renderer.getContext().finish();},view);
   const d=await capture(view+'-'+version);
   if(version===77)baseline=d;else{assert.deepEqual(d.matched,baseline.matched);assert.equal(d.sha256,baseline.sha256,'strict full canvas fidelity '+view);assert(d.render.triangles<baseline.render.triangles);await proof(view);report.checks.push('bit-identical '+view+' canvas, exact hero/floor/ferns/actors, reduced submitted triangles');save();}
  }
 }
 await page.evaluate(()=>{__canopy64.game.__cam([49,28,626],[24,12,586]);});
 const start=await capture('01-start',true);await proof('start');
 await page.click('#play');await page.keyboard.down('a');
 for(let i=1;i<=24;i++){
  await page.evaluate(()=>{const g=__canopy64.game;g.__advanceFrame(1/12);g.__three.renderer.getContext().finish();});
  await proof('turn-'+i);if(i%8===0)await capture('02-turn-'+i,true);
 }
 await page.keyboard.up('a');await page.click('#play');const turn=await capture('03-before-travel',true);assert(Math.abs(turn.state.heading-start.state.heading)>.05);
 const frame=page.frames().find(f=>f.parentFrame()===page.mainFrame());await frame.evaluate(()=>{requestAnimationFrame=savedNativeRaf;});
 await frame.click('canvas');await page.keyboard.press('m');await frame.waitForFunction('__world.hud.atlasReady',{timeout:15000,polling:100});
 const atlas=await capture('04-atlas',true);assert(atlas.state.atlasOpen);await proof('atlas');
 await frame.click('#atlas-destinations button[data-place="scarlet"]');
 await frame.waitForFunction(()=>Number(getComputedStyle(document.querySelector('#atlas')).opacity)<.01,{timeout:15000,polling:100});
 const arrival=await capture('05-scarlet-arrival',true);await proof('arrival');assert(Math.hypot(arrival.state.position[0]-turn.state.position[0],arrival.state.position[2]-turn.state.position[2])>100);
 await page.click('#play');
 for(let i=0;i<12;i++){await page.evaluate(()=>{const g=__canopy64.game;g.__advanceFrame(1/12);g.__three.renderer.getContext().finish();});await proof('resumed-'+i);}
 await page.click('#play');await capture('06-after-arrival-movement',true);
 const prior=JSON.parse(readFileSync(resolve(root,'../../parent-20261102-1438/B/travel/travel.json'))),route=report.captures.filter(c=>c.route);
 assert.equal(route.length,8);route.forEach((c,i)=>assert.deepEqual(c.state,prior.captures[i].state));
 report.checks.push('actual trusted24step turn, M/Scarlet and12resumed steps match77ordered states; zero false culls at every actual stepped camera');
 report.lifecycle=await page.evaluate(()=>{
  const h=__canopy64,g=h.game,f=g.__world.map.group.getObjectByName('forest'),cells=h.trial.group.children.filter(o=>o.userData.native78),counts=cells.map(o=>{const c={n:0};o.addEventListener('dispose',()=>c.n++);return c;});
  const restored=()=>g.__world.map.terrain.material===original78.material&&g.__world.map.terrain.geometry===original78.geometry&&g.__world.collision===original78.collision&&JSON.stringify(Array.from(f.instanceMatrix.array))===original78.matrices;
  h.show(false);const hidden=restored();h.dispose();h.dispose();return {hidden,disposed:restored(),once:counts.every(c=>c.n===1),batches:counts.length};
 });
 assert(report.lifecycle.hidden&&report.lifecycle.disposed&&report.lifecycle.once);assert.equal(report.errors.length,0);
 report.checks.push('OFF and idempotent dispose restore exact original terrain/forest/collision; all new native batch resources dispose once');report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{clearTimeout(watch);save();console.log(JSON.stringify({pass:report.pass,checks:report.checks,error:report.error}));const guard=setTimeout(()=>browser.process()?.kill('SIGTERM'),3000);try{await browser.close();}catch{}finally{clearTimeout(guard);}}
