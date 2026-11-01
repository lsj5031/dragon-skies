import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { launch } from './atrium36-browser.mjs';

assert.equal(process.env.ORIGIN, 'http://127.0.0.1:5287');
const out = resolve(process.argv[2]); mkdirSync(out, { recursive: true });
const hash = b => createHash('sha256').update(b).digest('hex');
const report = { captures: [], errors: [], status: 'RUNNING', sources: {},
  note: 'Headless SwiftShader, no CG acceptance or GPU/FPS claim.' };
for (const p of ['src/main.js','src/dragon/anatomy.js','src/dragon/dragon.js','src/dragon/parts.js',
  'src/dragon/flight.js','src/world/collision.js','src/assettrial/foldsilhouette44.js',
  'public/courtyard35/PROVENANCE.json','tools/foldsilhouette44-trial.mjs'])
  report.sources[p] = hash(readFileSync(new URL('../' + p, import.meta.url)));
let progress = Date.now();
const save = () => { progress = Date.now(); writeFileSync(resolve(out,'captures.json'),JSON.stringify(report,null,2)); };
const browser = await launch();
const watchdog = setInterval(() => { if(Date.now()-progress>480000) void browser.close(); },10000);
watchdog.unref();
async function openTrial(path) {
  const page=await browser.newPage();
  await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
  await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
  await page.setRequestInterception(true);
  page.on('request',r=>{
    if(r.url().includes('/@vite/client'))return void r.respond({status:200,contentType:'application/javascript',
      body:'export const createHotContext=()=>({on(){},accept(){},dispose(){}});'});
    if(new URL(r.url()).pathname==='/src/main.js'){
      void fetch(r.url()).then(r=>r.text()).then(body=>r.respond({status:200,contentType:'application/javascript',
        body:body.replace('renderer.compile(scene, camera);','await map.coast.ready;\nrenderer.compile(scene, camera);')}))
        .catch(()=>r.abort());return;
    }
    void r.continue();
  });
  await page.goto(process.env.ORIGIN+'/courtyard35/ATTRIBUTION.md');
  await page.evaluate(async()=>{
    const base='/src/world/assets/namaqualand_boulder_02/';
    await Promise.all(['namaqualand_boulder_02_2k.gltf','namaqualand_boulder_02.bin',
      ...['diff','nor_gl','arm'].map(k=>`textures/namaqualand_boulder_02_${k}_2k.jpg`)].map(async p=>{
      const r=await fetch(base+p);if(!r.ok)throw Error(p);await r.arrayBuffer();
      if(p.endsWith('.jpg')){const im=new Image();im.src=base+p;await im.decode();}
    }));
  });
  await page.goto(process.env.ORIGIN+path,{waitUntil:'domcontentloaded'});
  await page.waitForFunction('window.__foldsilhouette44Ready',{polling:100,timeout:90000});
  const fixture=await page.evaluate(()=>({coast:__world.map.coast.state.status,
    atrium:__world.map.group.userData.atrium36State.status}));
  assert.equal(fixture.coast,'loaded');assert.equal(fixture.atrium,'loaded');
  report.fixture=fixture;save();
  return page;
}
try {
  for (const mode of ['baseline','candidate']) {
    const page = await openTrial('/src/assettrial/foldsilhouette44.html?q=high&look=trial' +
      (process.argv.includes('--combined') ? '&contact=posed&advance=contact' : '') +
      (mode === 'candidate' ? '&fold=layered' : ''));
    page.on('pageerror', e => report.errors.push(String(e)));
    await page.waitForFunction('window.__foldsilhouette44Ready',{polling:100});
    await page.evaluate(() => {
      window.__trustedE = [];
      addEventListener('keydown', e => { if(e.key==='e') __trustedE.push(e.isTrusted); });
    });
    await page.keyboard.press('e');
    for (const [phase,dt] of [['rest',12],['takeoff-start',.05],['takeoff-mid',.25],['unfold',.5],['flight',1.2]]) {
      if(phase==='takeoff-start') await page.keyboard.press('e');
      await page.evaluate(dt => {
        const r=__three.renderer,render=r.render;r.render=()=>{};
        try{__setTime(__setTime(0)+dt);}finally{r.render=render;}
      },dt);
      for(const view of phase==='rest'?['side','back','three']:['three']) {
        const state = await page.evaluate(async view => {
          __view(view,11,38);
          const d=__dragon.instance,c=__three.camera;
          const lights=[];
          __three.scene.traverse(o=>{if(o.isLight)lights.push({type:o.type,color:o.color.toArray(),
            intensity:o.intensity,position:o.position.toArray()});});
          const wingGeometries=new Set(d.wings.flatMap(w=>Object.values(w).flat()).map(o=>o.geometry));
          const other=[];
          d.group.traverse(o=>{if(o.isMesh&&!wingGeometries.has(o.geometry))other.push({
            name:o.name,p:Array.from(o.geometry.attributes.position.array),
            index:o.geometry.index&&Array.from(o.geometry.index.array),
            position:o.position.toArray(),quaternion:o.quaternion.toArray(),visible:o.visible});});
          const nonWingSHA256=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
            new TextEncoder().encode(JSON.stringify(other))))).map(v=>v.toString(16).padStart(2,'0')).join('');
          return {time:__setTime(0),root:d.group.position.toArray(),q:d.group.quaternion.toArray(),
            controls:{...d.controls},perched:d.flight.perched,head:{p:d.rig.j.head.pos.toArray(),q:d.rig.j.head.quat.toArray()},
            camera:{p:c.position.toArray(),q:c.quaternion.toArray(),fov:c.fov},
            enabled:__foldsilhouette44.state.enabled,
            topology:d.wings.map(w=>[w.mem,w.memArm].map(m=>[m.geometry.attributes.position.count,m.geometry.index.count])),
            material:__characterlook41.state.enabled,lights,nonWingSHA256,
            contact:{...__contactvisual42.state}};
        },view);
        const name=`${mode}-${phase}-${view}`,path=resolve(out,name+'.png');
        await page.screenshot({path});
        const bytes=readFileSync(path);assert.equal(bytes.readUInt32BE(16),1600);assert.equal(bytes.readUInt32BE(20),900);
        report.captures.push({name,state,sha256:hash(bytes)});save();console.log(name);
      }
    }
    report[mode+'TrustedE']=await page.evaluate(()=>__trustedE);
    await page.close();
  }
  for(const a of report.captures.filter(c=>c.name.startsWith('baseline'))){
    const b=report.captures.find(c=>c.name===a.name.replace('baseline','candidate'));
    for(const key of ['time','root','q','controls','camera','head','topology','material','lights','nonWingSHA256'])
      assert.deepEqual(b.state[key],a.state[key],key+' must match');
    assert.equal(typeof a.state.nonWingSHA256,'string');
  }
  assert.deepEqual(report.baselineTrustedE,[true,true]);assert.deepEqual(report.candidateTrustedE,[true,true]);
  assert(report.captures.filter(c=>c.name.includes('-rest-')).every(c=>c.state.perched));
  assert.equal(report.errors.length,0);
  report.status='PASS';save();
}catch(e){report.status='FAIL';report.error=e.stack;save();throw e;}
finally{clearInterval(watchdog);await browser.close();}
