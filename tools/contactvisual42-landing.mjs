import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { get } from 'node:http';
import { launch } from './atrium36-browser.mjs';

assert.equal(process.env.ORIGIN, 'http://127.0.0.1:5283');
const out = resolve(process.argv[2]); mkdirSync(out, { recursive: true });
const report = { status: 'RUNNING', captures: [], errors: [],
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
  await page.goto(process.env.ORIGIN + '/src/assettrial/contactvisual42.html?q=high&look=trial&contact=posed',
    { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__contactvisual42Ready', { timeout: 90000, polling: 100 });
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
  report.status = 'PASS'; save();
} catch (e) { report.status = 'FAIL'; report.error = e.stack; save(); throw e; }
finally { clearInterval(watchdog); await browser.close(); }
