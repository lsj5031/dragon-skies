import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const root = resolve(new URL('..', import.meta.url).pathname);
const out = resolve(process.argv[2]), label = process.argv[3] ?? 'baseline';
const base = '5a7aed43b8ca8a07e5f59d42a3f515371af5109f';
const baselineSource = process.argv.includes('--baseline') ?
  execFileSync('git', ['-C', root, 'show', `${base}:src/world/collision.js`], { encoding: 'utf8' }) : null;
mkdirSync(out, { recursive: true });
const report = { label, started: new Date().toISOString(), viewport: [1600, 900],
  renderer: 'headless SwiftShader, no GPU/FPS claim',
  sha: execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  sources: Object.fromEntries(['src/world/collision.js', 'src/main.js', 'src/dragon/flight.js', 'tools/recoveryplay30.mjs']
    .map(p => [p, createHash('sha256').update(readFileSync(resolve(root, p))).digest('hex')])),
  cases: [], captures: [], errors: [] };
if (baselineSource) {
  report.collisionRevision = base;
  report.sources['src/world/collision.js'] = createHash('sha256').update(baselineSource).digest('hex');
}
let last = Date.now();
const save = () => { last = Date.now(); writeFileSync(resolve(out, `${label}.json`), JSON.stringify(report, null, 2)); };
save();
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'], protocolTimeout: 120000 });
const start = Date.now();
const watchdog = setInterval(() => {
  if (Date.now() - last > 480000 || Date.now() - start > 960000)
    void browser.close().finally(() => process.exit(143));
}, 1000);
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => {
    // Drive the unmodified real fixed-step tick explicitly, not wall-clock RAF.
    window.__rpNativeRAF = requestAnimationFrame;
    requestAnimationFrame = () => 0;
    window.__rpEvents = [];
    addEventListener('keydown', e => __rpEvents.push({ key: e.key, trusted: e.isTrusted }));
  });
  page.on('pageerror', e => report.errors.push(e.message));
  await page.setRequestInterception(true);
  page.on('request', r => {
    if (r.url().includes('/@vite/client')) return void r.respond({ status: 200, contentType: 'application/javascript',
      body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
    if (baselineSource && new URL(r.url()).pathname === '/src/world/collision.js') {
      const body = baselineSource.replace("'three'", "'/node_modules/.vite/deps/three.js'");
      report.collisionTransportSHA256 = createHash('sha256').update(body).digest('hex');
      return void r.respond({ status: 200, contentType: 'application/javascript', body });
    }
    if (!/^(http:\/\/127\.0\.0\.1:5259\/|data:|blob:)/.test(r.url())) return void r.abort();
    void r.continue();
  });
  await page.goto('http://127.0.0.1:5259/?q=high&sceneAsset=natural-vignette', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  report.fixture = await page.evaluate(async () => {
    await __world.collision.assetsReady;
    await __world.map.group.userData.naturalVignetteReady;
    await __renderingReadyPromise;
    const { THREE } = __three, trial = __world.map.group.getObjectByName('natural-vignette');
    if (trial?.userData.state.status !== 'loaded')
      throw Error(`Natural vignette unavailable: ${JSON.stringify(trial?.userData.state)}`);
    const solids = [];
    trial.traverse(o => { if (o.isMesh && !/leaves|twig/.test(o.material?.name ?? '')) solids.push(o); });
    const rock = solids.find(o => o.material.name === 'boulder_02');
    const box = new THREE.Box3().setFromObject(rock), center = box.getCenter(new THREE.Vector3());
    const ray = new THREE.Raycaster(new THREE.Vector3(box.max.x + 20, center.y, center.z), new THREE.Vector3(-1, 0, 0));
    const hit = ray.intersectObject(rock, false)[0];
    if (!hit) throw Error('No actual rock surface');
    window.__rpBase = hit.point.toArray();
    const draw = __three.renderer.render.bind(__three.renderer);
    window.__rpDraw = () => draw(__three.scene, __three.camera);
    __three.renderer.render = () => {};
    const c = __world.collision, f = __dragon.instance.flight;
    const sample = () => ({ position: f.position.toArray(), flightTime: f.t, heading: f.heading, pitch: f.pitch,
      speed: f.speed, input: { ...f.input }, controls: { ...f.controls }, arrivalRevision: f.arrivalRevision,
      inside: c.insideAbove(f.position), distance: c.nearest(f.position, 4) });
    window.__rpSample = sample;
    const begin = c.beginStep, body = c.resolve, posed = c.protectObject;
    window.__rpTrace = [];
    let record;
    c.beginStep = actor => {
      if (actor === f) record = { before: sample() };
      return begin(actor);
    };
    c.resolve = (actor, dt) => {
      if (actor !== f) return body(actor, dt);
      record.proposed = sample();
      const contact = body(actor, dt);
      record.body = { after: sample(), contact };
      return contact;
    };
    c.protectObject = (group, actor) => {
      const result = posed(group, actor);
      if (actor === f) {
        record.after = sample(); record.result = result;
        record.step = actor.position.distanceTo(new THREE.Vector3(...record.before.position));
        __rpTrace.push(record);
      }
      return result;
    };
    window.__rpCheckpoint = () => {
      const { camera } = __three;
      camera.updateMatrixWorld(true);
      const ndc = f.position.clone().project(camera);
      return { actor: sample(), camera: { position: camera.position.toArray(), quaternion: camera.quaternion.toArray(),
        mode: __three.camRig.mode, ndc: ndc.toArray() }, trace: __rpTrace.slice() };
    };
    return { surface: hit.point.toArray(), face: hit.faceIndex, bounds: [box.min.toArray(), box.max.toArray()],
      radius: c.radius, triangles: c.triCount };
  });
  const specs = process.argv.includes('--travel-only') ? [] : [
    { name: 'hold-forward', keys: ['Shift'] },
    { name: 'grazing-turn-reversal', keys: ['Shift', 'a'], turn: true },
    { name: 'downward-spike', keys: ['Shift', 'w'], spike: true },
    { name: 'arrival-reset', keys: ['Shift'], arrival: true },
  ];
  for (const spec of specs) {
    for (const key of ['Shift', 'a', 'd', 'w']) await page.keyboard.up(key);
    await page.evaluate(spec => {
      const { THREE, camera, camRig } = __three, f = __dragon.instance.flight;
      const p = new THREE.Vector3(...__rpBase); p.x -= .25; if (spec.turn) p.z += 2;
      f.arrive(p, -Math.PI / 2); f.speed = 34; f._snapshot(); __dragon.instance.repose(0);
      camRig.mode = 'cinematic'; camRig.pos.copy(p).add(new THREE.Vector3(28, 20, 32));
      camRig.look.copy(p); camRig.focus = p.clone(); camRig.vel.set(0, 0, 0); camRig.lookVel.set(0, 0, 0);
      camera.position.copy(camRig.pos); camera.lookAt(p); __rpTrace.length = 0; __pause(false);
    }, spec);
    for (const key of spec.keys) await page.keyboard.down(key);
    const item = { spec, checkpoints: [] }; report.cases.push(item);
    for (let frame = 0; frame <= 60; frame++) {
      if (spec.turn && frame === 16) { await page.keyboard.up('a'); await page.keyboard.down('d'); }
      const state = await page.evaluate(({ frame, spec }) => {
        if (spec.arrival && frame === 16) {
          const f = __dragon.instance.flight;
          f.arrive(f.position.clone(), f.heading);
        }
        if (frame) __advanceFrame(spec.spike && frame === 12 ? .6 : [1 / 120, 1 / 60, 1 / 30][frame % 3]);
        return [0, 1, 12, 16, 30, 60].includes(frame) ? __rpCheckpoint() : null;
      }, { frame, spec });
      if (state) {
        item.checkpoints.push({ frame, ...state });
        await page.evaluate(() => __rpDraw());
        const path = resolve(out, `${label}-${spec.name}-${String(frame).padStart(3, '0')}.png`);
        await page.screenshot({ path });
        report.captures.push({ path, sha256: createHash('sha256').update(readFileSync(path)).digest('hex') });
        save();
      }
    }
    item.events = await page.evaluate(() => __rpEvents);
    assert(item.events.every(e => e.trusted));
    save();
  }
  if (process.argv.includes('--travel-only')) {
    report.travel = {};
    await page.evaluate(() => {
      const { THREE } = __three, f = __dragon.instance.flight;
      const p = new THREE.Vector3(...__rpBase); p.x -= .25;
      f.arrive(p, -Math.PI / 2); f._snapshot(); __dragon.instance.repose(0);
      __pause(false); __rpTrace.length = 0;
    });
    await page.keyboard.down('Shift');
    await page.evaluate(() => __advanceFrame(1 / 120));
    await page.keyboard.up('Shift');
    await page.keyboard.press('e');
    report.travel.before = await page.evaluate(() => ({ ...__rpCheckpoint(),
      landing: structuredClone(__dragon.instance.flight.landing) }));
    assert(report.travel.before.landing, 'trusted E requests a real landing while recovering');
    await page.evaluate(() => __rpDraw());
    const beforePath = resolve(out, `${label}-before-travel.png`); await page.screenshot({ path: beforePath });
    report.captures.push({ path: beforePath, sha256: createHash('sha256').update(readFileSync(beforePath)).digest('hex') });
    await page.evaluate(() => { requestAnimationFrame = __rpNativeRAF; });
    await page.click('#open-atlas');
    await page.waitForFunction('window.__world.hud.atlasReady', { polling: 100, timeout: 30000 });
    await page.click('#atlas-destinations button[data-place="scarlet"]');
    await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('#atlas')).opacity) < .01,
      { polling: 50, timeout: 30000 });
    report.travel.after = await page.evaluate(() => {
      requestAnimationFrame = () => 0; __rpDraw();
      return { ...__rpCheckpoint(), landing: structuredClone(__dragon.instance.flight.landing) };
    });
    report.travel.events = await page.evaluate(() => __rpEvents);
    assert(report.travel.events.length > 0 && report.travel.events.every(e => e.trusted));
    const path = resolve(out, `${label}-travel.png`); await page.screenshot({ path });
    report.captures.push({ path, sha256: createHash('sha256').update(readFileSync(path)).digest('hex') });
    assert(report.travel.after.actor.arrivalRevision > report.travel.before.actor.arrivalRevision);
    assert.equal(report.travel.after.landing, null);
    assert(!report.travel.after.actor.input.manual && !report.travel.after.actor.input.sprint);
    save();
  }
  assert.deepEqual(report.errors, []);
} catch (error) { report.error = error.stack; process.exitCode = 1; }
finally { save(); clearInterval(watchdog); await browser.close(); }
console.log(JSON.stringify({ label, error: report.error, cases: report.cases.map(c => {
  const t = c.checkpoints.at(-1).trace;
  return { name: c.spec.name, steps: t.length, maxStep: Math.max(...t.map(x => x.step)),
    recovering: t.filter(x => x.result.recovering).length, final: t.at(-1)?.after };
}) }));
