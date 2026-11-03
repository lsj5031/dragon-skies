import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch} from './woodlanddepth71-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const groundTrial=process.argv.includes('--ground-transition');
const report={checks:[],errors:[],consoleErrors:[],frames:[],requests:[]},save=()=>writeFileSync(resolve(out,'checks.json'),JSON.stringify(report,null,2));
const started=Date.now(),browser=await launch();
const hard=setTimeout(()=>browser.process()?.kill('SIGTERM'),239000);
const deadline=setTimeout(async()=>{report.error='Grove browser230second deadline';report.pass=false;save();await browser.close();},230000);
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 page.on('pageerror',e=>report.errors.push(e.stack));page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});page.on('request',r=>report.requests.push(r.url()));
 await page.goto('http://127.0.0.1:5351/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});await page.waitForFunction('window.__canopy64',{polling:100,timeout:60000});
 await page.evaluate(()=>{
  const p=__canopy64.game.__three.THREE.BufferGeometry.prototype,add=p.addEventListener,remove=p.removeEventListener,dispose=p.dispose,rows=new Map();
  const row=g=>{if(!rows.has(g))rows.set(g,{uuid:g.uuid,id:g.id,type:g.type,name:g.name,positions:g.attributes.position?.count,indices:g.index?.count,gpu:!!g._listeners?.dispose?.some(f=>f.name==='onGeometryDispose'),events:[],owners:[]});return rows.get(g);};
  p.addEventListener=function(type,listener){if(type==='dispose'&&listener.name==='onGeometryDispose'){const r=row(this);r.gpu=true;r.events.push({event:'GPU register',phase:window.groveAuditPhase,stack:new Error().stack});}return add.call(this,type,listener);};
  p.removeEventListener=function(type,listener){if(type==='dispose'&&listener.name==='onGeometryDispose'){const r=row(this);r.gpu=false;r.events.push({event:'GPU release',phase:window.groveAuditPhase});}return remove.call(this,type,listener);};
  p.dispose=function(){row(this).events.push({event:'dispose called',phase:window.groveAuditPhase,stack:new Error().stack});return dispose.call(this);};
  window.groveAudit={rows,tag(phase){window.groveAuditPhase=phase;__canopy64.game.__three.scene.traverse(o=>{if(o.geometry){const r=row(o.geometry),path=[];for(let p=o;p;p=p.parent)path.unshift((p.name||p.type)+'#'+p.id);const owner=path.join('/');if(!r.owners.includes(owner))r.owners.push(owner);}});},snapshot(){return [...rows.values()];}};groveAudit.tag('baseline');
 });
 assert(!report.requests.some(u=>u.includes('/__forestscene/')));report.checks.push('grove default OFF, original game boots without native source requests');
 await page.evaluate(()=>{const g=__canopy64.game,advance=g.__advanceFrame;g.__groveProofTime=advance(0);g.__advanceFrame=(...args)=>g.__groveProofTime=advance(...args);});
 const views={whole:[[57,42,643],[22,20,587]],near:[[36,22,608],[20,21,585]],...(groundTrial?{boundary:[[48,15,620],[24,9,599]]}:{})};
 async function view(args){await page.evaluate(([position,look])=>{const g=__canopy64.game,{camera,camRig}=g.__three;g.__pause(true);camRig.mode='manual';camera.position.fromArray(position);camera.lookAt(...look);camera.updateMatrixWorld(true);},args);}
 async function capture(name){
  const row=await page.evaluate(()=>{
   const e=__canopy64,g=e.game,{scene,camera,renderer}=g.__three,rig=[],lights=[];
   g.__dragon.group.traverse(o=>rig.push(o.matrixWorld.toArray()));scene.traverse(o=>{if(o.isLight)lights.push({type:o.type,matrix:o.matrixWorld.toArray(),color:o.color.toArray(),intensity:o.intensity});});
   const proof={time:g.__groveProofTime,camera:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray(),rig,lights,environment:scene.environment?.uuid,intensity:scene.environmentIntensity,exposure:renderer.toneMappingExposure};
   renderer.render(scene,camera);renderer.getContext().finish();
   return {png:renderer.domElement.toDataURL('image/png'),proof,memory:{...renderer.info.memory},render:{...renderer.info.render},state:e.trial?.state,position:g.__dragon.state.position.toArray(),programFailures:renderer.info.programs.filter(p=>p.diagnostics?.runnable===false).length};
  });
  writeFileSync(resolve(out,name+'.png'),Buffer.from(row.png.split(',')[1],'base64'));delete row.png;report.frames.push({name,...row});save();assert.equal(row.programFailures,0);return row;
 }
 for(const [name,args] of Object.entries(views)){await view(args);report['before'+name]=await capture('grove-before-'+name);}
 // Both required original views precede the lifecycle. The near view can
 // upload an original mesh not visible in the whole view; it is not trial-owned.
 report.baseline=await page.evaluate(()=>{groveAudit.tag('before native load');return {memory:{...__canopy64.game.__three.renderer.info.memory},gpuGeometryIDs:groveAudit.snapshot().filter(r=>r.gpu).map(r=>r.uuid).sort()};});save();
 await page.evaluate(()=>{const g=__canopy64.game,geometries=new Map();g.__three.scene.traverse(o=>{if(o.geometry)geometries.set(o.geometry,{name:o.name,cached:!!o.geometry._listeners?.dispose?.length});});window.groveRefs={geometry:g.__world.map.terrain.geometry,material:g.__world.map.terrain.material,collision:g.__world.collision,descriptors:Object.getOwnPropertyDescriptors(g.__world.collision),forest:g.__world.map.group.getObjectByName('forest').instanceMatrix.array.slice(),geometries};});
 const loadStart=Date.now();await page.evaluate(()=>{groveAudit.tag('load');return __canopy64.load({nativeBank:true,nativeGrove:true,timeoutMs:100000});});report.loadMilliseconds=Date.now()-loadStart;report.loaded=await page.evaluate(()=>__canopy64.trial.state);save();assert.equal(report.loaded.status,'loaded',report.loaded.error);
 assert(report.loaded.trees.trees.some(t=>t.source.includes('pine_04')&&t.woodTriangles>0));assert.equal(report.loaded.grove.radius,18);assert.equal(report.loaded.grove.water,false);
 if(groundTrial){
  await page.evaluate(()=>{__canopy64.trial.setGroundTransition(false);__canopy64.trial.show(true);});
  report.transitionBefore={};for(const [name,args] of Object.entries(views)){await view(args);report.transitionBefore[name]=await capture('d476480-before-'+name);}
  await page.evaluate(()=>__canopy64.trial.setGroundTransition(true));
 }
 await page.evaluate(()=>{__canopy64.trial.show(true);groveAudit.tag('active');});
 for(const [name,args] of Object.entries(views)){await view(args);report['after'+name]=await capture('grove-after-'+name);assert.deepEqual(report['before'+name].proof,report['after'+name].proof);}
 report.checks.push('loaded real mature pine and original36m core ground/vegetation, exact whole/near camera projection time complete rig lights environment exposure parity');save();
 if(groundTrial){
  for(const name of Object.keys(views))assert.deepEqual(report.transitionBefore[name].proof,report['after'+name].proof);
  report.groundBoundary=await page.evaluate(()=>{
   const g=__canopy64.game,T=g.__three.THREE,terrain=g.__world.map.terrain,c=g.__world.collision,ray=new T.Raycaster(),samples=[];let maxError=0;
   for(const x of [2,5,10,23,36,42,44])for(const z of [567,570,576,588,600,607,609]){ray.set(new T.Vector3(x,1000,z),new T.Vector3(0,-1,0));const y=ray.intersectObject(terrain)[0].point.y,error=Math.abs(y-c.contactHeight(x,z,y+.01));maxError=Math.max(maxError,error);samples.push({x,z,y,error});}
   let maxRootError=0;const sampler=__canopy64.trial.root.children.find(o=>o.name==='terrain_main');for(const tree of __canopy64.trial.state.trees.trees){const [x,,z]=tree.gameRoot;ray.set(new T.Vector3(x,1000,z),new T.Vector3(0,-1,0));maxRootError=Math.max(maxRootError,Math.abs(ray.intersectObject(terrain)[0].point.y-ray.intersectObject(sampler)[0].point.y));}
   return {samples,maxError,maxRootError,groups:terrain.geometry.groups.length,transition:__canopy64.trial.state.groundTransition};
  });save();assert(report.groundBoundary.maxError<1e-4);assert(report.groundBoundary.maxRootError<1e-4);assert.equal(report.groundBoundary.groups,1);report.checks.push('matched d476480 whole/near/oblique boundary originals; one ground material,49render/collision boundary probes and55original tree supports agree');
 }
 report.collision=await page.evaluate(()=>{
  const e=__canopy64,g=e.game,T=g.__three.THREE,c=g.__world.collision,root=e.trial.root.getObjectByName('native_bank_authored_trees'),wood=[],leaves=[];
  root.traverse(o=>{if(o.isMesh)(['pine_bark','pine_trunk_04','fir_bark','fir_sapling_branches'].includes(o.material.name)?wood:leaves).push(o);});
  let fits=0,maxError=0,contacts=0,passable=0;const a=new T.Vector3(),b=new T.Vector3(),v=new T.Vector3();
  function centres(o,count,visit){const p=o.geometry.attributes.position,ix=o.geometry.index,step=Math.ceil(ix.count/3/count);for(let i=0;i<ix.count;i+=3*step){a.fromBufferAttribute(p,ix.getX(i)).applyMatrix4(o.matrixWorld);b.fromBufferAttribute(p,ix.getX(i+1)).applyMatrix4(o.matrixWorld);v.fromBufferAttribute(p,ix.getX(i+2)).applyMatrix4(o.matrixWorld).add(a).add(b).multiplyScalar(1/3);visit(v.clone());}}
  for(const o of wood){let positive=false;centres(o,3,p=>{const d=c.nearest(p,.001);if(d<0)throw Error('Visible wood missing from game collision');fits++;maxError=Math.max(maxError,d);if(!positive){const q=p.clone();c.projectSphere(q,.04);if(q.distanceTo(p)<.035)throw Error('Visible wood contact failed');contacts++;positive=true;}});}
  for(const o of leaves.filter(o=>o.material.alphaHash))centres(o,4,p=>{if(c.nearest(p,.12)>=0||c.insideAbove(p))return;const q=p.clone();c.projectSphere(q,.04);if(q.distanceTo(p)>1e-8)throw Error('Foliage-only invisible barrier');passable++;});
  return {fits,maxError,contacts,passable,woodMeshes:wood.length};
 });assert(report.collision.fits>100&&report.collision.maxError<1e-8&&report.collision.contacts===report.collision.woodMeshes&&report.collision.passable>30);report.checks.push('actual game index matches visible material-separated wood and leaves foliage-only space passable');save();
 if(!process.argv.includes('--boundary-only')){
 const frame=page.frames().find(f=>f!==page.mainFrame()&&f.url().includes('q=high'));await frame.click('canvas');await page.evaluate(()=>{__canopy64.game.__teleport(26,32,614,Math.PI);__canopy64.game.__pause(true);});await page.keyboard.down('s');report.route=[];
 for(let i=0;i<3;i++){const sample=await page.evaluate(steps=>{const g=__canopy64.game,r=g.__three.renderer,render=r.render;let clearance=Infinity;r.render=()=>{};try{g.__pause(false);for(let j=0;j<steps;j++){g.__advanceFrame(1/60);const p=g.__dragon.state.position;clearance=Math.min(clearance,p.y-g.__world.collision.contactHeight(p.x,p.z,p.y)-3.4);}}finally{r.render=render;g.__pause(true);}return {position:g.__dragon.state.position.toArray(),minimumSampledBodyClearance:steps?clearance:null,input:{...g.__world.input.state}};},i?45:0);report.route.push(sample);await capture('grove-play-'+i);}
 await page.keyboard.up('s');assert(report.route[0].position[2]>610&&report.route.at(-1).position[2]<606);assert(report.route.slice(1).every(r=>r.minimumSampledBodyClearance>=-1e-4));report.checks.push('three ordered actual S-key frames move from original exterior into grove with sampled body clearance, not continuous full-rig proof');save();
 }
 report.geometryBeforeDispose=await page.evaluate(()=>{groveAudit.tag('before dispose');return groveAudit.snapshot();});save();
 await page.evaluate(async()=>{groveAudit.tag('dispose');const t=__canopy64.trial;t.dispose();t.dispose();await t.settled;groveAudit.tag('disposed');});
 report.restored=await page.evaluate(()=>{const g=__canopy64.game,r=groveRefs,c=g.__world.collision;return g.__world.map.terrain.geometry===r.geometry&&g.__world.map.terrain.material===r.material&&c===r.collision&&Object.entries(r.descriptors).every(([k,d])=>Object.getOwnPropertyDescriptor(c,k)?.value===d.value)&&g.__world.map.group.getObjectByName('forest').instanceMatrix.array.every((v,i)=>v===r.forest[i]);});assert(report.restored);
 report.disposed=await capture('grove-disposed');report.geometryAfterDispose=await page.evaluate(()=>groveAudit.snapshot());report.newlyCachedOriginalGeometries=await page.evaluate(()=>[...groveRefs.geometries].filter(([geometry,before])=>!before.cached&&geometry._listeners?.dispose?.length).map(([geometry,before])=>({uuid:geometry.uuid,name:before.name})));save();assert.deepEqual(report.disposed.memory,report.baseline.memory);assert.deepEqual(report.geometryAfterDispose.filter(r=>r.gpu).map(r=>r.uuid).sort(),report.baseline.gpuGeometryIDs);assert.equal(report.disposed.state.ownership.live,0);assert.equal(report.disposed.state.ownership.registered,report.disposed.state.ownership.released);report.checks.push('repeated dispose restores exact original terrain/material/collision descriptors/forest, exact pre-load renderer counts AND geometry identities');
 report.leakControl=await page.evaluate(()=>{
  const {THREE:T,renderer,scene,camera}=__canopy64.game.__three,geometry=new T.BoxGeometry(.01,.01,.01),material=new T.MeshBasicMaterial(),mesh=new T.Mesh(geometry,material),direction=new T.Vector3();camera.getWorldDirection(direction);mesh.position.copy(camera.position).add(direction);scene.add(mesh);
  try{groveAudit.tag('injected leak control');renderer.render(scene,camera);renderer.getContext().finish();return {memory:{...renderer.info.memory},uuid:geometry.uuid};}
  finally{mesh.removeFromParent();geometry.dispose();material.dispose();}
 });assert.throws(()=>assert.deepEqual(report.leakControl.memory,report.baseline.memory),{code:'ERR_ASSERTION'});assert.equal(report.leakControl.memory.geometries,report.baseline.memory.geometries+1);report.leakControlRestored=await page.evaluate(()=>({...__canopy64.game.__three.renderer.info.memory}));assert.deepEqual(report.leakControlRestored,report.baseline.memory);report.checks.push('injected real GPU geometry residue fails the same exact equality assertion; explicit control disposal restores baseline');
 assert.equal(report.errors.length,0);assert(!report.consoleErrors.some(s=>!s.includes('404')));report.pass=true;
}catch(e){report.pass=false;report.error??=e.stack;process.exitCode=1;}
finally{clearTimeout(deadline);report.elapsedMilliseconds=Date.now()-started;save();await browser.close();clearTimeout(hard);console.log(JSON.stringify({pass:report.pass,error:report.error,checks:report.checks}));}
