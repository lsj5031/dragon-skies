import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { get } from 'node:http';
import { launch } from './atrium36-browser.mjs';

assert.equal(process.env.ORIGIN, 'http://127.0.0.1:5285');
const out = resolve(process.argv[2]); mkdirSync(out, { recursive: true });
const settledOnly = process.env.SETTLED_ONLY === '1';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const report = { status: 'RUNNING', captures: [], errors: [], settledOnly,
  sources: Object.fromEntries(['src/assettrial/plantedstance43-pose.js',
    'src/assettrial/plantedstance43.js', 'src/assettrial/plantedstance43.html',
    'tools/plantedstance43-trial.mjs', 'src/dragon/dragon.js', 'src/dragon/anatomy.js',
    'src/dragon/flight.js', 'src/world/collision.js', 'src/main.js',
    'public/courtyard35/PROVENANCE.json'].map(p => [p, sha(readFileSync(new URL('../'+p,import.meta.url)))])),
  openNegatives: ['strictoutside7max1', 'membrane', 'dense244'],
  warning: 'Actual headless SwiftShader, no CG, FPS, zero-gap or swept-animation safety claim.' };
const browser = await launch();
let progress = Date.now();
const save = () => { progress = Date.now(); writeFileSync(resolve(out, 'plantedstance43.json'), JSON.stringify(report, null, 2) + '\n'); };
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
          body: body.replace('renderer.compile(scene, camera);', 'await map.coast.ready;\nrenderer.compile(scene, camera);') }));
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
  await page.goto(process.env.ORIGIN + '/src/assettrial/plantedstance43.html?q=high&contact=posed',
    { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__plantedstance43Ready', { timeout: 90000, polling: 100 });
  report.defaultOff = await page.evaluate(() => ({ ...__plantedstance43.state }));
  assert.equal(report.defaultOff.enabled, false);
  await page.evaluate(enabled => __plantedstance43.setEnabled(enabled), !settledOnly);
  await page.evaluate(() => {
    window.__transitionTrusted = [];
    addEventListener('keydown', e => __transitionTrusted.push({ key: e.key, trusted: e.isTrusted }));
  });
  const ticks = n => page.evaluate(n => {
    const r = __three.renderer, render = r.render; r.render = () => {};
    try { __setTime(__setTime(0) + (n - .5) / 120); }
    finally { r.render = render; }
  }, n);
  for (const [name, n] of [['00-entry', 0], ['01-approach', 240], ['02-landing', 480],
    ['03-perch', 480], ['04-takeoff', 12], ['05-departure', 48]]) {
    if (name === '01-approach' || name === '04-takeoff') await page.keyboard.press('e');
    if (n) await ticks(n);
    const state = await page.evaluate(() => {
      const { renderer, scene, camera, camRig } = __three, d = __dragon.instance;
      renderer.render(scene, camera);
      return { time: __setTime(0), root: d.flight.position.toArray(), controls: { ...d.controls },
        perched: d.flight.perched, landing: d.flight.landing,
        camera: { p: camera.position.toArray(), q: camera.quaternion.toArray(), fov: camera.fov, mode: camRig.mode },
        envelope: __world.collision.lastEnvelope, material: { ...__characterlook41.state },
        stance: JSON.parse(JSON.stringify(__plantedstance43.state)) };
    });
    const path = resolve(out, name + '.png'); await page.screenshot({ path });
    const bytes = readFileSync(path);
    assert.equal(bytes.readUInt32BE(16), 1600); assert.equal(bytes.readUInt32BE(20), 900);
    report.captures.push({ name, path, state, sha256: createHash('sha256').update(bytes).digest('hex') });
    save(); console.log(name, state.perched, state.landing);
    if (name === '03-perch') {
      await page.evaluate(() => __contactvisual42.perchView([7, .3, 4]));
      for (const enabled of [false, true]) {
        const pose = await page.evaluate(enabled => {
          const d = __dragon.instance, T = __three.THREE;
          __plantedstance43.setEnabled(enabled); d.repose(0);
          const source = __world.map.group.getObjectByName('courtyard35-sponza');
          const hit = new T.Raycaster(d.flight.position.clone(), new T.Vector3(0,-1,0),0,100)
            .intersectObject(source,true).find(h => h.face.normal.clone().transformDirection(h.object.matrixWorld).y > .99);
          if (!hit) throw Error('No authored floor triangle');
          const plane = new T.Plane().setFromNormalAndCoplanarPoint(
            hit.face.normal.clone().transformDirection(hit.object.matrixWorld),hit.point);
          d.group.updateMatrixWorld(true);
          const rows = [], feet = [Infinity,Infinity,Infinity,Infinity], v = new T.Vector3();
          d.group.traverseVisible(o => {
            if (!o.isMesh || !o.geometry?.attributes.position) return;
            const p=o.geometry.attributes.position; let min=Infinity;
            for(let i=0;i<p.count;i++) min=Math.min(min,plane.distanceToPoint(v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld)));
            rows.push({mesh:o.name,min,vertices:p.count});
            const m=/^(?:leg|toe|footclaw)(\d)/.exec(o.name);
            if(m) feet[+m[1]]=Math.min(feet[+m[1]],min);
          });
          const c=__three.camera,lights=[];
          __three.scene.traverse(o=>{if(o.isLight)lights.push([o.type,o.color.toArray(),o.intensity,o.position.toArray()]);});
          __three.renderer.render(__three.scene,c);
          return {enabled,feet,rows,plane:{normal:plane.normal.toArray(),constant:plane.constant,point:hit.point.toArray(),
            source:hit.object.name,triangle:hit.faceIndex},
            minimum:Math.min(...rows.map(r=>r.min)),stance:JSON.parse(JSON.stringify(__plantedstance43.state)),
            matched:{camera:[c.position.toArray(),c.quaternion.toArray(),c.fov],lights,
              time:__setTime(0),root:d.flight.position.toArray(),controls:{...d.controls}},
            orientation:d.rig.j.legs.map(l=>l.claws.map(c=>{
              const q=d.group.quaternion.clone().multiply(c.quat)
                .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-.35));
              return {upDot: new T.Vector3(0,1,0).applyQuaternion(q).dot(plane.normal),
                forwardDot: new T.Vector3(0,0,1).applyQuaternion(q).dot(plane.normal)};
            })),
            joints:d.rig.j.legs.map(l=>l.joints.map(p=>p.toArray()))};
        },enabled);
        const path=resolve(out,enabled?'paired-after.png':'paired-before.png');
        await page.screenshot({path});
        report.pairs??=[];report.pairs.push({path,pose,sha256:createHash('sha256').update(readFileSync(path)).digest('hex')});
        save();console.log('PAIRED',enabled,pose.feet,pose.minimum,pose.stance.legs);
      }
      assert.deepEqual(report.pairs[0].pose.matched,report.pairs[1].pose.matched);
      const after = report.pairs[1];
      assert(after.pose.stance.applied, 'actual four-paw pose committed');
      assert.notEqual(after.sha256, report.pairs[0].sha256, 'actual visible pose change');
      assert(after.pose.stance.legs.every(l => l.feasible), 'all four chains within explicit bounds');
      report.contactBand = { maximum: .03, feet: after.pose.feet,
        passed: after.pose.feet.every(g => g >= 0 && g < .03) };
      assert(after.pose.minimum >= 0, 'every rendered mesh vertex outside authored floor');
      assert(after.pose.orientation.flat().every(o => o.upDot > .999999 && Math.abs(o.forwardDot) < 1e-6),
        'all twelve toe frames aligned with authored floor');
      await page.evaluate(()=>__contactvisual42.restoreView());
    }
  }
  assert(report.captures.find(c => c.name === '03-perch').state.perched);
  assert(!report.captures.find(c => c.name === '04-takeoff').state.perched);
  assert(report.captures.every(c => !c.state.material.enabled));
  report.trusted = await page.evaluate(() => __transitionTrusted);
  assert.equal(report.trusted.filter(e => e.key === 'e' && e.trusted).length, 2);
  report.lifecycle = await page.evaluate(async () => {
    const d=__dragon.instance, api=__plantedstance43;
    const digest=async()=> {
      const data=[];
      d.group.traverse(o=>{if(o.isMesh)data.push([o.name,Array.from(o.geometry.attributes.position.array),
        o.position.toArray(),o.quaternion.toArray()]);});
      return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
        new TextEncoder().encode(JSON.stringify(data))))).join(',');
    };
    api.setEnabled(false);d.repose(0);const off=await digest();
    api.setEnabled(true);d.repose(0);const takeoff=await digest();
    const T=__three.THREE;
    d.flight.arrive(new T.Vector3(-447,50,400),Math.PI/2);d.repose(0);const arrived=await digest();
    api.setEnabled(false);d.repose(0);const arrivedOff=await digest();
    api.setEnabled(true);
    const gl=__three.renderer.getContext(),ext=gl.getExtension('WEBGL_lose_context');
    if(!ext)throw Error('No real context loss extension');
    await new Promise((resolve,reject)=>{
      const t=setTimeout(()=>reject(Error('context loss timeout')),10000);
      __three.renderer.domElement.addEventListener('webglcontextlost',()=>{clearTimeout(t);resolve();},{once:true});
      ext.loseContext();
    });
    const lost=api.state.enabled;
    await new Promise((resolve,reject)=>{
      const t=setTimeout(()=>reject(Error('context restore timeout')),20000);
      __three.renderer.domElement.addEventListener('webglcontextrestored',()=>{clearTimeout(t);resolve();},{once:true});
      setTimeout(()=>ext.restoreContext(),100);
    });
    const restored=api.state.enabled;
    api.dispose();api.dispose();d.repose(0);const disposed=await digest();
    api.setEnabled(true);
    return {exactTakeoff:off===takeoff,exactArrival:arrived===arrivedOff,
      exactDispose:disposed===arrivedOff,lost,restored,disposed:api.state.disposed,enabled:api.state.enabled};
  });
  assert(report.lifecycle.exactTakeoff && report.lifecycle.exactArrival && report.lifecycle.exactDispose);
  assert(!report.lifecycle.lost && report.lifecycle.restored && report.lifecycle.disposed && !report.lifecycle.enabled);
  save();
  assert(report.contactBand.passed, 'all four rendered feet in unchanged 0–30mm trial contact band');
  assert.equal(report.errors.length, 0);
  report.status = 'PASS'; save();
} catch (e) { report.status = 'FAIL'; report.error = e.stack; save(); throw e; }
finally { clearInterval(watchdog); await browser.close(); }
