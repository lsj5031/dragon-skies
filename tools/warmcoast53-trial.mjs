import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { launch, open } from './atrium36-browser.mjs';
process.env.ORIGIN = 'http://127.0.0.1:5307';
const out = resolve(process.argv[2]); mkdirSync(out, { recursive: true });
const hash = x => createHash('sha256').update(x).digest('hex');
const report = { viewport:[1600,900], renderer:'Headless Chrome / SwiftShader, not GPU/FPS evidence',captures:[],checks:[],errors:[] };
report.sources=Object.fromEntries(['src/main.js','src/assettrial/warmcoast53.js',
  'src/world/landform-trial.js','src/assettrial/atriumlight37.js',
  'src/dragon/flight.js','src/world/collision.js','src/dragon/anatomy.js',
  'tools/warmcoast53-trial.mjs'].map(p=>[p,hash(readFileSync(new URL('../'+p,import.meta.url)))]));
const start=Date.now(); let progress=start;
const save = stage => { progress=Date.now(); writeFileSync(resolve(out,'evidence.json'),JSON.stringify(report,null,2)); console.log(stage); };
const browser=await launch();
const watchdog=setInterval(()=>{if(Date.now()-progress>480000||Date.now()-start>1200000) void browser.close();},1000);
try {
  const page=await open(browser,'/?q=high&sceneAsset=warmcoast53');
  page.on('pageerror',e=>report.errors.push(e.message));
  await page.waitForFunction('!!window.__warmCoast53',{timeout:90000});
  report.loaded=await page.evaluate(()=>__warmCoast53.ready);
  assert.equal(report.loaded.status,'loaded');
  assert.equal(await page.evaluate(()=>__world.map.coast.state.status),'loaded');
  save('loaded');
  report.world=await page.evaluate(async()=>{
    const sha=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
      new Uint8Array(a.buffer,a.byteOffset,a.byteLength)))).map(b=>b.toString(16).padStart(2,'0')).join('');
    const terrain=__world.map.terrain, forest=__world.map.group.getObjectByName('forest');
    const result={terrain:await sha(terrain.geometry.attributes.position.array),forest:{
      count:forest.count,visible:forest.visible,matrix:await sha(forest.instanceMatrix.array),
      color:await sha(forest.instanceColor.array)},solids:[]};
    __warmCoast53.group.updateWorldMatrix(true,true);
    const p=new __three.THREE.Vector3();
    __warmCoast53.group.traverse(o=>{
      if(!o.isMesh)return;
      const a=o.geometry.attributes.position;
      let maxDistance=0,samples=0,missingWithoutSource=0;
      for(let i=0;i<a.count;i+=8191){
        p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);
        const d=__world.collision.nearest(p,.01);
        if(d<0)throw Error('Actual source surface is absent from collision');
        maxDistance=Math.max(maxDistance,d);samples++;
        __warmCoast53.show(false);
        if(__world.collision.nearest(p,.01)<0)missingWithoutSource++;
        __warmCoast53.show(true);
      }
      result.solids.push({name:o.name,vertices:a.count,triangles:o.geometry.index.count/3,
        scale:o.getWorldScale(new __three.THREE.Vector3()).toArray(),samples,maxDistance,missingWithoutSource});
    });
    return result;
  });
  assert.equal(report.world.solids.length,1);
  assert.equal(report.world.solids[0].triangles,1260423);
  assert(report.world.solids[0].missingWithoutSource>0);
  report.checks.push('exact source registration with missing-registration negative');
  await page.evaluate(()=>{
    __pause(true); __world.input.reset({holdCourse:true}); __world.actions.reset();
    __dragon.instance.flight.arrive(new __three.THREE.Vector3(-380,__ground(-380,460)+12,465),Math.PI);
    __teleport(-380,__ground(-380,460)+12,465,Math.PI);
  });
  async function pair(name,view) {
    await page.evaluate(view=>{if(view)__view(...view);},view);
    const records=[];
    for(const enabled of [false,true]) {
      const state=await page.evaluate(enabled=>{
        __warmCoast53.show(enabled); __cam();
        const {camera}=__three, d=__dragon.instance;
        return {time:__setTime(0),root:d.group.position.toArray(),quaternion:d.group.quaternion.toArray(),
          controls:{...d.controls},body:Array.from(d.bodyMesh.geometry.attributes.position.array),
          camera:[camera.position.toArray(),camera.quaternion.toArray(),camera.fov],
          lights:__three.scene.children.filter(o=>o.isLight).map(o=>({type:o.type,
            color:o.color.toArray(),intensity:o.intensity,visible:o.visible,
            position:o.position.toArray(),shadow:o.castShadow})),
          collision:__world.collision.triCount,trial:__warmCoast53.state.enabled};
      },enabled);
      state.body=hash(JSON.stringify(state.body));
      const name2=`${name}-${enabled?'after':'before'}`, file=resolve(out,name2+'.png');
      await page.screenshot({path:file});
      report.captures.push({name:name2,file,sha256:hash(readFileSync(file)),state});
      records.push(state);save(name2);
    }
    const same=s=>[s.time,s.root,s.quaternion,s.controls,s.body,s.camera];
    assert.deepEqual(same(records[0]),same(records[1]));
    report.checks.push('exact same state '+name);
  }
  await pair('whole',['threeBack',21,40,true]);
  await pair('close',['fh3',4.4,35,true]);
  await pair('coast',['threeBack',48,42,true]);
  await page.evaluate(()=>{
    __dragon.instance.flight.arrive(new __three.THREE.Vector3(-380,__ground(-380,460)+12,485),Math.PI);
    __teleport(-380,__ground(-380,460)+12,485,Math.PI);
    __action('land');
  });
  report.approach=[];
  for(let i=0;i<48;i++){
    const s=await page.evaluate(()=>{
      __setTime(__setTime(0)+.25);__pause(true);
      return {time:__setTime(0),position:__dragon.state.position.toArray(),
        perched:__dragon.instance.flight.perched,landing:__dragon.instance.flight.landing};
    });
    report.approach.push(s);save('landing-step-'+i);
    if(s.perched&&i>8)break;
  }
  for(let i=0;i<8;i++){
    await page.evaluate(()=>__setTime(__setTime(0)+.25));
    save('settle-contact-'+i);
  }
  report.landing=await page.evaluate(()=>({position:__dragon.state.position.toArray(),perched:__dragon.instance.flight.perched,landing:__dragon.instance.flight.landing}));
  await pair('landing',['threeBack',19,40,true]);
  await pair('contact',['side2',14,40,true]);
  report.feet=await page.evaluate(()=>{
    const {THREE:T}=__three, d=__dragon.instance, feet=[null,null,null,null];
    d.group.updateMatrixWorld(true);
    d.group.traverseVisible(o=>{
      const m=/^(?:toe|footclaw)(\d)/.exec(o.name);
      if(!m||!o.isMesh)return;
      const p=o.geometry.attributes.position;
      for(let i=0;i<p.count;i++){
        const v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld),j=+m[1];
        if(!feet[j]||v.y<feet[j].point[1])feet[j]={point:v.toArray()};
      }
    });
    return feet.map(f=>{
      if(!f)return null;
      const p=new T.Vector3().fromArray(f.point);
      const hit=new T.Raycaster(p.clone().add(new T.Vector3(0,2,0)),new T.Vector3(0,-1,0),0,8)
        .intersectObject(__warmCoast53.group,true)[0];
      return {...f,scanHeight:hit?.point.y??null,gap:hit?p.y-hit.point.y:null};
    });
  });
  report.originalContactBand={maximumMeters:.03,
    passed:report.feet.every(f=>f?.gap!==null&&f?.gap>=0&&f?.gap<.03),
    note:'Observed only, no stance adapter or threshold relaxation'};
  const shadowState=await page.evaluate(()=>{
    const changed=[];
    __dragon.instance.group.traverse(o=>{if(o.isMesh){changed.push([o,o.castShadow]);o.castShadow=false;}});
    window.__warmShadowFlags=changed;__cam();
    return {root:__dragon.state.position.toArray(),camera:__three.camera.position.toArray()};
  });
  const shadowFile=resolve(out,'contact-without-hero-caster.png');
  await page.screenshot({path:shadowFile});
  report.shadowNegative={file:shadowFile,sha256:hash(readFileSync(shadowFile)),state:shadowState};
  await page.evaluate(()=>{for(const [o,flag]of __warmShadowFlags)o.castShadow=flag;delete window.__warmShadowFlags;__cam();});
  save('actual-hero-caster-negative');
  await page.keyboard.press('e');
  for(let i=0;i<4;i++){
    await page.evaluate(i=>{if(i===1)__key('a',true);__setTime(__setTime(0)+.22);},i);
    await pair('takeoff-turn-'+i,['threeBack',23,40,true]);
  }
  await page.evaluate(()=>__key('a',false));
  report.lifecycle=await page.evaluate(async()=>{
    const t=__warmCoast53; t.show(false);
    const before=__world.collision.triCount, material=__world.map.terrain.material;
    const {renderer,scene}=__three, sun=scene.children.find(o=>o.isDirectionalLight);
    const old={tone:renderer.toneMapping,exposure:renderer.toneMappingExposure,
      shadow:renderer.shadowMap.enabled,sun:sun.visible,render:renderer.render};
    const resources=new Set(),counts=[];
    t.group.traverse(o=>{
      if(o.geometry)resources.add(o.geometry);
      for(const m of [o.material].flat().filter(Boolean)){
        resources.add(m);for(const v of Object.values(m))if(v?.isTexture)resources.add(v);
      }
    });
    for(const r of resources){const record={type:r.type??'BufferGeometry',disposals:0};
      counts.push(record);r.addEventListener('dispose',()=>record.disposals++);}
    t.show(true); const added=__world.collision.triCount-before;
    t.dispose();t.dispose();
    return {added,restored:__world.collision.triCount===before,material:__world.map.terrain.material===material,
      resources:counts,renderer:renderer.toneMapping===old.tone&&renderer.toneMappingExposure===old.exposure&&
        renderer.shadowMap.enabled===old.shadow&&renderer.render===old.render&&sun.visible===old.sun,state:t.state};
  });
  assert(report.lifecycle.added>0);assert(report.lifecycle.restored);assert(report.lifecycle.material);
  assert.equal(report.lifecycle.state.disposals,1);
  assert(report.lifecycle.renderer);
  assert(report.lifecycle.resources.every(r=>r.disposals===1));
  report.checks.push('normal disposal restores exact collision renderer and owned resources once');
  assert.deepEqual(report.errors,[]);
  report.status='PASS';save('complete');
} catch(e) {report.status='FAIL';report.error=e.stack;save('failed');throw e;}
finally {clearInterval(watchdog);await browser.close();}
