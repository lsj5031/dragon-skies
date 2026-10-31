import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { get } from 'node:http';

const out = resolve(process.argv[2]);
const origin = process.env.ORIGIN;
assert(['http://127.0.0.1:5273','http://127.0.0.1:5275'].includes(origin), 'explicit assigned origin required');
// Interception reads must not leave Node fetch's pooled sockets/timers alive.
const sourceText = url => new Promise((resolve, reject) => {
  get(url, { agent: false }, response => {
    let body = '';
    response.setEncoding('utf8');
    response.on('data', chunk => { body += chunk; });
    response.on('end', () => response.statusCode === 200 ? resolve(body) : reject(Error(`HTTP ${response.statusCode}`)));
    response.on('error', reject);
  }).on('error', reject);
});
mkdirSync(out, { recursive: true });
writeFileSync(resolve(out,'harness.mjs'),readFileSync(new URL(import.meta.url)));
const hash = b => createHash('sha256').update(b).digest('hex');
const report = { viewport: [1600,900], renderer: 'headless SwiftShader, trusted DOM keys/click; no GPU/FPS claim',
  sources: {}, captures: [], samples: [], inputs: [] };
let lastProgress=Date.now();
for (const p of ['src/world/collision.js','src/main.js','src/dragon/flight.js','src/dragon/dragon.js',
  'src/dragon/input.js','src/assettrial/atrium36.js','src/assettrial/courtyard35.js',
  'src/world/coastal-boulders.js',
  'public/courtyard35/PROVENANCE.json','tools/atriumcontact37-game.mjs'])
  report.sources[p] = hash(readFileSync(new URL('../'+p,import.meta.url)));
assert(readFileSync(new URL('../src/world/coastal-boulders.js',import.meta.url),'utf8').includes('timeoutMs = 5000'));
assert(readFileSync(new URL('../src/assettrial/courtyard35.js',import.meta.url),'utf8').includes('}, 15000)'));
report.unchangedLoadTimeouts={coast:5000,sponza:15000};
const save = () => {lastProgress=Date.now();writeFileSync(resolve(out,'game.json'),JSON.stringify(report,null,2)+'\n');};
const browser = await puppeteer.launch({ executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  userDataDir:resolve(out,'owned-browser-profile'),
  headless:true, protocolTimeout:180000,
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'] });
const watchdog=setInterval(()=>{if(Date.now()-lastProgress>480000)void browser.close();},10000);
watchdog.unref();
try {
  const page = await browser.newPage();
  await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
  await page.evaluateOnNewDocument(() => {
    requestAnimationFrame = () => 0;
    window.__contact37 = {};
    window.__trusted37 = [];
    for (const kind of ['keydown','keyup','click'])
      document.addEventListener(kind,e=>__trusted37.push({kind,key:e.key,trusted:e.isTrusted}),true);
  });
  await page.setRequestInterception(true);
  page.on('request',r=>{
    if(r.url().includes('/@vite/client')) return void r.respond({status:200,contentType:'application/javascript',
      body:'export const createHotContext=()=>({on(){},accept(){},dispose(){}});'});
    if(new URL(r.url()).pathname==='/src/main.js') {
      void sourceText(r.url()).then(body=>r.respond({status:200,contentType:'application/javascript',
        // Standalone fixture sequencing: complete the real 5s coast load before
        // expensive software shader compilation. No load timeout is modified.
        body:body.replace('renderer.compile(scene, camera);','await map.coast.ready;\nrenderer.compile(scene, camera);')
          .replace('window.__setTime = (t) => {','window.__contact37Time = () => simTime;\nwindow.__setTime = (t) => {')
      })).catch(()=>r.abort());return;
    }
    if(new URL(r.url()).pathname==='/src/world/collision.js') {
      void sourceText(r.url()).then(body=>{
        // Observation only: retain exact solver, thresholds and iteration budget.
        body=body.replace('world.saved = saved;', 'world.mesh = o.name; world.range = [s.start,s.end]; world.saved = saved;')
          .replaceAll('if (!(positive&&negative)) return false;',
            'if (!(positive&&negative)) { window.__sweptTri37 = t.slice(0,9); return false; }')
          .replace('if (quadraticHit(px,py,pz,dx,dy,dz)) return false;',
            'if (quadraticHit(px,py,pz,dx,dy,dz)) { window.__sweptTri37 = t.slice(0,9); return false; }')
          .replace('dx-ex*rate,dy-ey*rate,dz-ez*rate,lo,hi)) return false;',
            'dx-ex*rate,dy-ey*rate,dz-ez*rate,lo,hi)) { window.__sweptTri37 = t.slice(0,9); return false; }')
          .replace('const started = performance.now();','const started = performance.now(); window.__contact37 = {};')
          .replace('if (!ground.sweep(old.center,old.r,point,s.r)) return false;',
            'if (!ground.sweep(old.center,old.r,point,s.r)) { window.__contact37.sweep = {mesh:s.mesh,range:s.range,old:old.center.toArray(),oldRadius:old.r,current:point.toArray(),radius:s.r,triangle:window.__sweptTri37}; return false; }')
          .replace('_normal.set(t[9], t[10], t[11]);',
            '_normal.set(t[9], t[10], t[11]); window.__lastTri37 = Array.from(t.slice(0,9));')
          .replace('if (bodyDistance >= 0) deepest.copy(sphereDelta(point, radius, bodyDistance, inside));',
            'if (bodyDistance >= 0) { deepest.copy(sphereDelta(point, radius, bodyDistance, inside)); window.__contact37.solid = {mesh:"body-sphere",center:point.toArray(),radius,distance:bodyDistance,inside,triangle:window.__lastTri37}; }')
          .replace('if (delta.lengthSq() > deepest.lengthSq()) deepest.copy(delta);',
            'if (delta.lengthSq() > deepest.lengthSq()) { deepest.copy(delta); window.__contact37.solid = {mesh:s.mesh,range:s.range,center:point.toArray(),radius:s.r,distance:d,inside:insideAbove(point),triangle:window.__lastTri37}; }')
          .replace('solidResidual = deepest.length();','solidResidual = deepest.length(); window.__contact37.solidDelta = deepest.toArray();');
        body=body.replace('position.add(delta);\n    return delta;',
          'const trace = window.__contact37.bodyProjects ??= []; trace.push({before:position.toArray(),delta:delta.toArray(),distance:d,inside,triangle:window.__lastTri37}); if(trace.length>24)trace.shift(); position.add(delta);\n    return delta;');
        report.observedCollisionSHA256=hash(body);
        writeFileSync(resolve(out,'observed-collision.js'),body);
        return r.respond({status:200,contentType:'application/javascript',body});
      }).catch(e=>{report.interceptionError=e.stack;void r.abort();});
      return;
    }
    void r.continue();
  });
  await page.goto(origin+'/courtyard35/ATTRIBUTION.md');
  await page.evaluate(async()=>{
    const base='/src/world/assets/namaqualand_boulder_02/';
    await Promise.all(['namaqualand_boulder_02_2k.gltf','namaqualand_boulder_02.bin',
      ...['diff','nor_gl','arm'].map(k=>`textures/namaqualand_boulder_02_${k}_2k.jpg`)].map(async p=>{
      const r=await fetch(base+p);if(!r.ok)throw Error(p);await r.arrayBuffer();
      if(p.endsWith('.jpg')){const image=new Image();image.src=base+p;await image.decode();}
    }));
    const {GLTFLoader}=await import('/node_modules/.vite/deps/three_addons_loaders_GLTFLoader__js.js');
    const gltf=await new GLTFLoader().loadAsync(base+'namaqualand_boulder_02_2k.gltf');
    gltf.scene.traverse(o=>{o.geometry?.dispose();for(const m of [o.material].flat().filter(Boolean)){
      for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose();
    }});
  });
  await page.goto(origin+'/src/assettrial/atrium36.html?q=high',{waitUntil:'domcontentloaded'});
  await page.waitForFunction('!!window.__world?.map.group.userData.atrium36Enter',{polling:100,timeout:90000});
  report.fixture=await page.evaluate(()=>{
    __pause(true);
    return {state:__world.map.group.userData.atrium36State,coast:__world.map.coast.state.status,
      coastDetails:__world.map.coast.state,radius:__world.collision.radius,
      sequencing:'fixture awaits unchanged real coast load before software shader compilation; not cold-load reliability'};
  });
  await page.screenshot({path:resolve(out,'loaded175.png')});save();
  assert.equal(report.fixture.state.status,'loaded');assert.equal(report.fixture.state.maxExtent,175);
  assert.equal(report.fixture.coast,'loaded');assert.equal(report.fixture.radius,3.4);
  const button=await page.evaluate(()=>{
    const b=[...document.querySelectorAll('button')].find(b=>b.textContent==='Enter playable atrium');
    if(!b)throw Error('Missing actual entry button');
    const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];
  });
  await page.mouse.click(...button);
  await page.evaluate(()=>__pause(true));
  if(process.env.EMBED==='1') report.embedded=await page.evaluate(top=>{
    const {THREE}=__three,g=__world.map.group.getObjectByName('courtyard35-sponza');
    const [x,y,z]=g.userData.state.origin;
    const hit=new THREE.Raycaster(new THREE.Vector3(x,y+(top?30:2),z),new THREE.Vector3(0,-1,0),0,top?35:5).intersectObject(g,true)[0];
    if(!hit)throw Error('Missing exact authored floor');
    const f=__dragon.instance.flight;
    f.arrive(hit.point.clone().add(new THREE.Vector3(0,.05,0)),Math.PI/2);
    f.pitch=-.3;f.verticalSpeed=-4;f._snapshot();__dragon.instance.repose(0);
    const rays=new THREE.Raycaster(new THREE.Vector3(x,y-2,z),new THREE.Vector3(0,1,0),0,100).intersectObject(g,true)
      .map(h=>({point:h.point.toArray(),name:h.object.name,normal:h.face.normal.clone().transformDirection(h.object.matrixWorld).toArray()}));
    return {floor:hit.point.toArray(),requested:f.position.toArray(),rays,source:hit.object.name,
      fixture:top?'explicit top-floor recovery, not ordinary entry':'explicit basement-gap recovery negative, not ordinary entry'};
  },process.env.TOP==='1');
  async function snapshot(name,capture=false){
    const s=await page.evaluate(capture=>{
      const f=__dragon.instance.flight,c=__world.collision,{THREE,camera}=__three;
      camera.updateMatrixWorld(true);
      const box=new THREE.Box3().setFromObject(__dragon.instance.group,true);
      const projected=[];
      for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])
        projected.push(new THREE.Vector3(x,y,z).project(camera).toArray());
      const delta=f.position.clone().sub(camera.position), g=__world.map.group.getObjectByName('courtyard35-sponza');
      const hits=new THREE.Raycaster(camera.position,delta.clone().normalize(),0,delta.length()).intersectObject(g,true);
      const w=__contact37.solid??__contact37.sweep;
      if(w?.range?.every(Number.isFinite)){
        const o=__dragon.instance.group.getObjectByName(w.mesh),p=o?.geometry.attributes.position,idx=o?.geometry.index;
        if(p){
          w.posedTriangles=[];
          for(let i=w.range[0];i<w.range[1];i+=3)w.posedTriangles.push([0,1,2].map(j=>
            new THREE.Vector3().fromBufferAttribute(p,idx?idx.getX(i+j):i+j).applyMatrix4(o.matrixWorld).toArray()));
        }
      }
      let posedWitness;
      if(capture){
        let low=Infinity,mesh,triangle,vertices;
        __dragon.instance.group.traverseVisible(o=>{
          if(!o.isMesh)return;
          const p=o.geometry.attributes.position,idx=o.geometry.index;
          for(let i=0;i<(idx?.count??p.count);i+=3){
            const v=[0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(p,idx?idx.getX(i+j):i+j).applyMatrix4(o.matrixWorld));
            const y=Math.min(...v.map(p=>p.y));if(y>=low)continue;
            low=y;mesh=o;triangle=i;vertices=v;
          }
        });
        if(mesh){
          const point=vertices.reduce((a,b)=>a.y<b.y?a:b);
          const distance=c.nearest(point,256),raw=window.__lastTri37;
          const surface=new THREE.Triangle(...[0,3,6].map(i=>new THREE.Vector3(...raw.slice(i,i+3))));
          const old=window.__posed37?.get(mesh),idx=mesh.geometry.index;
          const previous=old?[0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(old.position,idx?idx.getX(triangle+j):triangle+j).applyMatrix4(old.matrix)):null;
          posedWitness={mesh:mesh.name,triangle:triangle/3,vertices:vertices.map(p=>p.toArray()),
            nearestSurface:{distance,triangle:raw},previous:previous?.map(p=>p.toArray()),
            linearSamples:previous?[0,.25,.5,.75,1].map(t=>({t,vertices:vertices.map((v,j)=>new THREE.Vector3().lerpVectors(previous[j],v,t).toArray()),
              distances:vertices.map((v,j)=>{const p=new THREE.Vector3().lerpVectors(previous[j],v,t);return surface.closestPointToPoint(p,new THREE.Vector3()).distanceTo(p);})})):[],
            note:'exact posed triangle; bounded linear samples between captures, not nonlinear animation or global safety'};
        }
        window.__posed37=new WeakMap();
        __dragon.instance.group.traverseVisible(o=>{if(o.isMesh)__posed37.set(o,{position:o.geometry.attributes.position.clone(),matrix:o.matrixWorld.clone()});});
      }
      return {position:f.position.toArray(),heading:f.heading,pitch:f.pitch,speed:f.speed,perched:f.perched,
        groundY:f._groundAt(f.position.x,f.position.z),supportHeight:c.contactHeight(f.position.x,f.position.z),
        landing:f.landing,controls:{...f.controls},input:{...f.input},distance:c.nearest(f.position,256),
        inside:c.insideAbove(f.position),envelope:c.lastEnvelope,witness:__contact37,posedWitness,
        camera:{position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),fov:camera.fov,
          bodyDistance:camera.position.distanceTo(f.position),surfaceDistance:c.nearest(camera.position,256),
          inside:c.insideAbove(camera.position),obstructions:hits.map(h=>({name:h.object.name,distance:h.distance})),projected}};
    },capture);
    report.samples.push({name,...s});
    if(capture){const path=resolve(out,name+'.png');await page.screenshot({path});report.captures.push({name,path,sha256:hash(readFileSync(path)),state:s});}
    save();console.log(name,JSON.stringify({p:s.position,recovering:s.envelope?.recovering,witness:s.witness}));
  }
  await snapshot('00-entry',true);
  const stages=process.env.SHORT==='1'?[['forward',[],12]]:[
    ['forward',['Shift'],60],['descending',['w'],120],['turn',['d'],60],['landing',['e'],720],['settled',[],240]];
  for(const [stage,keys,ticks]of stages){
    for(const key of keys){await page.keyboard.down(key);if(key==='e')await page.keyboard.up(key);}
    report.inputs.push({stage,keys,ticks});
    for(let tick=0;tick<ticks;){
      const count=Math.min(process.env.BATCH==='1'?12:1,ticks-tick);
      const elapsed=await page.evaluate(count=>{
        const before=__contact37Time();
        if(count===1){__pause(false);__advanceFrame(1/120);__pause(true);}
        // Target between the last two ticks, avoiding floating-point equality
        // causing the existing while(time < target) hook to add a 13th tick.
        else __setTime(before+(count-.5)/120);
        return __contact37Time()-before;
      },count);
      assert(Math.abs(elapsed-count/120)<1e-9,'exact requested fixed-step count');
      tick+=count;
      if(tick===1||tick%12===0||tick===ticks)await snapshot(stage+'-'+String(tick).padStart(3,'0'),tick===ticks);
    }
    for(const key of keys)if(key!=='e')await page.keyboard.up(key);
  }
  if (process.env.INTERFACE === '1') {
    const step = seconds => page.evaluate(seconds => {
      const before=__contact37Time(); __setTime(before+seconds-.5/120);
    }, seconds);
    await page.keyboard.press('e');
    await step(8);
    await snapshot('interface-natural-perch',true);
    assert(report.samples.at(-1).perched,'E naturally perches before interface checks');
    const before=report.samples.at(-1).position;
    await page.keyboard.press('e');
    const takeoff=await page.evaluate(()=>({perched:__dragon.instance.flight.perched,
      position:__dragon.instance.flight.position.toArray()}));
    assert(!takeoff.perched);
    assert.deepEqual(takeoff.position,before,'E takeoff never teleports');
    await page.keyboard.down('Shift'); await step(.4);
    await snapshot('interface-takeoff-shift',true);
    assert(report.samples.at(-1).input.sprint,'actual Shift reaches flight intent');
    await page.keyboard.up('Shift');
    await page.keyboard.press('v');
    const count=await page.evaluate(()=>__world.eggs.collected);
    await page.keyboard.press('g');
    assert(await page.evaluate(()=>__world.tour.active&&__dragon.instance.flight.input===__world.tour.input),
      'G preserves V tour input ownership');
    assert.equal(await page.evaluate(()=>__world.eggs.collected),count,'no eligible atrium egg invented');
    await page.keyboard.press('v');
    const arrival=await page.evaluate(()=>{
      const f=__dragon.instance.flight,revision=f.arrivalRevision;
      __travel('scarlet');
      return {revision:f.arrivalRevision,previous:revision,perched:f.perched,landing:f.landing,
        blend:__dragon.instance._supportBlend,position:f.position.toArray()};
    });
    assert.equal(arrival.revision,arrival.previous+1);
    assert(!arrival.perched&&!arrival.landing&&arrival.blend===0,'arrival clears old support');
    report.interface={takeoff,arrival,passed:true};
    // Arrival is a discontinuity, not an atrium sweep sample. Keep its exact
    // reset witness and original image separately from the contact sequence.
    const path=resolve(out,'interface-arrival.png');
    await page.screenshot({path});
    report.captures.push({name:'interface-arrival',path,sha256:hash(readFileSync(path)),state:arrival});
  }
  report.trustedEvents=await page.evaluate(()=>__trusted37);
  report.sourceWitnesses=await page.evaluate(()=>{
    const targets=__contact37.bodyProjects?.map(p=>p.triangle)??[], found=[];
    const keys=new Set(),g=__world.map.group.getObjectByName('courtyard35-sponza'),{THREE}=__three;
    for(const target of targets){
      const key=target.join(',');if(keys.has(key))continue;keys.add(key);
      g.traverse(o=>{
        if(!o.isMesh)return;
        const p=o.geometry.attributes.position,idx=o.geometry.index;
        for(let i=0;i<(idx?.count??p.count);i+=3){
          const vertices=[0,1,2].flatMap(j=>new THREE.Vector3().fromBufferAttribute(p,idx?idx.getX(i+j):i+j).applyMatrix4(o.matrixWorld).toArray());
          if(!vertices.every((v,j)=>Math.abs(v-target[j])<1e-7))continue;
          found.push({name:o.name,triangle:i/3,vertices,visible:o.visible,
            material:[o.material].flat().map(m=>({name:m.name,side:m.side,visible:m.visible,opacity:m.opacity,transparent:m.transparent,alphaTest:m.alphaTest})),
            drawRange:o.geometry.drawRange});
        }
      });
    }
    return found;
  });
  assert(report.trustedEvents.every(e=>e.trusted));
  const resolved=report.samples.filter(s=>!report.embedded||s.name!=='00-entry');
  assert(resolved.every(s=>s.distance>=3.39&&!s.inside),'body clearance');
  assert(report.samples.every(s=>s.envelope?.terrainLift<=.25),'terrain recovery bound');
  if(process.env.SHORT!=='1'){
    assert(report.trustedEvents.some(e=>e.key==='e'&&e.kind==='keydown'),'actual landing key');
    assert(report.samples.at(-1).perched,'ordinary atrium landing must settle');
    assert(!report.samples.at(-1).envelope.recovering,'settled landing must clear recovery');
  }
  report.status='PASS';
}catch(e){report.status='FAIL';report.error=e.stack;process.exitCode=1;}
finally{
  clearInterval(watchdog);save();
  let timer;
  const closed=await Promise.race([browser.close().then(()=>true),
    new Promise(r=>{timer=setTimeout(()=>r(false),15000);timer.unref();})]);
  clearTimeout(timer);
  report.teardown=closed?'closed':'owned headless browser close timed out';
  report.activeResourcesAfterClose=process.getActiveResourcesInfo();
  if(!closed){await browser.disconnect();browser.process()?.kill('SIGTERM');process.exitCode=1;}
  if(closed)rmSync(resolve(out,'owned-browser-profile'),{recursive:true,force:true});
  save();
}
console.log(JSON.stringify({status:report.status,error:report.error,samples:report.samples.length}));
