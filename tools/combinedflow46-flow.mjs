import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { launch } from './atrium36-browser.mjs';

const origin='http://127.0.0.1:5290',out=resolve(process.argv[2]);
mkdirSync(out,{recursive:true});
const hash=b=>createHash('sha256').update(b).digest('hex');
const paths=['src/assettrial/combinedflow46-entry.js','src/assettrial/compactfold45.js',
  'src/assettrial/exactpaw45-pose.js','src/assettrial/stancefeedback44-pose.js',
  'src/world/collision.js','src/dragon/dragon.js','src/dragon/anatomy.js','src/main.js',
  'tools/combinedflow46-flow.mjs'];
const report={status:'RUNNING',checks:[],captures:[],errors:[],
  sources:Object.fromEntries(paths.map(p=>[p,hash(readFileSync(new URL('../'+p,import.meta.url)))]))};
const save=()=>writeFileSync(resolve(out,'flow.json'),JSON.stringify(report,null,2));
const check=(name,passed,data)=>{report.checks.push({name,passed,data});save();};
const browser=await launch(),timer=setTimeout(()=>browser.process()?.kill('SIGTERM'),480000);
timer.unref();
try {
  const page=await browser.newPage();
  await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
  await page.evaluateOnNewDocument(()=>{window.__nativeRAF=requestAnimationFrame;requestAnimationFrame=()=>0;});
  await page.setRequestInterception(true);
  page.on('pageerror',e=>report.errors.push(String(e)));
  page.on('request',r=>{
    const path=new URL(r.url()).pathname;
    if(path==='/@vite/client')return void r.respond({status:200,contentType:'application/javascript',
      body:'export const createHotContext=()=>({on(){},accept(){},dispose(){}});'});
    if(path==='/src/main.js')return void fetch(r.url()).then(r=>r.text()).then(body=>r.respond({
      status:200,contentType:'application/javascript',body:body
        .replace('renderer.compile(scene, camera);','await map.coast.ready;\nrenderer.compile(scene, camera);')
        .replaceAll('collision.lastEnvelope = collision.protectObject(dragon.instance.group, dragon.instance.flight);',
          'collision.lastEnvelope = collision.protectObject(dragon.instance.group, dragon.instance.flight); window.__flowObserve?.();')
        .replace('collision.lastEnvelope = collision.protectObject(dragon.instance.group, f);',
          'collision.lastEnvelope = collision.protectObject(dragon.instance.group, f); window.__flowObserve?.();')
    })).catch(()=>r.abort());
    void r.continue();
  });
  await page.goto(origin+'/courtyard35/ATTRIBUTION.md');
  await page.evaluate(async()=>{
    const base='/src/world/assets/namaqualand_boulder_02/';
    await Promise.all(['namaqualand_boulder_02_2k.gltf','namaqualand_boulder_02.bin',
      ...['diff','nor_gl','arm'].map(k=>`textures/namaqualand_boulder_02_${k}_2k.jpg`)].map(async p=>{
      const r=await fetch(base+p);if(!r.ok)throw Error(p);await r.arrayBuffer();
      if(p.endsWith('.jpg')){const im=new Image();im.src=base+p;await im.decode();}
    }));
  });
  await page.goto(origin+'/src/assettrial/combinedflow46.html?q=high&contact=posed&advance=contact',
    {waitUntil:'domcontentloaded'});
  await page.waitForFunction('window.__combinedflow46Ready',{polling:100,timeout:90000});
  report.fixture=await page.evaluate(()=>{
    const a=__combinedflow46,d=a.dragon,T=__three.THREE;
    const defaults={exact:a.exact.state.enabled,fold:a.fold.state.enabled,samePlayer:d===__dragon.instance};
    a.setExactEnabled(true);a.setFoldEnabled(true);
    const source=__world.map.group.getObjectByName('courtyard35-sponza');
    const hit=new T.Raycaster(d.flight.position.clone(),new T.Vector3(0,-1,0),0,100)
      .intersectObject(source,true).find(h=>h.face.normal.clone().transformDirection(h.object.matrixWorld).y>.99);
    if(!hit)throw Error('authored floor required');
    const floor=hit.point.y;window.__flowRows=[];window.__flowTerrain=null;window.__flowTrusted=[];
    addEventListener('keydown',e=>__flowTrusted.push({key:e.key,trusted:e.isTrusted}));
    window.__flowObserve=()=>{
      const box=new T.Box3(),v=new T.Vector3();let triangles=0,hidden=0,wingVersion=[];
      d.group.updateMatrixWorld(true);
      d.group.traverse(o=>{if(o.isMesh&&!o.visible)hidden++;});
      d.group.traverseVisible(o=>{
        if(!o.isMesh)return;const p=o.geometry.attributes.position;
        triangles+=(o.geometry.index?.count??p.count)/3;
        for(let i=0;i<p.count;i++)box.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld));
      });
      let ceiling=floor,terrainFaces=0;
      if(__flowTerrain){
        ceiling=-Infinity;
        for(const f of __flowTerrain)if(f[0]<=box.max.x&&f[1]>=box.min.x&&f[2]<=box.max.z&&f[3]>=box.min.z){
          ceiling=Math.max(ceiling,f[4]);terrainFaces++;
        }
        if(!terrainFaces)throw Error('actual rendered terrain coverage required');
      }
      wingVersion=d.wings.map(w=>[w.mem,w.memArm].map(m=>m.geometry.attributes.position.version));
      __flowRows.push({time:__setTime(0),root:d.flight.position.toArray(),minimum:box.min.y-ceiling,
        floorCeiling:ceiling,surface:__flowTerrain?'actual terrain triangle upper bound':'authored Sponza floor',
        terrainFaces,triangles,hidden,wingVersion,fold:a.fold.state.enabled,exact:a.exact.state.enabled,
        envelope:{...__world.collision.lastEnvelope}});
    };
    window.__flowDigest=async()=>{
      const rows=[];d.group.traverseVisible(o=>{if(o.isMesh)rows.push([o.name,
        Array.from(o.geometry.attributes.position.array),o.position.toArray(),o.quaternion.toArray()]);});
      return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
        new TextEncoder().encode(JSON.stringify(rows))))).join(',');
    };
    return {defaults,coast:__world.map.coast.state.status,atrium:__world.map.group.userData.atrium36State.status,floor};
  });
  check('default off, same actual player, real assets',!report.fixture.defaults.exact&&!report.fixture.defaults.fold&&
    report.fixture.defaults.samePlayer&&report.fixture.coast==='loaded'&&report.fixture.atrium==='loaded',report.fixture);
  const step=async n=>page.evaluate(n=>{
    const r=__three.renderer,draw=r.render;r.render=()=>{};
    try{__setTime(__setTime(0)+(n-.5)/120);}finally{r.render=draw;}
  },n);
  const capture=async name=>{
    const state=await page.evaluate(()=>{
      __flowObserve();__view('three',14,38);
      const d=__dragon.instance,c=__three.camera;
      return {row:__flowRows.at(-1),perched:d.flight.perched,revision:d.flight.arrivalRevision,
        camera:{p:c.position.toArray(),q:c.quaternion.toArray(),fov:c.fov},controls:{...d.controls}};
    });
    const path=resolve(out,name+'.png');await page.screenshot({path});
    report.captures.push({name,path,sha256:hash(readFileSync(path)),state});save();console.log(name);
  };
  await page.keyboard.press('e');await step(1200);await capture('00-perched-combined');
  const toggles=await page.evaluate(()=>{
    const a=__combinedflow46,d=a.dragon,records=[];
    for(const [exact,fold] of [[true,false],[false,false],[false,true],[true,true]]){
      a.setExactEnabled(exact);a.setFoldEnabled(fold);
      d.repose(0);__world.collision.lastEnvelope=__world.collision.protectObject(d.group,d.flight);__flowObserve();
      records.push({requested:[exact,fold],actual:[a.exact.state.enabled,a.fold.state.enabled],
        row:__flowRows.at(-1)});
    }
    return records;
  });
  check('each owner independently enables and disables',toggles.every(t=>JSON.stringify(t.actual)===JSON.stringify(t.requested)),toggles);
  await step(480);await capture('01-resettled-combined');
  await page.keyboard.press('e');await step(12);await capture('02-takeoff');
  const heading=await page.evaluate(()=>__dragon.instance.flight.heading);
  await page.keyboard.down('a');await step(60);await capture('03-turning');await page.keyboard.up('a');
  check('trusted A changes flight heading',await page.evaluate(h=>Math.abs(__dragon.instance.flight.heading-h)>.01,heading),heading);
  // Land again naturally, then exercise the real atlas from a supported pose.
  await page.keyboard.press('e');await step(1440);await capture('04-before-travel');
  check('natural second E landing',report.captures.at(-1).state.perched);
  const revision=await page.evaluate(()=>__dragon.instance.flight.arrivalRevision);
  await page.evaluate(()=>{
    // Build a conservative height bound from the actual rendered triangles.
    const t=__world.map.terrain,p=t.geometry.attributes.position,idx=t.geometry.index,T=__three.THREE;
    t.updateMatrixWorld(true);const rows=[],v=new T.Vector3();
    for(let i=0;i<idx.count;i+=3){
      const ps=[0,1,2].map(k=>v.fromBufferAttribute(p,idx.getX(i+k)).applyMatrix4(t.matrixWorld).clone());
      const xs=ps.map(p=>p.x),zs=ps.map(p=>p.z),ys=ps.map(p=>p.y);
      rows.push([Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs),Math.max(...ys)]);
    }
    // Scarlet plus 120m covers this bounded one-second arrival observation.
    window.__flowTerrain=rows.filter(f=>f[0]<-8&&f[1]>-248&&f[2]<-202&&f[3]>-442);
    requestAnimationFrame=__nativeRAF;
  });
  await page.click('#open-atlas');
  await page.waitForFunction('window.__world.hud.atlasReady',{polling:100});
  await page.click('#atlas-destinations button[data-place="scarlet"]');
  await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('#atlas')).opacity)<.01,{polling:50});
  await capture('05-atlas-arrival');
  const arrival=await page.evaluate(async previous=>{
    const a=__combinedflow46,d=a.dragon,f=d.flight;
    const on=await __flowDigest();a.setExactEnabled(false);a.setFoldEnabled(false);d.repose(0);
    const off=await __flowDigest();a.setFoldEnabled(true);
    // Exact support cannot register at a new non-Sponza registry location.
    // Leave it disabled after proving arrival invalidates its old plane.
    return {revision:f.arrivalRevision,previous,perched:f.perched,blend:d._supportBlend,
      nominal:a.exact.state.nominalRoot,sole:a.exact.state.sole.slice(),
      oldPlane:__world.collision.lastEnvelope.exactLimbSupport??null,exactOffGeometry:on===off};
  },revision);
  check('arrival revision clears old support and preserves airborne geometry',
    arrival.revision>arrival.previous&&!arrival.perched&&arrival.blend===0&&arrival.nominal===null&&
    arrival.sole.every(v=>v===0)&&arrival.oldPlane===null&&arrival.exactOffGeometry,arrival);
  await step(120);await capture('06-after-travel');
  report.observations=await page.evaluate(()=>__flowRows);
  report.trusted=await page.evaluate(()=>__flowTrusted);
  check('every observed actual mesh clears actual floor, no hidden triangles',
    report.observations.every(r=>r.minimum>=0&&r.triangles===79088&&r.hidden===0),
    {observations:report.observations.length,minimum:Math.min(...report.observations.map(r=>r.minimum))});
  check('reposed folded wing geometry and complete contact covers observed',
    report.observations.some(r=>r.fold&&r.envelope.spheres>0)&&
    new Set(report.observations.map(r=>JSON.stringify(r.wingVersion))).size>20);
  check('real trusted E and atlas route, no page errors',report.trusted.every(e=>e.trusted)&&report.errors.length===0,report.trusted);
  report.status=report.checks.every(c=>c.passed)?'PASS':'FAIL';save();
  assert.equal(report.status,'PASS');
}catch(e){report.status='FAIL';report.error=e.stack;save();throw e;}
finally{clearTimeout(timer);await browser.close();}
