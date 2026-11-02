import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch} from './woodlanddepth71-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});const report={checks:[],errors:[],cases:[]},save=()=>writeFileSync(resolve(out,'lifecycle.json'),JSON.stringify(report,null,2)),browser=await launch();
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&m.text().includes('THREE.WebGLProgram'))report.errors.push(m.text());});
 let fault='none';const held=new Set();await page.setRequestInterception(true);page.on('request',r=>{
  if(r.url().includes('/@vite/client'))return void r.respond({status:200,contentType:'application/javascript',body:'export const createHotContext=()=>({on(){},accept(){},dispose(){}});'});
  if(r.url().includes('/woodland103/rock_moss_set_02/textures/rock_moss_set_02_rough_1k.jpg')){if(fault==='http')return void r.respond({status:404,body:'missing'});if(fault==='decode')return void r.respond({status:200,body:'invalid'});if(fault==='hold'){held.add(r);return;}}
  void r.continue();
 });
 await page.goto('http://127.0.0.1:5351/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});await page.waitForFunction('window.__canopy64',{timeout:90000,polling:100});
 report.owner=await page.evaluate(async()=>{
  const h=__canopy64,g=h.game,c=g.__world.collision,t=g.__world.map.terrain,r=g.__three.renderer,coast=g.__world.map.coast.group;await c.assetsReady;
  const {probeMotion107}=await import('/tools/woodland107-motion.mjs');
  const descriptors=Object.getOwnPropertyDescriptors(c),material=t.material,geometry=t.geometry,roots=coast.children.map(root=>({root,visible:root.visible,matrix:Array.from(root.matrixWorld.elements)}));
  window.exact107=()=>t.material===material&&t.geometry===geometry&&Object.entries(descriptors).every(([k,d])=>{const a=Object.getOwnPropertyDescriptor(c,k);return a.value===d.value&&a.get===d.get;})&&roots.every(x=>x.root.visible===x.visible&&x.matrix.every((v,i)=>v===x.root.matrixWorld.elements[i]));
  const baseline=await h.load({woodland105:true});if(baseline.status!=='loaded')throw Error(baseline.error);const prior=baseline.woodland105;
  const s=await h.load({woodland107:true});if(s.status!=='loaded'||!exact107())throw Error(s.error??'107 loadOFF changed world');
  const q=s.woodland107,p=q.replacement,formation=h.trial.group.getObjectByName('woodland107-authored-formations');
  if(JSON.stringify(q.cover.placements)!==JSON.stringify(prior.cover.placements)||JSON.stringify(q.contacts.placements)!==JSON.stringify(prior.contacts.placements))throw Error('107 plants/small-rock placements changed');
  if(p.meshes!==7||p.maximumFitError>1e-7||p.removedOldSurfaceProbesPerRoot.some(n=>n<10)||p.placements.some(x=>x.baseMaximum>-.119||x.maximum<.5))throw Error('107 collider/contact fit');
  h.show(true);h.show(true);g.__cam();r.getContext().finish();
  if(c.triCount!==p.collisionAfter||c.resolve===descriptors.resolve.value||roots[0].root.visible||!roots[1].root.visible||roots[2].root.visible||!formation.visible)throw Error('107 render/collision not installed together');
  const motion=probeMotion107(c,formation.children);
  const hash=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength))),v=>v.toString(16).padStart(2,'0')).join('');
  const hashes=[];
  for(const m of formation.children){const small=h.trial.group.getObjectByName('woodland103-pine-forest-contact').children.find(o=>o.name.startsWith('woodland103-rock-'+m.name.split('-').at(-1)+'-'));if(m.geometry!==small.geometry||m.material!==small.material||m.customDepthMaterial!==small.customDepthMaterial)throw Error('107 source not exact borrowed native mesh/PBR');hashes.push({name:m.name,position:await hash(m.geometry.attributes.position.array),normal:await hash(m.geometry.attributes.normal.array),uv:await hash(m.geometry.attributes.uv.array),index:await hash(m.geometry.index.array)});}
  // Re-render synchronously after async source hashing, before PNG readback.
  g.__cam();r.getContext().finish();const finalPNG=r.domElement.toDataURL('image/png');
  h.show(false);if(!exact107())throw Error('107 hide failed reverse collision restoration');h.show(true);g.__cam();h.dispose();h.dispose();if(!exact107())throw Error('107 dispose restoration');
  const combined=await h.load({woodland107:true,woodland87:true});if(combined.status!=='loaded')throw Error(combined.error);
  h.show(true);const optionalTrunk={before:combined.woodland107.replacement.collisionBefore,after:c.triCount,addedComparedToPlain:c.triCount-p.collisionAfter};
  if(optionalTrunk.addedComparedToPlain<=0||!combined.woodland87.collision.active)throw Error('107 optional trunk not composed into sole index');
  h.dispose();if(!exact107())throw Error('107 optional trunk restoration');
  const second=await h.load({woodland107:true});h.show(true);r.domElement.dispatchEvent(new Event('webglcontextlost'));if(second.status!=='disposed'||!exact107())throw Error('107 context restoration');
  return {state:q,motion,optionalTrunk,sourceHashes:hashes,plantsAndSmallRocksExact:true,loadOffHideDisposeContextDescriptorsExact:true,finalPNG};
 });
 writeFileSync(resolve(out,'whole-final107.png'),Buffer.from(report.owner.finalPNG.split(',')[1],'base64'));delete report.owner.finalPNG;
 report.checks.push('loadOFF exact','103plants/smallrocks exact','native authored geometry/PBR/depth exact','buried base band','numeric collider fit','old slab probes absent','atomic render/collision show','repeat/hide/dispose/context exact','optional87trunk in sole index and exact disposal');
 for(const kind of ['http','decode','hold']){fault=kind;const start=Date.now(),item=await page.evaluate(async()=>{const h=__canopy64,s=await h.load({woodland107:true});return {status:s.status,error:s.error,exact:exact107(),attached:!!h.trial.group.parent};});assert.equal(item.status,'fallback');assert(item.exact&&!item.attached);report.cases.push({kind,elapsedMs:Date.now()-start,...item});report.checks.push(kind+' fallback exact');}
 assert(await page.evaluate(async()=>{const p=__canopy64.load({woodland107:true});__canopy64.dispose();await p;return exact107()&&__canopy64.trial.state.status==='disposed';}));report.checks.push('pending cancel exact');
 await Promise.allSettled([...held].map(r=>r.abort()));held.clear();
 assert.equal(report.errors.length,0);report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}finally{
 let timer;try{await Promise.race([browser.close(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('107 browser close exceeded5s')),5000);})]);report.browserCloseCompleted=true;}
 catch(e){report.pass=false;report.error=(report.error??'')+'\n'+e.stack;process.exitCode=1;browser.process()?.kill('SIGTERM');}
 finally{clearTimeout(timer);}
 report.activeResourceTypesAtCLIEnd=process.getActiveResourcesInfo();save();console.log(JSON.stringify({pass:report.pass,error:report.error,checks:report.checks,browserCloseCompleted:report.browserCloseCompleted}));
}
// Same finite CLI termination as the established capture/resource adapters.
// Only reached after all assertions and bounded browser.close have settled.
process.exit(process.exitCode??0);
