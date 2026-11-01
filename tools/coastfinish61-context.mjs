import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {launch} from './atrium36-browser.mjs';

const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const report={stages:[],errors:[],prewarm:false,ownerPath:'main.js sceneAsset=shoreground58',
  renderer:'Headless Chrome / SwiftShader; no GPU/FPS claim',captures:[],sources:{}};
for(const path of ['src/main.js','src/assettrial/shoreground58.js','src/assettrial/shorecoherence60.js',
  'src/assettrial/coastfinish61.js','src/assettrial/shorematerial56.js','src/world/ocean.js',
  'src/world/map.js','src/world/collision.js','src/dragon/flight.js','src/dragon/dragon.js'])
  report.sources[path]=createHash('sha256').update(readFileSync(new URL('../'+path,import.meta.url))).digest('hex');
const save=(stage,data)=>{report.stages.push({stage,time:Date.now(),data});
  writeFileSync(resolve(out,'context.json'),JSON.stringify(report,null,2));console.log(stage);};
const browser=await launch();
let last=Date.now();const start=last;
const watch=setInterval(()=>{if(Date.now()-last>480000||Date.now()-start>1200000)void browser.close();},1000);
try{
  const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
  page.on('pageerror',e=>report.errors.push(e.message));
  await page.exposeFunction('recordStage',(s,d)=>{last=Date.now();save(s,d);});
  await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
  await page.setRequestInterception(true);
  page.on('request',r=>{
    if(r.url().includes('/@vite/client'))return void r.respond({status:200,contentType:'application/javascript',body:'export const createHotContext=()=>({on(){},accept(){},dispose(){}});'});
    void r.continue();
  });
  save('navigate');
  await page.goto('http://127.0.0.1:5325/?q=high&sceneAsset=shoreground58',{waitUntil:'domcontentloaded'});
  await page.waitForFunction('window.__ready && window.__shoreGround58',{timeout:90000,polling:100});
  const state=await page.evaluate(()=>__shoreGround58.ready);save('loaded',state);assert.equal(state.status,'loaded');
  await page.evaluate(()=>{__pause(true);__teleport(-380,__ground(-380,460)+12,465,Math.PI);
    __view('threeBack',21,40,true);__cam([-350,47,503],[-400,8,448]);});
  const png=resolve(out,'coast.png');await page.screenshot({path:png});
  save('original',{file:png,sha256:createHash('sha256').update(readFileSync(png)).digest('hex'),viewport:[1600,900]});
  if(process.argv[3]==='captures'){
    const stable=()=>page.evaluate(async()=>{
      const hash=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
        new Uint8Array(a.buffer,a.byteOffset,a.byteLength)))).map(v=>v.toString(16).padStart(2,'0')).join('');
      const geometry=async g=>Object.fromEntries(await Promise.all(
        [...Object.entries(g.attributes),['index',g.index]].map(async([k,a])=>[k,await hash(a.array)])));
      const t=__shoreGround58,forest=__world.map.group.getObjectByName('forest'),sources=[];
      for(const root of [t.group,t.coast.warm.group,__world.map.coast.group]){
        let mesh;root.traverse(o=>{if(o.isMesh)mesh=o;});sources.push(await geometry(mesh.geometry));
      }
      return {sources,terrain:await geometry(__world.map.terrain.geometry),
        forest:{matrix:await hash(forest.instanceMatrix.array),color:await hash(forest.instanceColor.array),
          count:forest.count,visible:forest.visible},placements:t.coast.state.placements};
    });
    report.before=await stable();
    for(const [name,p,l] of [
      ['whole',[-358,28,474],[-387,16,458]],['coast',[-350,47,503],[-400,8,448]],
      ['ground',[-387,15,491],[-401,8,454]]]){
      await page.evaluate(([p,l])=>__cam(p,l),[p,l]);const states=[];
      for(const on of [false,true]){
        const state=await page.evaluate(on=>{
          __shoreGround58.refinement.transition.show(on);__cam();
          const d=__dragon.instance,c=__three.camera,light=__three.scene.children.find(o=>o.name==='atriumlight37-sun');
          return {time:__setTime(0),root:d.group.position.toArray(),quaternion:d.group.quaternion.toArray(),
            body:Array.from(d.bodyMesh.geometry.attributes.position.array),controls:{...d.controls},
            camera:[c.position.toArray(),c.quaternion.toArray(),c.fov],
            light:{position:light.position.toArray(),color:light.color.toArray(),intensity:light.intensity},
            triangles:__world.collision.triCount};
        },on);
        state.body=createHash('sha256').update(JSON.stringify(state.body)).digest('hex');
        const file=resolve(out,`${name}-${on?'after':'before'}.png`);await page.screenshot({path:file});
        report.captures.push({name:`${name}-${on?'after':'before'}`,file,state,
          sha256:createHash('sha256').update(readFileSync(file)).digest('hex')});
        states.push(state);save(name+'-'+on);
      }
      assert.deepEqual(states[0],states[1]);
    }
    report.after=await stable();assert.deepEqual(report.before,report.after);
  }
  report.result=await page.evaluate(async()=>{
    const {renderer,scene,camera}=__three,canvas=renderer.domElement,t=__shoreGround58;
    const ext=renderer.getContext().getExtension('WEBGL_lose_context');
    const transition=t.refinement.transition;
    const counts={material:0,texture:0};
    transition?.material.addEventListener('dispose',()=>counts.material++);
    transition?.material.uniforms.uShoreSand.value.addEventListener('dispose',()=>counts.texture++);
    assertExtension();
    function assertExtension(){if(!ext)throw Error('WEBGL_lose_context unsupported');}
    const event=name=>new Promise((yes,no)=>{
      const timer=setTimeout(()=>no(Error(name+' timeout after 10000ms')),10000);
      canvas.addEventListener(name,()=>{clearTimeout(timer);void recordStage(name);yes();},{once:true});
    });
    await recordStage('before-loss',{status:t.state.status});
    const lost=event('webglcontextlost');ext.loseContext();await lost;
    await recordStage('after-loss',{status:t.state.status,disposals:t.state.disposals,
      refinement:t.refinement.sand.state,visible:t.group.visible});
    const restored=event('webglcontextrestored');setTimeout(()=>ext.restoreContext(),100);await restored;
    await recordStage('before-restored-render');
    renderer.render(scene,camera);
    await recordStage('after-restored-render');
    return {status:t.state.status,disposals:t.state.disposals,visible:t.group.visible,
      glError:renderer.getContext().getError(),transition:transition?.state,counts,
      waterRestored:__world.ocean.mesh.material!==transition?.material};
  });
  assert.equal(report.result.status,'disposed');assert.equal(report.result.disposals,1);
  assert.equal(report.result.visible,false);assert.equal(report.result.glError,0);
  assert.equal(report.result.transition.disposals,1);
  assert.deepEqual(report.result.counts,{material:1,texture:1});
  assert(report.result.waterRestored);
  assert.deepEqual(report.errors,[]);report.status='PASS';save('complete');
}catch(e){report.status='FAIL';report.error=e.stack;save('failed');process.exitCode=1;}
finally{clearInterval(watch);await browser.close();}
