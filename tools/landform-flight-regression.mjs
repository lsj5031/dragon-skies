import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

// Scoped adapter: the older landform harness targets 5242. Never use that port.
const root = resolve(new URL('..', import.meta.url).pathname);
const out = resolve(process.argv[2]), origin = 'http://127.0.0.1:5244';
mkdirSync(out, { recursive: true });
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const report = { mode: 'headless Chrome, SwiftShader; one page; CPU wall time only, no GPU/FPS claim',
  viewport: [1600, 900], origin, sha: execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  sources: Object.fromEntries(['src/world/collision.js', 'src/dragon/flight.js', 'src/main.js',
    'src/world/landform-trial.js', 'tools/landform-flight-regression.mjs'].map(p => [p, hash(readFileSync(resolve(root, p)))])),
  cases: [], captures: [], errors: [] };
const provenance = JSON.parse(readFileSync(resolve(root, 'public/asset-trial-env1/PROVENANCE.json')));
const asset = provenance.candidates.find(a => a.id === 'coast_rocks_02');
report.asset = { id: asset.id, page: asset.page, authors: asset.authors, license: provenance.license,
  files: asset.downloads.map(file => {
    const relative = file.path.slice(file.path.indexOf('/coast_rocks_02/') + 1);
    const sha256 = hash(readFileSync(resolve(root, 'public/asset-trial-env1', relative)));
    assert.equal(sha256, file.sha256, `Unchanged acquired asset: ${relative}`);
    return { path: relative, sha256 };
  }) };
const started = Date.now(); let last = started;
const save = stage => {
  last = Date.now();
  writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  appendFileSync(resolve(out, '../progress.jsonl'), JSON.stringify({ utc: new Date().toISOString(), stage }) + '\n');
};
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
  protocolTimeout: 180000,
});
const watchdog = setInterval(() => {
  if (Date.now() - last > 480000 || Date.now() - started > 1200000)
    void browser.close().finally(() => process.exit(143));
}, 1000);
try {
  save('started');
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  page.on('pageerror', e => report.errors.push(e.message));
  await page.setRequestInterception(true);
  page.on('request', r => {
    if (r.url().includes('/@vite/client')) return void r.respond({ status: 200, contentType: 'application/javascript',
      body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
    // Never allow a test to reach an outside service.
    if (!r.url().startsWith(origin) && !r.url().startsWith('blob:') && !r.url().startsWith('data:'))
      return void r.abort();
    void r.continue();
  });
  await page.goto(`${origin}/?q=high&sceneAsset=landform`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  report.geometry = await page.evaluate(async () => {
    const { THREE, renderer } = __three;
    // Software rasterization is expensive. Keep the real fixed-step game
    // path, but submit draws only for original PNGs, not diagnostic queries.
    const draw = renderer.render.bind(renderer);
    window.__landDraw = () => draw(__three.scene, __three.camera);
    renderer.render = () => {};
    __pause(true); await __world.collision.assetsReady;
    await __world.map.group.userData.landformReady; await __renderingReadyPromise;
    const land = __world.map.group.getObjectByName('authored-landform-trial');
    if (land?.userData.state.status !== 'loaded') throw Error(JSON.stringify(land?.userData.state));
    land.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(land), center = box.getCenter(new THREE.Vector3());
    // Derive a side impact and downward boundary from the rendered triangles.
    const ray = new THREE.Raycaster(), meshes = [];
    land.traverse(o => { if (o.isMesh) meshes.push(o); });
    let hit;
    for (const frac of [.35, .2, .5, .1, .7]) {
      const p = new THREE.Vector3(center.x, box.min.y + (box.max.y - box.min.y) * frac, box.max.z + 20);
      ray.set(p, new THREE.Vector3(0, 0, -1));
      const h = ray.intersectObjects(meshes, false)[0];
      if (h) { hit = h.point; break; }
    }
    if (!hit) throw Error('No side surface');
    ray.set(new THREE.Vector3(center.x, box.max.y + 20, center.z), new THREE.Vector3(0, -1, 0));
    const top = ray.intersectObjects(meshes, false)[0]?.point;
    if (!top) throw Error('No top surface');
    window.__landFixture = { hit: hit.toArray(), top: top.toArray(), min: box.min.toArray(), max: box.max.toArray() };
    window.__landTrace = [];
    const c = __world.collision, body = c.resolve, envelope = c.protectObject;
    window.__landSample = () => {
      const f = __dragon.instance.flight, distance = c.nearest(f.position, 50);
      return { flightTime: f.t, position: f.position.toArray(), heading: f.heading, pitch: f.pitch,
        speed: f.speed, distance, bodyResidual: distance < 0 ? null : 3.4 - distance,
        inside: c.insideAbove(f.position) };
    };
    c.resolve = (...args) => {
      const start = performance.now(), contact = body(...args);
      __landTrace.push({ kind: 'body', ms: performance.now() - start, contact: !!contact, sample: __landSample() });
      return contact;
    };
    c.protectObject = (...args) => {
      const result = envelope(...args);
      __landTrace.push({ kind: 'envelope', result, sample: __landSample() });
      return result;
    };
    const actor = [];
    __dragon.instance.group.traverseVisible(o => {
      if (!o.isMesh) return;
      actor.push({ name: o.name, triangles: (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 });
    });
    return { ...__landFixture, state: { ...land.userData.state }, triangles: c.triCount, actor };
  });
  save('exact-rendered-fixture');
  if (process.env.DISCOVER) {
    console.log(JSON.stringify(report.geometry));
  } else {
    assert.equal(report.geometry.state.collisionTriangles, 1260423);
    const cases = [
      { name: 'highspeed-entry', offset: [0, 0, 18], pitch: 0, turn: false },
      { name: 'grazing-turn', offset: [5, 0, 28], pitch: 0, turn: true },
      { name: 'downward-boundary', top: true, offset: [0, 5, 8], pitch: -.62 },
      { name: 'frame-spike', offset: [0, 0, 18], pitch: 0, spike: true },
      { name: 'starting-embedded', offset: [0, 0, -1], pitch: 0, embedded: true },
    ];
    for (const spec of cases) {
      if (process.env.ONLY && !process.env.ONLY.split(',').includes(spec.name)) continue;
      const item = { ...spec, samples: [] };
      item.requested = await page.evaluate(spec => {
        for (const key of ['a', 'w', 'shift']) __key(key, false);
        const f = __dragon.instance.flight, base = spec.top ? __landFixture.top : __landFixture.hit;
        const p = base.map((v, i) => v + spec.offset[i]);
        f.arrive(new __three.THREE.Vector3(...p), Math.PI);
        f.speed = 34; f.pitch = spec.pitch; f._snapshot();
        __dragon.instance.repose(0); __landTrace.length = 0;
        __key('shift', true); if (spec.turn) __key('a', true);
        if (spec.top) __key('w', true);
        const h = __landFixture.hit;
        __cam([h[0] - 32, h[1] + 24, h[2] + 42], [h[0], h[1] + 3, h[2] - 7]);
        return __landSample();
      }, spec);
      assert(spec.embedded ? item.requested.distance >= 0 && item.requested.distance < 3.4 :
        item.requested.distance < 0 || item.requested.distance >= 3.39,
        `${spec.name}: actual embedded versus initially clear body: ${JSON.stringify(item.requested)}`);
      save(`${spec.name}-requested`);
      for (let i = 0; i <= 60; i++) {
        item.samples.push(await page.evaluate(({ i, spike }) => {
          const before = __landTrace.length;
          if (i) { __pause(false); __advanceFrame(spike && i === 15 ? .6 : 1 / 60); __pause(true); }
          return { ...__landSample(), envelopeSteps: __landTrace.slice(before).filter(t => t.kind === 'envelope').length };
        }, { i, spike: spec.spike }));
        if ([0, 1, 15, 30, 60].includes(i)) {
          const state = await page.evaluate(() => {
            const { renderer, scene, camera } = __three;
            __landDraw();
            return { sample: __landSample(), camera: [camera.position.toArray(), camera.quaternion.toArray(), camera.fov],
              controls: { ...__dragon.instance.flight.controls }, quaternion: __dragon.instance.group.quaternion.toArray() };
          });
          const path = resolve(out, `${spec.name}-${String(i).padStart(3, '0')}.png`);
          await page.screenshot({ path });
          report.captures.push({ path, sha256: hash(readFileSync(path)), state });
          save(`${spec.name}-${i}`);
        }
      }
      Object.assign(item, await page.evaluate(() => {
        // Non-mutating re-query: never conceal a remaining penetration by
        // resolving the real actor again before measuring or capturing it.
        const f = __dragon.instance.flight, dummy = {
          position: f.position.clone(), targetAlt: f.targetAlt, pitch: f.pitch,
          verticalSpeed: f.verticalSpeed, speed: f.speed, state: {},
        };
        const trace = __landTrace.slice();
        const settled = __world.collision.protectObject(__dragon.instance.group.clone(true), dummy);
        return { trace, settled };
      }));
      const post = item.trace.filter(t => t.kind === 'envelope');
      item.minDistance = Math.min(...post.map(t => t.sample.distance).filter(d => d >= 0));
      item.maxBodyResidual = Math.max(...post.map(t => t.sample.bodyResidual ?? 0));
      item.maxSolidResidual = Math.max(...post.map(t => t.result.solidResidual ?? 0));
      item.recoveringSteps = post.filter(t => t.result.recovering).length;
      item.blockedSteps = post.filter(t => t.result.blocked).length;
      item.actualContacts = item.trace.filter(t => t.contact || t.result?.pushes).length;
      if (spec.spike) assert.equal(item.samples[15].envelopeSteps, 10, 'real frame spike retains production ten-step cap');
      item.passed = post.length > 0 && post.every(t => !t.sample.inside && t.sample.position.every(Number.isFinite) &&
        (t.sample.distance < 0 || t.sample.distance >= 3.39)) &&
        item.actualContacts > 0 && post.every(t => (t.result.solidResidual ?? 0) < .01) &&
        !item.settled.recovering && (item.settled.displacement || 0) < .01;
      report.cases.push(item); save(`${spec.name}-complete`);
    }
    assert.deepEqual(report.errors, []);
    report.status = report.cases.every(c => c.passed) ? 'PASS' : 'FAIL';
    if (report.status === 'FAIL') process.exitCode = 1;
  }
} catch (error) { report.status = 'ERROR'; report.error = error.stack; process.exitCode = 1; }
finally { save('finished'); clearInterval(watchdog); await browser.close(); }
console.log(JSON.stringify({ status: report.status, error: report.error, geometry: report.geometry,
  cases: report.cases.map(({ name, passed, minDistance, maxBodyResidual, maxSolidResidual,
    recoveringSteps, blockedSteps, actualContacts, settled }) => ({ name, passed, minDistance,
    maxBodyResidual, maxSolidResidual, recoveringSteps, blockedSteps, actualContacts, settled })) }));
