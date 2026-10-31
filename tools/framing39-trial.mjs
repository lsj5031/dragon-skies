import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { get } from 'node:http';
import { resolve } from 'node:path';

const origin = process.env.ORIGIN;
assert.equal(origin, 'http://127.0.0.1:5276', 'explicit assigned origin');
const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const hash = b => createHash('sha256').update(b).digest('hex');
const sources = Object.fromEntries(['src/main.js', 'src/dragon/flight.js', 'src/dragon/dragon.js',
  'src/world/collision.js', 'src/assettrial/framing39.js', 'src/assettrial/courtyard35.js',
  'public/courtyard35/PROVENANCE.json', 'tools/framing39-trial.mjs']
  .map(p => [p, hash(readFileSync(new URL('../' + p, import.meta.url)))]));
assert(readFileSync(new URL('../src/world/coastal-boulders.js', import.meta.url), 'utf8').includes('timeoutMs = 5000'));
assert(readFileSync(new URL('../src/assettrial/courtyard35.js', import.meta.url), 'utf8').includes('}, 15000)'));
const report = { origin, sources, viewport: [1600, 900], captures: [], runs: [],
  renderer: 'headless SwiftShader, actual DOM keyboard input, fixed 120Hz simulation; not GPU/FPS or CG acceptance',
  loadSequencing: 'warm real coast files, await real coast load before software shader compilation; original 5s/15s timeouts unchanged',
  openNegatives: ['strictoutside7max1', 'membrane', 'dense244'], errors: [] };
let progress = Date.now();
const save = () => { progress = Date.now(); writeFileSync(resolve(out, 'framing.json'), JSON.stringify(report, null, 2) + '\n'); };
const sourceText = url => new Promise((resolve, reject) => {
  get(url, { agent: false }, r => {
    let body = ''; r.setEncoding('utf8');
    r.on('data', c => { body += c; }); r.on('error', reject);
    r.on('end', () => r.statusCode === 200 ? resolve(body) : reject(Error('HTTP ' + r.statusCode)));
  }).on('error', reject);
});
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, protocolTimeout: 180000,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
const watchdog = setInterval(() => { if (Date.now() - progress > 480000) void browser.close(); }, 10000);
watchdog.unref();
try {
  for (const mode of ['baseline', 'candidate']) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
    await page.evaluateOnNewDocument(() => {
      requestAnimationFrame = () => 0;
      window.__framingTrace = [];
      window.__framingObserve = () => {
        if (!window.__three || !window.__dragon) return;
        const { camera, camRig } = __three, f = __dragon.instance.flight;
        __framingTrace.push({ p: camera.position.toArray(), q: camera.quaternion.toArray(),
          body: f.position.toArray(), heading: f.heading, mode: camRig.mode });
      };
    });
    page.on('pageerror', e => { report.errors.push(e.stack); save(); });
    await page.setRequestInterception(true);
    page.on('request', r => {
      if (r.url().includes('/@vite/client')) return void r.respond({ status: 200, contentType: 'application/javascript',
        body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
      if (new URL(r.url()).pathname === '/src/main.js') {
        void sourceText(r.url()).then(body => r.respond({ status: 200, contentType: 'application/javascript',
          body: body.replace('renderer.compile(scene, camera);', 'await map.coast.ready;\nrenderer.compile(scene, camera);')
            .replace('  updateCamera(dt, dragon);\n}', '  updateCamera(dt, dragon);\n  window.__framingObserve?.();\n}') })).catch(() => r.abort());
        return;
      }
      void r.continue();
    });
    await page.goto(origin + '/courtyard35/ATTRIBUTION.md');
    await page.evaluate(async () => {
      const base = '/src/world/assets/namaqualand_boulder_02/';
      await Promise.all(['namaqualand_boulder_02_2k.gltf', 'namaqualand_boulder_02.bin',
        ...['diff', 'nor_gl', 'arm'].map(k => `textures/namaqualand_boulder_02_${k}_2k.jpg`)].map(async p => {
        const r = await fetch(base + p); if (!r.ok) throw Error(p); await r.arrayBuffer();
        if (p.endsWith('.jpg')) { const im = new Image(); im.src = base + p; await im.decode(); }
      }));
    });
    await page.goto(origin + '/src/assettrial/framing39.html?q=high' + (mode === 'baseline' ? '&framing=0' : ''),
      { waitUntil: 'domcontentloaded' });
    await page.waitForFunction('window.__framing39Ready', { polling: 100, timeout: 90000 });
    const run = { mode, samples: [], interfaces: {} };
    report.runs.push(run);
    const fixture = await page.evaluate(() => ({
      coast: __world.map.coast.state.status, asset: __world.map.group.userData.atrium36State.status,
      enabled: __three.camRig.framing39,
    }));
    assert.equal(fixture.coast, 'loaded'); assert.equal(fixture.asset, 'loaded');
    run.fixture = fixture; save();
    async function snapshot(name) {
      const state = await page.evaluate(() => {
        const { THREE, camera, renderer, scene, camRig } = __three, d = __dragon.instance, f = d.flight;
        camera.updateMatrixWorld(true); renderer.render(scene, camera);
        const box = new THREE.Box3().setFromObject(d.group, true), projected = [];
        for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y])
          for (const z of [box.min.z, box.max.z]) projected.push(new THREE.Vector3(x, y, z).project(camera).toArray());
        const sceneAsset = __world.map.group.getObjectByName('courtyard35-sponza');
        const target = f.position.clone(), delta = target.sub(camera.position);
        const hits = new THREE.Raycaster(camera.position, delta.clone().normalize(), 0, delta.length()).intersectObject(sceneAsset, true);
        const parts = {};
        for (const [name, point] of Object.entries({ head: d.rig.j.head.pos, tail: d.rig.j.tail?.at?.(-1)?.pos })) {
          if (point?.isVector3) parts[name] = point.clone().applyMatrix4(d.group.matrixWorld).project(camera).toArray();
        }
        return { matched: { time: __setTime(0), position: f.position.toArray(), heading: f.heading, pitch: f.pitch,
          roll: f.roll, perched: f.perched, landing: f.landing, controls: { ...f.controls }, input: { ...f.input } },
          camera: { p: camera.position.toArray(), q: camera.quaternion.toArray(), fov: camera.fov, mode: camRig.mode,
            surfaceDistance: __world.collision.nearest(camera.position, 256), projected, parts,
            occluders: hits.map(h => ({ name: h.object.name, distance: h.distance })) } };
      });
      const path = resolve(out, `${mode}-${name}.png`);
      await page.screenshot({ path });
      const capture = { mode, name, state, path, sha256: hash(readFileSync(path)), poseSHA256: hash(JSON.stringify(state.matched)) };
      report.captures.push(capture);
      if (mode === 'candidate') assert.equal(capture.poseSHA256, report.captures.find(c => c.mode === 'baseline' && c.name === name).poseSHA256, 'identical actual pose/input/time');
      save(); console.log(mode, name, state.matched.perched, state.camera.p);
    }
    async function ticks(n) {
      await page.evaluate(n => {
        const renderer = __three.renderer, render = renderer.render;
        renderer.render = () => {};
        try { const t = __setTime(0); __setTime(t + (n - .5) / 120); }
        finally { renderer.render = render; }
      }, n);
      progress = Date.now();
    }
    await snapshot('00-entry');
    await page.keyboard.down('Shift'); await ticks(48); await page.keyboard.up('Shift');
    await snapshot('01-flight');
    await page.keyboard.down('d'); await ticks(60); await page.keyboard.up('d');
    await snapshot('02-turn');
    if (process.env.FLIGHT_ONLY === '1') {
      for (let i = 0; i < 12; i++) { await ticks(12); await snapshot('flight-' + String(i).padStart(2, '0')); }
      run.trace = await page.evaluate(() => __framingTrace);
      await page.close(); save(); continue;
    }
    // Reset through the real authored entry, then ordinary E approach and perch.
    run.resetIndex = await page.evaluate(() => {
      const index = __framingTrace.length;
      __world.map.group.userData.atrium36Enter(); __pause(true); return index;
    });
    await page.keyboard.press('e');
    for (let i = 0; i < 100; i++) {
      await ticks(12);
      if (i === 9) await snapshot('03-approach');
      if (i === 49) await snapshot('04-landing');
    }
    await snapshot('05-perch');
    assert(await page.evaluate(() => __dragon.instance.flight.perched), 'ordinary E landing settles');
    await page.keyboard.press('e'); await ticks(12); await snapshot('06-takeoff');
    await ticks(48); await snapshot('07-departure');
    run.trace = await page.evaluate(() => __framingTrace);
    run.lensPath = await page.evaluate(resetIndex => {
      const { THREE: T } = __three, trace = __framingTrace;
      const scene = __world.map.group.getObjectByName('courtyard35-sponza');
      const ray = new T.Raycaster(), a = new T.Vector3(), b = new T.Vector3(), crossings = [];
      let maxRelativeStep = 0, maxRotation = 0;
      for (let i = 1; i < trace.length; i++) {
        if (i === resetIndex) continue;
        a.fromArray(trace[i - 1].p); b.fromArray(trace[i].p);
        const length = a.distanceTo(b);
        maxRelativeStep = Math.max(maxRelativeStep, Math.hypot(...trace[i].p.map((v, j) =>
          v - trace[i - 1].p[j] - (trace[i].body[j] - trace[i - 1].body[j]))));
        const dot = Math.abs(trace[i].q.reduce((sum, v, j) => sum + v * trace[i - 1].q[j], 0));
        maxRotation = Math.max(maxRotation, 2 * Math.acos(Math.min(1, dot)));
        if (length < 1e-7) continue;
        ray.set(a, b.sub(a).normalize()); ray.near = 1e-5; ray.far = length - 1e-5;
        const hit = ray.intersectObject(scene, true)[0];
        if (hit) crossings.push({ index: i, distance: hit.distance, object: hit.object.name });
      }
      return { samples: trace.length, crossings, maxRelativeStep, maxRotation,
        note: 'Exact rendered center-line segments, excluding explicit entry reset; not a swept near-plane/global proof' };
    }, run.resetIndex);
    if (mode === 'candidate') assert.equal(run.lensPath.crossings.length, 0, 'no actual camera segment crosses an authored wall');
    run.interfaces = await page.evaluate(() => ({ mode: __three.camRig.mode, invert: __world.input.inverted }));
    for (const key of ['c', 'c', 'h', 'h', 'i', 'v', 'g', 'u']) {
      await page.keyboard.press(key); await ticks(1);
      run.samples.push({ key, state: await page.evaluate(() => ({ mode: __three.camRig.mode,
        position: __dragon.state.position.toArray(), atlas: __world.hud.atlasOpen })) });
    }
    assert.deepEqual(run.samples.slice(0, 4).map(s => s.state.mode), ['orbit', 'cinematic', 'head', 'cinematic']);
    await page.keyboard.press('m');
    const atlas = await page.evaluate(() => { const before = __dragon.state.position.toArray(); __pause(false); __advanceFrame(.05); __pause(true); return { open: __world.hud.atlasOpen, before, after: __dragon.state.position.toArray() }; });
    assert(atlas.open); assert.deepEqual(atlas.before, atlas.after); run.atlas = atlas;
    await page.keyboard.press('Escape'); save();
    await page.close();
  }
  assert.equal(report.errors.length, 0);
  report.status = 'PASS'; save();
} catch (e) { report.status = 'FAIL'; report.error = e.stack; save(); throw e; }
finally { clearInterval(watchdog); await browser.close(); }
