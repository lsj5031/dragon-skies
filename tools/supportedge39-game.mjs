import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { get } from 'node:http';

const origin = process.env.ORIGIN, out = resolve(process.argv[2]);
assert.equal(origin, 'http://127.0.0.1:5277', 'only the owned exact origin is allowed');
mkdirSync(out, { recursive: true });
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const report = { viewport: [1600, 900], renderer: 'headless SwiftShader, no GPU/FPS claim',
  sources: {}, captures: [], samples: [], cases: [], trusted: [] };
for (const p of ['src/main.js', 'src/dragon/flight.js', 'src/dragon/dragon.js', 'src/world/collision.js',
  'src/assettrial/atrium36.js', 'src/assettrial/courtyard35.js', 'public/courtyard35/PROVENANCE.json',
  'tools/supportedge39-game.mjs'])
  report.sources[p] = hash(readFileSync(new URL('../' + p, import.meta.url)));
writeFileSync(resolve(out, 'harness.mjs'), readFileSync(new URL(import.meta.url)));
let lastProgress = Date.now(), browser;
const save = () => {
  lastProgress = Date.now();
  writeFileSync(resolve(out, 'supportedge39.json'), JSON.stringify(report, null, 2) + '\n');
};
save();
const sourceText = url => new Promise((accept, reject) => {
  get(url, { agent: false }, response => {
    let body = '';
    response.setEncoding('utf8');
    response.on('data', b => { body += b; });
    response.on('end', () => response.statusCode === 200 ? accept(body) : reject(Error(String(response.statusCode))));
    response.on('error', reject);
  }).on('error', reject);
});
const watchdog = setInterval(() => {
  if (Date.now() - lastProgress > 480000) {
    report.watchdog = '8 minute stale watchdog';
    browser?.process()?.kill('SIGTERM');
  }
}, 10000);
watchdog.unref();
try {
  browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true, protocolTimeout: 180000, userDataDir: resolve(out, 'owned-browser-profile'),
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => {
    requestAnimationFrame = () => 0;
    window.__edgeKeys = [];
    for (const kind of ['keydown', 'keyup'])
      document.addEventListener(kind, e => __edgeKeys.push({ kind, key: e.key, trusted: e.isTrusted }), true);
  });
  await page.setRequestInterception(true);
  page.on('request', r => {
    if (r.url().includes('/@vite/client')) return void r.respond({ status: 200,
      contentType: 'application/javascript', body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
    if (new URL(r.url()).pathname === '/src/main.js') {
      void sourceText(r.url()).then(body => r.respond({ status: 200, contentType: 'application/javascript',
        body: body.replace('renderer.compile(scene, camera);', 'await map.coast.ready;\nrenderer.compile(scene, camera);')
          .replace('window.__setTime = (t) => {', 'window.__edgeTime = () => simTime;\nwindow.__setTime = (t) => {') }))
        .catch(() => r.abort());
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
      if (p.endsWith('.jpg')) { const i = new Image(); i.src = base + p; await i.decode(); }
    }));
  });
  await page.goto(origin + '/src/assettrial/atrium36.html?q=high', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('!!window.__world?.map.group.userData.atrium36Enter', { polling: 100, timeout: 90000 });
  report.fixture = await page.evaluate(() => {
    __pause(true);
    const g = __world.map.group.getObjectByName('courtyard35-sponza'), { THREE } = __three;
    window.__edgeBounds = new THREE.Box3().setFromObject(g);
    return { asset: g.userData.state, coast: __world.map.coast.state.status,
      bounds: { min: __edgeBounds.min.toArray(), max: __edgeBounds.max.toArray() },
      radius: __world.collision.radius,
      sequencing: 'real coast prewarm and await before software compilation; load timeouts unchanged' };
  });
  save();
  assert.equal(report.fixture.asset.status, 'loaded');
  assert.equal(report.fixture.asset.maxExtent, 175);
  assert.equal(report.fixture.coast, 'loaded');
  assert.equal(report.fixture.radius, 3.4);
  async function sample(name, capture = false) {
    const state = await page.evaluate(capture => {
      const d = __dragon.instance, f = d.flight, c = __world.collision, { THREE } = __three;
      d.group.updateMatrixWorld(true);
      const g = __world.map.group.getObjectByName('courtyard35-sponza');
      const feet = [];
      d.group.traverseVisible(o => {
        if (!o.isMesh || !/^(leg|toe|footclaw)\d/.test(o.name)) return;
        const p = o.geometry.attributes.position;
        let low = new THREE.Vector3(0, Infinity, 0), vertex = -1;
        for (let i = 0; i < p.count; i++) {
          const v = new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
          if (v.y < low.y) { low = v; vertex = i; }
        }
        const floor = c.contactHeight(low.x, low.z, f.position.y);
        const hit = new THREE.Raycaster(new THREE.Vector3(low.x, f.position.y, low.z),
          new THREE.Vector3(0, -1, 0), 0, 1000).intersectObject(g, true)
          .find(h => h.face.normal.clone().transformDirection(h.object.matrixWorld).y >= .5);
        feet.push({ mesh: o.name, vertex, point: low.toArray(), floor, gap: low.y - floor,
          witness: hit ? { mesh: hit.object.name, triangle: hit.faceIndex, point: hit.point.toArray(),
            normal: hit.face.normal.clone().transformDirection(hit.object.matrixWorld).toArray() } : null });
      });
      const bounds = __edgeBounds;
      let stanceConstraint;
      if (capture && f.perched) {
        // Read the same unmodified rig and reach formula as _supportPose.
        // No solver output, geometry, collider or animation channel is changed.
        const posed = d.rig.pose(f.controls, f.t);
        const limbs = posed.legs.slice(0, 2).map(leg => {
          const [hip, knee, ankle, paw] = leg.joints;
          const socket = hip.clone(); socket.y -= .12 * d._supportBlend;
          socket.applyMatrix4(d.group.matrixWorld);
          const floor = c.contactHeight(socket.x, socket.z, f.position.y);
          const reach = (hip.distanceTo(knee) + knee.distanceTo(ankle)) * .99 + ankle.distanceTo(paw);
          const maximumRootY = floor + .03 + reach - (socket.y - f.position.y);
          return { socket: socket.toArray(), floor, reach, maximumRootY,
            minimumBodyRootY: floor + c.radius + .002,
            incompatibleHeight: floor + c.radius + .002 - maximumRootY };
        });
        stanceConstraint = { limbs, note: 'local horizontal-floor body lower bound versus unchanged forelimb maximum standing height' };
      }
      return { time: __edgeTime(), position: f.position.toArray(), heading: f.heading,
        perched: f.perched, landing: f.landing, bodyDistance: c.nearest(f.position, 256),
        inside: c.insideAbove(f.position), ground: f._groundAt(f.position.x, f.position.z),
        terrain: __ground(f.position.x, f.position.z), input: { ...f.input },
        supportBlend: d._supportBlend, envelope: c.lastEnvelope,
        outsideXZ: f.position.x < bounds.min.x || f.position.x > bounds.max.x ||
          f.position.z < bounds.min.z || f.position.z > bounds.max.z,
        feet: capture ? feet : undefined, minimumFootGap: Math.min(...feet.map(v => v.gap)), stanceConstraint,
        camera: { position: __three.camera.position.toArray(), quaternion: __three.camera.quaternion.toArray() } };
    }, capture);
    report.samples.push({ name, ...state });
    if (capture) {
      // Use the existing developer inspection camera only, not a product camera change.
      await page.evaluate(() => __view('side', 12, 45, false));
      if (name === '01-natural-perch') {
        state.inspection = await page.evaluate(() => {
          const { THREE, camera } = __three, f = __dragon.instance.flight;
          const g = __world.map.group.getObjectByName('courtyard35-sponza');
          const focus = f.position.clone().add(new THREE.Vector3(0, -1, 0)), attempts = [];
          for (const distance of [8, 6, 4]) for (const side of [1, -1]) {
            const position = new THREE.Vector3(side * distance, 1, 0).applyQuaternion(f.quaternion).add(f.position);
            const delta = focus.clone().sub(position);
            const hits = new THREE.Raycaster(position, delta.clone().normalize(), 0, delta.length()).intersectObject(g, true);
            attempts.push({ distance, side, obstructions: hits.map(h => ({ mesh: h.object.name, distance: h.distance })) });
            if (hits.length) continue;
            camera.fov = 55; camera.updateProjectionMatrix();
            __cam(position.toArray(), focus.toArray());
            return { attempts, selected: { position: position.toArray(), focus: focus.toArray() },
              note: 'closer unobstructed inspection viewpoint; no geometry hidden or product camera change' };
          }
          throw Error('No unobstructed bounded side inspection viewpoint');
        });
      }
      state.camera = await page.evaluate(() => ({ position: __three.camera.position.toArray(),
        quaternion: __three.camera.quaternion.toArray() }));
      report.samples.at(-1).camera = state.camera;
      const path = resolve(out, name + '.png');
      await page.screenshot({ path });
      report.captures.push({ name, path, sha256: hash(readFileSync(path)), state });
    }
    save();
    console.log(name, JSON.stringify({ p: state.position, distance: state.bodyDistance,
      perched: state.perched, footGap: state.minimumFootGap, outside: state.outsideXZ }));
    return state;
  }
  async function step(ticks) {
    const elapsed = await page.evaluate(ticks => {
      const before = __edgeTime(); __setTime(before + (ticks - .5) / 120);
      return __edgeTime() - before;
    }, ticks);
    assert(Math.abs(elapsed - ticks / 120) < 1e-9, 'exact bounded fixed steps');
  }
  await sample('00-entry', true);
  // Explicit precondition: unlike the historical full-sequence INTERFACE failure,
  // E below must start airborne with no pending landing. Never toggle an existing perch.
  assert(await page.evaluate(() => !__dragon.instance.flight.perched && !__dragon.instance.flight.landing));
  await page.keyboard.press('e');
  for (let i = 1; i <= 80; i++) {
    await step(12);
    const s = await sample('landing-' + i, i === 1 || i === 80);
    if (s.perched && i >= 40) break;
  }
  await step(240);
  const settled = await sample('01-natural-perch', true);
  assert(settled.perched, 'ordinary E landing settles');
  report.grounding = { minimumFootGap: settled.minimumFootGap, feet: settled.feet, stanceConstraint: settled.stanceConstraint,
    constraint: 'measure rendered geometry under unchanged 3.4m body sphere, do not invent contacts' };
  const before = settled.position;
  await page.keyboard.press('e');
  assert.deepEqual(await page.evaluate(() => __dragon.instance.flight.position.toArray()), before);
  await page.keyboard.down('Shift');
  await step(48);
  assert((await sample('02-takeoff-shift', true)).input.sprint);
  await page.keyboard.up('Shift');
  await page.keyboard.press('v');
  await page.keyboard.press('g');
  assert(await page.evaluate(() => __world.tour.active && __dragon.instance.flight.input === __world.tour.input));
  await page.keyboard.press('v');
  report.interface = await page.evaluate(() => {
    const d = __dragon.instance, revision = d.flight.arrivalRevision;
    __travel('scarlet');
    return { revisionBefore: revision, revisionAfter: d.flight.arrivalRevision,
      blend: d._supportBlend, perched: d.flight.perched, landing: d.flight.landing };
  });
  assert.equal(report.interface.revisionAfter, report.interface.revisionBefore + 1);
  assert.equal(report.interface.blend, 0);
  assert(!report.interface.perched && !report.interface.landing);
  // Two independent authored boundary fixtures, not recovery teleports or a
  // continuous global proof. Begin above actual upward triangles near each end.
  for (const side of [-1, 1]) {
    const fixture = await page.evaluate(side => {
      const { THREE } = __three, b = __edgeBounds;
      const g = __world.map.group.getObjectByName('courtyard35-sponza');
      const candidates = [];
      for (let inset = 10; inset <= 28; inset += 6) for (let z = b.min.z + 5; z < b.max.z - 5; z += 5) {
        const x = side < 0 ? b.min.x + inset : b.max.x - inset;
        const hit = new THREE.Raycaster(new THREE.Vector3(x, b.max.y + 10, z),
          new THREE.Vector3(0, -1, 0), 0, 200).intersectObject(g, true)
          .find(h => h.face.normal.clone().transformDirection(h.object.matrixWorld).y > .8);
        if (hit) candidates.push(hit);
      }
      candidates.sort((a, b) => b.point.y - a.point.y);
      const hit = candidates[0]; if (!hit) throw Error('No authored boundary support');
      __world.input.reset({ holdCourse: true }); __world.actions.reset();
      const f = __dragon.instance.flight;
      f.arrive(hit.point.clone().add(new THREE.Vector3(0, 5, 0)), side * Math.PI / 2);
      // Match the real arrival pipeline before observing the explicit fixture.
      // Otherwise its first snapshot inherits Scarlet's inactive envelope.
      __world.collision.beginStep(f);
      __world.collision.resolve(f, 0);
      f._snapshot();
      __dragon.instance.repose(0);
      __world.collision.lastEnvelope = __world.collision.protectObject(__dragon.instance.group, f);
      return { side, support: hit.point.toArray(), mesh: hit.object.name, triangle: hit.faceIndex,
        start: f.position.toArray(), note: 'explicit legal above-roof starting fixture, not ordinary entry or recovery fix' };
    }, side);
    report.cases.push(fixture);
    await sample(`boundary${side}-00`, true);
    await page.keyboard.down('Shift');
    let outside = false;
    for (let i = 1; i <= 50; i++) {
      await step(12);
      const s = await sample(`boundary${side}-${String(i).padStart(2, '0')}`, i === 1 || i === 25 || i === 50);
      if (s.outsideXZ) { await sample(`boundary${side}-departed`, true); outside = true; break; }
    }
    await page.keyboard.up('Shift');
    fixture.departed = outside;
    assert(outside, 'actual Shift flight leaves the finite architecture bound');
  }
  report.trusted = await page.evaluate(() => __edgeKeys);
  assert(report.trusted.every(e => e.trusted));
  assert(report.samples.every(s => s.bodyDistance >= 3.39 && !s.inside), 'strict body clearance gate');
  assert(report.samples.every(s => s.envelope?.terrainLift <= .25), 'unchanged terrain recovery cap');
  report.status = 'PASS';
} catch (e) { report.status = 'FAIL'; report.error = e.stack; process.exitCode = 1; }
finally {
  save(); clearInterval(watchdog);
  if (browser) {
    let timer;
    const closed = await Promise.race([browser.close().then(() => true),
      new Promise(r => { timer = setTimeout(() => r(false), 15000); timer.unref(); })]);
    clearTimeout(timer);
    report.teardown = closed ? 'closed' : 'owned browser close timed out';
    if (!closed) { browser.process()?.kill('SIGTERM'); process.exitCode = 1; }
    if (closed) rmSync(resolve(out, 'owned-browser-profile'), { recursive: true, force: true });
  }
  save();
}
console.log(JSON.stringify({ status: report.status, error: report.error, cases: report.cases,
  grounding: report.grounding?.minimumFootGap, captures: report.captures.length }));
