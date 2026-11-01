import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { get } from 'node:http';
import { resolve } from 'node:path';

const origin = 'http://127.0.0.1:5281';
const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const hash = b => createHash('sha256').update(b).digest('hex');
const report = { status: 'RUNNING', origin, viewport: [1600, 900], captures: [], checks: [],
  sources: Object.fromEntries(['src/main.js', 'src/dragon/dragon.js', 'src/dragon/cg-materials.js',
    'src/assettrial/characterlook41-materials.js', 'src/assettrial/characterlook41.js',
    'src/assettrial/framing39.js', 'src/assettrial/courtyard35.js', 'public/courtyard35/PROVENANCE.json',
    'tools/characterlook41-trial.mjs'].map(p => [p, hash(readFileSync(new URL('../' + p, import.meta.url)))])),
  renderer: 'Actual WebGL headless SwiftShader, no GPU/FPS or CG acceptance claim',
  sequencing: 'Warm unchanged real coast assets, await coast before compile, unchanged 5s/15s gates',
  openNegatives: ['strictoutside7max1', 'membrane', 'dense244'], errors: [] };
let progress = Date.now();
const save = () => { progress = Date.now(); writeFileSync(resolve(out, 'characterlook41.json'), JSON.stringify(report, null, 2) + '\n'); };
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, protocolTimeout: 180000,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
const watchdog = setInterval(() => { if (Date.now() - progress > 480000) void browser.close(); }, 10000);
watchdog.unref();
const sourceText = url => new Promise((resolve, reject) => {
  get(url, { agent: false }, r => {
    let s = ''; r.setEncoding('utf8'); r.on('data', c => { s += c; });
    r.on('end', () => r.statusCode === 200 ? resolve(s) : reject(Error('HTTP ' + r.statusCode)));
    r.on('error', reject);
  }).on('error', reject);
});
try {
  save();
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  page.on('pageerror', e => { report.errors.push(String(e)); save(); });
  page.on('console', m => { if (m.type() === 'error') { report.errors.push(m.text()); save(); } });
  await page.setRequestInterception(true);
  page.on('request', r => {
    // The markdown prewarm document has no icon. Avoid its unrelated automatic
    // favicon 404; no game/asset/shader request is substituted.
    if (new URL(r.url()).pathname === '/favicon.ico') return void r.respond({ status: 204 });
    if (r.url().includes('/@vite/client')) return void r.respond({ status: 200, contentType: 'application/javascript',
      body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
    if (new URL(r.url()).pathname === '/src/main.js') {
      void sourceText(r.url()).then(body => r.respond({ status: 200, contentType: 'application/javascript',
        body: body.replace('renderer.compile(scene, camera);', 'await map.coast.ready;\nrenderer.compile(scene, camera);')
      })).catch(() => r.abort()); return;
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
  await page.goto(origin + '/src/assettrial/characterlook41.html?q=high', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__characterlook41Ready', { timeout: 90000, polling: 100 });
  report.fixture = await page.evaluate(() => ({
    coast: __world.map.coast.state.status, atrium: __world.map.group.userData.atrium36State.status,
    framing39: __three.camRig.framing39, trial: { ...__characterlook41.state },
  }));
  assert.equal(report.fixture.coast, 'loaded'); assert.equal(report.fixture.atrium, 'loaded');
  assert.equal(report.fixture.framing39, true);
  assert.equal(report.fixture.trial.enabled, false); assert(report.fixture.trial.bindings >= 6);
  report.checks.push('Dedicated entry defaults off; actual corrected-UV atrium and framing39 loaded'); save();
  async function pair(name) {
    for (const mode of ['before', 'after']) {
      const state = await page.evaluate(async enabled => {
        __characterlook41.setEnabled(enabled);
        const { camera, scene, renderer } = __three, d = __dragon.instance;
        renderer.render(scene, camera);
        const geometries = [];
        d.group.traverse(o => {
          if (o.isMesh) geometries.push({ id: o.geometry.uuid, visible: o.visible,
            p: Array.from(o.geometry.attributes.position.array), index: o.geometry.index && Array.from(o.geometry.index.array) });
        });
        const digest = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
          new TextEncoder().encode(JSON.stringify(value))))).map(b => b.toString(16).padStart(2, '0')).join('');
        const lights = []; scene.traverse(o => {
          if (o.isLight) lights.push({ type: o.type, color: o.color.toArray(), intensity: o.intensity,
            p: o.position.toArray(), target: o.target?.position.toArray() });
        });
        return { matched: { camera: { p: camera.position.toArray(), q: camera.quaternion.toArray(), fov: camera.fov },
          lights, exposure: renderer.toneMappingExposure, toneMapping: renderer.toneMapping,
          time: __setTime(0), controls: { ...d.controls }, position: d.group.position.toArray(),
          quaternion: d.group.quaternion.toArray(), geometry: await digest(geometries),
          perched: d.flight.perched }, trial: { ...__characterlook41.state } };
      }, mode === 'after');
      const path = resolve(out, `${name}-${mode}.png`);
      await page.screenshot({ path });
      const bytes = readFileSync(path);
      assert.equal(bytes.readUInt32BE(16), 1600); assert.equal(bytes.readUInt32BE(20), 900);
      const record = { name, mode, state, path, sha256: hash(bytes), matchedSHA256: hash(JSON.stringify(state.matched)) };
      report.captures.push(record);
      if (mode === 'after') {
        const before = report.captures.find(c => c.name === name && c.mode === 'before');
        assert.equal(record.matchedSHA256, before.matchedSHA256, 'identical camera/lights/exposure/pose/topology/vertices');
        assert.notEqual(record.sha256, before.sha256, 'actual rendered material difference');
      }
      console.log(name, mode); save();
    }
  }
  async function ticks(n) {
    await page.evaluate(n => {
      const r = __three.renderer, render = r.render; r.render = () => {};
      try { __setTime(__setTime(0) + (n - .5) / 120); } finally { r.render = render; }
    }, n);
    progress = Date.now();
  }
  await pair('00-fullflight');
  await page.evaluate(() => __view('fh3', 3.6, 38)); await pair('01-face');
  await page.evaluate(() => __view('side', 6.5, 38)); await pair('02-body');
  await page.evaluate(() => __view('wingTop', 12, 45)); await pair('03-wing');
  // Ordered real flight phases, no invented pose or frame interpolation.
  // Return from inspection views to the unchanged architecture chase rig.
  await page.evaluate(() => { __world.map.group.userData.atrium36Enter(); __pause(true); });
  for (let i = 0; i < 8; i++) {
    await ticks(9);
    await pair('phase-' + String(i).padStart(2, '0'));
  }
  await page.evaluate(() => { __world.map.group.userData.atrium36Enter(); __pause(true); });
  await page.keyboard.press('e');
  await ticks(1200);
  assert(await page.evaluate(() => __dragon.instance.flight.perched), 'actual E landing reaches perch');
  await pair('04-perch');
  report.checks.push('13 original matched before/after pairs, eight ordered wing phases; actual E perch');
  const life = await page.evaluate(async () => {
    const api = __characterlook41;
    api.setEnabled(false);
    const materials = [];
    __dragon.instance.group.traverse(o => { if (o.isMesh) materials.push(o.material); });
    for (let i = 0; i < 3; i++) { api.setEnabled(true); api.setEnabled(false); }
    const after = [];
    __dragon.instance.group.traverse(o => { if (o.isMesh) after.push(o.material); });
    const identity = materials.every((m, i) => m === after[i]);
    api.setEnabled(true);
    const gl = __three.renderer.getContext(), ext = gl.getExtension('WEBGL_lose_context');
    if (!ext) throw Error('Real context loss extension unavailable');
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('context loss timeout')), 10000);
      __three.renderer.domElement.addEventListener('webglcontextlost', () => { clearTimeout(timer); resolve(); }, { once: true });
      ext.loseContext();
    });
    const lost = { ...api.state };
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('context restore timeout')), 20000);
      __three.renderer.domElement.addEventListener('webglcontextrestored', () => { clearTimeout(timer); resolve(); }, { once: true });
      // Match the existing atrium lifecycle fixture: request restoration only
      // after the loss event's browser task has completed.
      setTimeout(() => ext.restoreContext(), 100);
    });
    __three.renderer.render(__three.scene, __three.camera);
    const restored = { ...api.state };
    api.dispose(); api.dispose(); api.setEnabled(true);
    return { identity, lost, restored, disposed: { ...api.state } };
  });
  assert(life.identity); assert.equal(life.lost.enabled, false); assert(life.restored.enabled);
  assert(life.disposed.disposed); assert.equal(life.disposed.created, life.disposed.released);
  report.lifecycle = life; report.checks.push('Original identity restoration, repeated toggles, real WebGL context loss/restore, idempotent dispose');
  assert.equal(report.errors.length, 0);
  report.status = 'PASS'; save();
} catch (error) { report.status = 'FAIL'; report.error = error.stack; save(); throw error; }
finally { clearInterval(watchdog); await browser.close(); }
