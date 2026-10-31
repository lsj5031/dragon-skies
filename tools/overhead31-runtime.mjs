import puppeteer from 'puppeteer-core';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const root = resolve(new URL('..', import.meta.url).pathname), out = resolve(process.argv[2]);
const label = process.argv[3], origin = 'http://127.0.0.1:5261';
const base = '8e39a46e95d41324da374075755e066a80c13c9b';
const old = process.argv.includes('--baseline') ? execFileSync('git', ['-C', root, 'show',
  `${base}:src/world/collision.js`], { encoding: 'utf8' }) : null;
const hash = x => createHash('sha256').update(x).digest('hex');
mkdirSync(out, { recursive: true });
const report = { label, origin, viewport: [1600, 900], renderer: 'headless SwiftShader, no GPU/FPS claim',
  base, sha: execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  sources: Object.fromEntries(['src/world/collision.js', 'src/main.js', 'src/dragon/flight.js',
    'tools/overhead31-runtime.mjs'].map(p => [p, hash(p === 'src/world/collision.js' && old || readFileSync(resolve(root, p)))])),
  cases: [], captures: [], errors: [] };
const save = () => writeFileSync(resolve(out, `${label}.json`), JSON.stringify(report, null, 2));
save();
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'], protocolTimeout: 120000 });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => {
    requestAnimationFrame = () => 0; window.__oEvents = [];
    addEventListener('keydown', e => __oEvents.push({ key: e.key, trusted: e.isTrusted }));
  });
  page.on('pageerror', e => report.errors.push(e.message));
  await page.setRequestInterception(true);
  page.on('request', r => {
    if (r.url().includes('/@vite/client')) return void r.respond({ status: 200, contentType: 'application/javascript',
      body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
    if (old && new URL(r.url()).pathname === '/src/world/collision.js') {
      const body = old.replace("'three'", "'/node_modules/.vite/deps/three.js'");
      report.transportSHA256 = hash(body);
      return void r.respond({ status: 200, contentType: 'application/javascript', body });
    }
    if (!(r.url().startsWith(origin + '/') || /^(blob:|data:)/.test(r.url()))) return void r.abort();
    void r.continue();
  });
  await page.goto(origin + '/?q=high', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  await page.evaluate(async () => {
    await __renderingReadyPromise;
    const { THREE, renderer, scene, camera } = __three;
    const draw = renderer.render.bind(renderer); window.__oDraw = () => draw(scene, camera); renderer.render = () => {};
    window.__oFactory = (await import('/src/world/collision.js')).createCollision;
    window.__oOriginal = { ...__world.collision };
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1, 4, 30), new THREE.MeshStandardMaterial({ color: 0x9b795e }));
    wall.name = 'finite-wall'; wall.position.set(57, 200, 820);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(12, 1, 12), new THREE.MeshStandardMaterial({ color: 0x718793 }));
    roof.name = 'finite-roof'; roof.position.set(57, 205, 820);
    scene.add(wall, roof); window.__oSolids = [wall, roof];
  });
  for (const spec of [{ name: 'roof-closed-held-forward' }, { name: 'roof-freeedge', edge: true },
    { name: 'roof-turn-reversal', reversal: true }, { name: 'roof-downward-spike', spike: true }]) {
    for (const key of ['Shift', 'a', 'd', 'w']) await page.keyboard.up(key);
    const fixture = await page.evaluate(spec => {
      const { THREE, camRig, camera } = __three, f = __dragon.instance.flight, c = __world.collision;
      const fresh = __oFactory({ sources: __oSolids });
      for (const k of ['beginStep', 'resolve', 'protectObject', 'nearest', 'insideAbove', 'handlesTerrain',
        'contactHeight', 'clipCamera']) c[k] = fresh[k];
      f.arrive(new THREE.Vector3(60, 200, spec.edge ? 824.5 : 820), 0);
      f.speed = 34; f._snapshot(); __dragon.instance.repose(0);
      camRig.mode = 'cinematic'; camRig.pos.copy(f.position).add(new THREE.Vector3(28, 20, 32));
      camRig.look.copy(f.position); camRig.focus = f.position.clone();
      camRig.vel.set(0, 0, 0); camRig.lookVel.set(0, 0, 0);
      camera.position.copy(camRig.pos); camera.lookAt(f.position);
      const box = new THREE.Box3(new THREE.Vector3(51, 204.5, 814), new THREE.Vector3(63, 205.5, 826));
      const sample = () => {
        const p = f.position, q = box.clampPoint(p, new THREE.Vector3());
        let posedRoofDistance = Infinity, vertex;
        __dragon.instance.group.updateMatrixWorld(true);
        __dragon.instance.group.traverseVisible(o => {
          if (!o.isMesh || !o.geometry?.attributes.position) return;
          const a = o.geometry.attributes.position, v = new THREE.Vector3(), near = v.clone();
          for (let i = 0; i < a.count; i++) {
            v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld);
            const d = v.distanceTo(box.clampPoint(v, near));
            if (d < posedRoofDistance) { posedRoofDistance = d; vertex = { mesh: o.name, i, position: v.toArray() }; }
          }
        });
        return { position: p.toArray(), heading: f.heading, pitch: f.pitch, speed: f.speed, time: f.t,
          input: { ...f.input }, controls: { ...f.controls }, inside: c.insideAbove(p), distance: c.nearest(p, 4),
          bodyRoofGap: p.distanceTo(q) - 3.4, posedRoofDistance, vertex };
      };
      window.__oSample = sample; window.__oTrace = [];
      const begin = c.beginStep, body = c.resolve, posed = c.protectObject; let record;
      c.beginStep = actor => { if (actor === f) record = { before: sample() }; return begin(actor); };
      c.resolve = (actor, dt) => {
        if (actor !== f) return body(actor, dt);
        record.proposed = { position: actor.position.toArray(), input: { ...actor.input } };
        const contact = body(actor, dt); record.body = { position: actor.position.toArray(), contact }; return contact;
      };
      c.protectObject = (group, actor) => {
        const result = posed(group, actor);
        if (actor === f) { record.after = sample(); record.result = result; __oTrace.push(record); }
        return result;
      };
      __pause(false);
      return { initial: sample(), geometry: { wall: [1, 4, 30], roof: [12, 1, 12],
        wallPosition: [57, 200, 820], roofPosition: [57, 205, 820] }, radius: c.radius };
    }, spec);
    const item = { spec, fixture, checkpoints: [] }; report.cases.push(item);
    await page.keyboard.down('Shift');
    if (spec.reversal) await page.keyboard.down('a');
    if (spec.spike) await page.keyboard.down('w');
    for (let frame = 0; frame <= 32; frame++) {
      if (frame === 16 && spec.reversal) { await page.keyboard.up('a'); await page.keyboard.down('d'); }
      const state = await page.evaluate(({ frame, spec }) => {
        if (frame) __advanceFrame(spec.spike && frame === 12 ? .6 : 1 / 60);
        if (![0, 1, 8, 16, 32].includes(frame)) return null;
        __oDraw();
        return { actor: __oSample(), camera: { position: __three.camera.position.toArray(),
          quaternion: __three.camera.quaternion.toArray(), mode: __three.camRig.mode } };
      }, { frame, spec });
      if (state) {
        const path = resolve(out, `${label}-${spec.name}-${String(frame).padStart(3, '0')}.png`);
        await page.screenshot({ path }); report.captures.push({ path, sha256: hash(readFileSync(path)), frame, case: spec.name });
        item.checkpoints.push({ frame, ...state }); save();
      }
    }
    item.trace = await page.evaluate(() => __oTrace);
    item.events = await page.evaluate(() => __oEvents);
    save();
  }
} catch (error) { report.error = error.stack; process.exitCode = 1; }
finally { save(); await browser.close(); }
console.log(JSON.stringify({ label, error: report.error, cases: report.cases.map(c => ({ name: c.spec.name,
  steps: c.trace?.length, initialGap: c.fixture.initial.bodyRoofGap,
  minGap: Math.min(...(c.trace ?? []).map(t => t.after.bodyRoofGap)),
  posedHits: c.trace?.filter(t => t.after.posedRoofDistance < 1e-6).length })) }));
