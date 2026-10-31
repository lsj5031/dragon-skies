import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const out = resolve(process.argv[2]), origin = process.env.ORIGIN || 'http://127.0.0.1:5268';
mkdirSync(out, { recursive: true });
const hash = b => createHash('sha256').update(b).digest('hex');
const baseline = process.env.BASELINE === '1';
const base = 'e0a9f1e4649021490e96b40f83fe393ad0ce2b05';
const report = { renderer: 'headless SwiftShader; no GPU/FPS claim', viewport: [1600, 900],
  baseline, base, sources: {}, captures: [], samples: [] };
for (const p of ['src/world/collision.js', 'src/main.js', 'src/dragon/flight.js',
  'src/assettrial/courtyard35.js', 'public/courtyard35/sponza.gltf',
  'tools/shellsupport36-game.mjs', 'tools/courtyard35-safety.mjs'])
  report.sources[p] = hash(readFileSync(new URL(`../${p}`, import.meta.url)));
const save = () => writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  await page.setRequestInterception(true);
  page.on('request', r => {
    if (r.url().includes('/@vite/client')) return void r.respond({ status: 200,
      contentType: 'application/javascript', body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
    if (baseline && new URL(r.url()).pathname === '/src/world/collision.js') {
      void fetch(r.url()).then(r => r.text()).then(body => {
        const source = execFileSync('git', ['-C', resolve(new URL('..', import.meta.url).pathname),
          'show', `${base}:src/world/collision.js`], { encoding: 'utf8' });
        report.loadedCollisionSHA256 = hash(source);
        return r.respond({ status: 200, contentType: 'application/javascript',
          body: source.replace(/^import .*;$/m, body.match(/^import .*;$/m)[0]) });
      }).catch(() => r.abort());
      return;
    }
    void r.continue();
  });
  await page.goto(`${origin}/courtyard35/ATTRIBUTION.md`);
  await page.evaluate(async () => {
    const base = '/src/world/assets/namaqualand_boulder_02/';
    await Promise.all(['namaqualand_boulder_02_2k.gltf', 'namaqualand_boulder_02.bin',
      ...['diff', 'nor_gl', 'arm'].map(k => `textures/namaqualand_boulder_02_${k}_2k.jpg`)]
      .map(async p => {
        const r = await fetch(base + p); if (!r.ok) throw Error(p); await r.arrayBuffer();
        if (p.endsWith('.jpg')) { const i = new Image(); i.src = base + p; await i.decode(); }
      }));
  });
  await page.goto(`${origin}/src/assettrial/courtyard35.html?q=high`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  await page.waitForFunction('!!window.__world.map.group.userData.courtyard35Ready', { timeout: 30000 });
  report.fixture = await page.evaluate(async () => {
    __pause(true); await __world.map.group.userData.courtyard35Ready;
    const { THREE } = __three, g = __world.map.group.getObjectByName('courtyard35-sponza');
    if (g.userData.state.status !== 'loaded') throw Error(JSON.stringify(g.userData.state));
    const [x, y, z] = g.userData.state.origin;
    const hit = new THREE.Raycaster(new THREE.Vector3(x, y + 2, z),
      new THREE.Vector3(0, -1, 0), 0, 5).intersectObject(g, true)[0];
    if (!hit) throw Error('No real courtyard floor');
    window.__shellFloor = hit.point.toArray();
    window.__shellContacts = [];
    const c = __world.collision, original = c.resolve;
    c.resolve = (f, dt) => {
      const before = f.position.clone(), insideBefore = c.insideAbove(before), response = original(f, dt);
      __shellContacts.push({ before: before.toArray(), after: f.position.toArray(), insideBefore,
        normal: response?.normal.toArray(), inside: response?.inside, verticalSpeed: f.verticalSpeed });
      return response;
    };
    const f = __dragon.instance.flight;
    f.arrive(hit.point.clone().add(new THREE.Vector3(0, .05, 0)), Math.PI / 2);
    f.pitch = -.3; f.verticalSpeed = -4; f._snapshot(); __dragon.instance.repose(0);
    return { asset: { ...g.userData.state }, floor: hit.point.toArray(),
      authoredNormal: hit.face.normal.clone().transformDirection(hit.object.matrixWorld).toArray(),
      radius: c.radius, collisionTriangles: c.triCount, requested: f.position.toArray() };
  });
  async function capture(name) {
    const state = await page.evaluate(() => {
      const f = __dragon.instance.flight, [x, y, z] = __shellFloor;
      __cam([x - 14, y + 9, z], [x, y + 6, z]);
      return { position: f.position.toArray(), heading: f.heading, pitch: f.pitch,
        verticalSpeed: f.verticalSpeed, controls: { ...f.controls },
        bodyDistance: __world.collision.nearest(f.position, 256),
        inside: __world.collision.insideAbove(f.position), envelope: __world.collision.lastEnvelope,
        camera: [__three.camera.position.toArray(), __three.camera.quaternion.toArray()] };
    });
    const path = resolve(out, `${name}.png`);
    await page.screenshot({ path });
    report.captures.push({ name, path, sha256: hash(readFileSync(path)), state }); save();
  }
  await capture('00-requested');
  const steps = Number(process.env.STEPS || 12);
  for (let i = 1; i <= steps; i++) {
    const sample = await page.evaluate(() => {
      __pause(false); __advanceFrame(1 / 120); __pause(true);
      const f = __dragon.instance.flight;
      return { position: f.position.toArray(), inside: __world.collision.insideAbove(f.position),
        distance: __world.collision.nearest(f.position, 256), envelope: __world.collision.lastEnvelope };
    });
    report.samples.push(sample);
    report.contacts = await page.evaluate(() => __shellContacts);
    save();
    if ([1, steps].includes(i)) await capture(`${String(i).padStart(2, '0')}-step`);
  }
  report.contacts = await page.evaluate(() => __shellContacts);
  report.lifecycle = await page.evaluate(() => {
    const g = __world.map.group.getObjectByName('courtyard35-sponza');
    g.removeFromParent(); g.userData.dispose();
    return { state: g.userData.state.status, visible: g.visible, triangles: __world.collision.triCount,
      creditRemoved: !document.body.textContent.includes('Scene trial:') };
  });
  const first = report.contacts.find(c => c.normal);
  assert(first && first.normal[1] > .55 && first.after[1] > first.before[1],
    'actual game fixed-step floor response must support from above, not eject downward');
  assert.equal(report.fixture.radius, 3.4);
  assert(report.samples.every(s => s.distance >= 3.39 && !s.inside), 'exact body clearance retained');
  assert(report.samples.every(s => s.envelope.terrainLift <= .25), 'terrain recovery bound retained');
  assert.equal(report.lifecycle.state, 'disposed'); assert.equal(report.lifecycle.visible, false);
  assert(report.lifecycle.creditRemoved);
  report.status = 'PASS';
} catch (e) { report.status = 'FAIL'; report.error = e.stack; process.exitCode = 1; }
finally { save(); await browser.close(); }
console.log(JSON.stringify({ status: report.status, first: report.contacts?.find(c => c.normal),
  minBodyDistance: Math.min(...report.samples.map(s => s.distance)), error: report.error }));
