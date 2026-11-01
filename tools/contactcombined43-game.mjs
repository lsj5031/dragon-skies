import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { get } from 'node:http';
import { launch } from './atrium36-browser.mjs';

assert.equal(process.env.ORIGIN, 'http://127.0.0.1:5284');
const out = resolve(process.argv[2]); mkdirSync(out, { recursive: true });
const report = { status: 'RUNNING', captures: [], errors: [],
  sources: Object.fromEntries(['src/world/collision.js','src/assettrial/contactvisual42.js',
    'src/dragon/dragon.js','src/main.js','src/assettrial/framing39.js',
    'public/courtyard35/PROVENANCE.json','tools/contactcombined43-game.mjs'].map(p=>[p,
      createHash('sha256').update(readFileSync(new URL('../'+p,import.meta.url))).digest('hex')])),
  warning: 'Actual headless SwiftShader, no CG, FPS, zero-gap or swept-animation safety claim.' };
const browser = await launch();
let progress = Date.now();
const save = () => { progress = Date.now(); writeFileSync(resolve(out, 'transition.json'), JSON.stringify(report, null, 2) + '\n'); };
const watchdog = setInterval(() => { if (Date.now() - progress > 480000) void browser.close(); }, 10000);
watchdog.unref();
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  page.on('pageerror', e => { report.errors.push(String(e)); save(); });
  await page.setRequestInterception(true);
  page.on('request', r => {
    if (new URL(r.url()).pathname === '/favicon.ico') return void r.respond({ status: 204 });
    if (r.url().includes('/@vite/client')) return void r.respond({ status: 200,
      contentType: 'application/javascript', body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
    if (new URL(r.url()).pathname === '/src/main.js') {
      get(r.url(), { agent: false }, response => {
        let body = ''; response.setEncoding('utf8');
        response.on('data', c => { body += c; });
        response.on('end', () => void r.respond({ status: 200, contentType: 'application/javascript',
          body: body.replace('collision.lastEnvelope = collision.protectObject(dragon.instance.group, dragon.instance.flight);', 'collision.lastEnvelope = collision.protectObject(dragon.instance.group, dragon.instance.flight); window.__combinedObserve?.();').replace('renderer.compile(scene, camera);', 'await map.coast.ready;\nrenderer.compile(scene, camera);') }));
      }).on('error', () => void r.abort());
      return;
    }
    void r.continue();
  });
  // Same real-asset sequencing as the paired trial; no 5s/15s gate changes.
  await page.goto(process.env.ORIGIN + '/courtyard35/ATTRIBUTION.md');
  await page.evaluate(async () => {
    const base = '/src/world/assets/namaqualand_boulder_02/';
    await Promise.all(['namaqualand_boulder_02_2k.gltf', 'namaqualand_boulder_02.bin',
      ...['diff', 'nor_gl', 'arm'].map(k => `textures/namaqualand_boulder_02_${k}_2k.jpg`)].map(async p => {
      const r = await fetch(base + p); if (!r.ok) throw Error(p); await r.arrayBuffer();
      if (p.endsWith('.jpg')) { const im = new Image(); im.src = base + p; await im.decode(); }
    }));
  });
  await page.goto(process.env.ORIGIN + '/src/assettrial/contactvisual42.html?q=high&look=trial&contact=posed&advance=contact',
    { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__contactvisual42Ready', { timeout: 90000, polling: 100 });
  // Reproduce the old polling failure on the real already-ready entry:
  // RAF is intentionally stopped by this deterministic harness.
  await page.evaluate(() => { window.__combinedPollReady = false; setTimeout(()=>{__combinedPollReady=true;},50); });
  const pollingStart=Date.now();
  let rafTimedOut=false;
  try { await page.waitForFunction('window.__combinedPollReady', {timeout:1000}); }
  catch (error) { if(error.name!=='TimeoutError')throw error; rafTimedOut=true; }
  await page.waitForFunction('window.__combinedPollReady', {timeout:1000,polling:100});
  report.readiness={rafTimedOut,elapsed:Date.now()-pollingStart,intervalPollingPassed:true,
    productDeadlinesUnchanged:true};
  assert(rafTimedOut,'old default RAF polling must reproduce the harness timeout');
  await page.evaluate(() => {
    const T = __three.THREE, d = __dragon.instance, f = d.flight;
    const g = __world.map.group.getObjectByName('courtyard35-sponza');
    const hit = new T.Raycaster(f.position.clone(), new T.Vector3(0,-1,0),0,100)
      .intersectObject(g,true).find(h => h.face.normal.clone().transformDirection(h.object.matrixWorld).y>.99);
    if (!hit) throw Error('Independent authored floor triangle missing');
    const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    const plane = new T.Plane().setFromNormalAndCoplanarPoint(normal,hit.point), v = new T.Vector3();
    window.__combinedRows = [];
    window.__combinedPlane = { normal:normal.toArray(),point:hit.point.toArray(),triangle:hit.faceIndex,mesh:hit.object.name };
    window.__combinedObserve = () => {
      d.group.updateMatrixWorld(true);
      let minimum=Infinity,triangles=0,wingChecksum=0;
      d.group.traverseVisible(o => {
        if (!o.isMesh) return;
        const p=o.geometry.attributes.position;
        triangles+=(o.geometry.index?.count??p.count)/3;
        for(let i=0;i<p.count;i++){
          v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
          minimum=Math.min(minimum,plane.distanceToPoint(v));
          if(/mem|wing/i.test(o.name))wingChecksum+=(i%17+1)*(p.getX(i)+2*p.getY(i)+3*p.getZ(i));
        }
      });
      __combinedRows.push({phase:window.__combinedPhase??'entry',time:__setTime(0),root:f.position.toArray(),
        rootClearance:plane.distanceToPoint(f.position),minimum,triangles,wingChecksum,
        controls:{...d.controls},input:{...f.input},envelope:{...__world.collision.lastEnvelope}});
    };
    __combinedObserve();
    window.__transitionTrusted = [];
    addEventListener('keydown', e => __transitionTrusted.push({ key: e.key, trusted: e.isTrusted }));
  });
  const ticks = n => page.evaluate(n => {
    const r = __three.renderer, render = r.render; r.render = () => {};
    try { __setTime(__setTime(0) + (n - .5) / 120); }
    finally { r.render = render; }
  }, n);
  for (const [name, n] of [['00-entry', 0], ['01-approach', 240], ['02-landing', 480],
    ['03-perch', 480], ['04-takeoff', 12], ['05-departure', 48], ['06-heldD', 240]]) {
    if (name === '01-approach' || name === '04-takeoff') await page.keyboard.press('e');
    await page.evaluate(name=>{window.__combinedPhase=name;},name);
    if (name === '06-heldD') await page.keyboard.down('d');
    if (n) await ticks(n);
    if (name === '06-heldD') await page.keyboard.up('d');
    const state = await page.evaluate(() => {
      const { renderer, scene, camera, camRig } = __three, d = __dragon.instance;
      renderer.render(scene, camera);
      return { time: __setTime(0), root: d.flight.position.toArray(), controls: { ...d.controls },
        perched: d.flight.perched, landing: d.flight.landing,heading:d.flight.heading,
        camera: { p: camera.position.toArray(), q: camera.quaternion.toArray(), fov: camera.fov, mode: camRig.mode },
        envelope: __world.collision.lastEnvelope, material: { ...__characterlook41.state } };
    });
    const path = resolve(out, name + '.png'); await page.screenshot({ path });
    const bytes = readFileSync(path);
    assert.equal(bytes.readUInt32BE(16), 1600); assert.equal(bytes.readUInt32BE(20), 900);
    report.captures.push({ name, path, state, sha256: createHash('sha256').update(bytes).digest('hex') });
    save(); console.log(name, state.perched, state.landing);
  }
  assert(report.captures.find(c => c.name === '03-perch').state.perched);
  assert(!report.captures.find(c => c.name === '04-takeoff').state.perched);
  assert(report.captures.every(c => c.state.material.enabled));
  report.trusted = await page.evaluate(() => __transitionTrusted);
  assert.equal(report.trusted.filter(e => e.key === 'e' && e.trusted).length, 2);
  assert.equal(report.errors.length, 0);
  report.physical=await page.evaluate(()=>({plane:__combinedPlane,rows:__combinedRows}));
  const rows=report.physical.rows;
  assert(rows.length>=1000, 'all fixed steps observed');
  assert(rows.every(r=>r.minimum>0 && r.triangles===79088),'independent rendered-vertex floor safety');
  const perch=report.captures.find(c=>c.name==='03-perch').state.root;
  const departure=report.captures.find(c=>c.name==='05-departure').state.root;
  report.takeoffDistance=Math.hypot(...departure.map((v,i)=>v-perch[i]));
  assert(report.takeoffDistance>1,'takeoff must actually move');
  assert(new Set(rows.map(r=>r.wingChecksum)).size>100,'animation must actually advance');
  report.stepMovement=[];
  for(const phase of ['04-takeoff','05-departure','06-heldD']){
    const steps=rows.filter(r=>r.phase===phase);
    const distances=steps.slice(1).map((r,i)=>Math.hypot(...r.root.map((v,j)=>v-steps[i].root[j])));
    const animationChanges=steps.slice(1).filter((r,i)=>Math.abs(r.wingChecksum-steps[i].wingChecksum)>1e-7).length;
    report.stepMovement.push({phase,steps:steps.length,minDistance:Math.min(...distances),animationChanges});
    assert(distances.every(d=>d>1e-7),phase+' must not freeze translation');
    assert.equal(animationChanges,steps.length-1,phase+' must not freeze animation');
  }
  assert(rows.filter(r=>r.phase==='06-heldD').every(r=>r.input.manual&&r.input.turn===-1),
    'actual held D input must be active at every observed step');
  assert(report.captures.at(-1).state.heading-report.captures.at(-2).state.heading<-.01,
    'held D must actually turn');
  report.strictRoot={threshold:3.39,minimum:Math.min(...rows.map(r=>r.rootClearance)),
    status:rows.every(r=>r.rootClearance>=3.39)?'PASS':'FAIL'};
  assert.equal(report.strictRoot.status,'FAIL','retain original strict root rejection');
  report.lifecycle=await page.evaluate(()=>{
    const a=__contactvisual42,d=__dragon.instance,c=__world.collision;
    const states=[];
    for(const enabled of [false,false,true,true,false]){
      a.setEnabled(enabled);
      states.push({enabled:a.state.enabled,advancement:a.state.advancement,
        envelope:c.protectObject(d.group,d.flight).bodyEnvelope??'nominal'});
    }
    a.dispose();a.dispose();
    return {states,restored:!Object.hasOwn(d,'_applyPose'),radius:c.radius};
  });
  assert.deepEqual(report.lifecycle.states.map(s=>s.advancement),[false,false,true,true,false]);
  assert.deepEqual(report.lifecycle.states.map(s=>s.envelope),
    ['nominal','nominal','complete-posed-triangle-covers','complete-posed-triangle-covers','nominal']);
  assert.equal(report.lifecycle.radius,3.4);
  assert(report.lifecycle.restored,'dispose must restore inherited pose method exactly');
  report.status = 'PASS'; save();
} catch (e) { report.status = 'FAIL'; report.error = e.stack; save(); throw e; }
finally { clearInterval(watchdog); await browser.close(); }
