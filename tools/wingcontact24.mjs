import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const root = resolve(new URL('..', import.meta.url).pathname);
const out = resolve(process.argv[2]), origin = 'http://127.0.0.1:5250';
const legacyAttribution = process.argv.includes('--legacy-attribution');
mkdirSync(out, { recursive: true });
const hash = x => createHash('sha256').update(x).digest('hex');
const report = { mode: 'Headless Chrome / SwiftShader, no GPU or FPS claim', viewport: [1600, 900],
  attribution: legacyAttribution ? 'legacy shared flag (superseded)' : 'player identity / synchronous body call',
  sha: execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  sources: Object.fromEntries(['src/main.js', 'src/dragon/dragon.js', 'src/dragon/flight.js',
    'src/world/collision.js', 'src/world/landform-trial.js', 'tools/wingcontact24.mjs',
    'tools/player-body-observer.mjs']
    .map(p => [p, hash(readFileSync(resolve(root, p)))])), cases: [], captures: [], errors: [] };
const provenance = JSON.parse(readFileSync(resolve(root, 'public/asset-trial-env1/PROVENANCE.json')));
const asset = provenance.candidates.find(a => a.id === 'coast_rocks_02');
report.asset = { id: asset.id, page: asset.page, authors: asset.authors, license: provenance.license,
  files: asset.downloads.map(f => {
    const path = f.path.slice(f.path.indexOf('/coast_rocks_02/') + 1);
    const sha256 = hash(readFileSync(resolve(root, 'public/asset-trial-env1', path)));
    assert.equal(sha256, f.sha256); return { path, sha256 };
  }) };
const scanRoot = resolve(root, 'src/world/assets/namaqualand_boulder_02');
const scan = JSON.parse(readFileSync(resolve(scanRoot, 'PROVENANCE.json')));
report.contactAsset = { id: scan.id, page: scan.page, authors: scan.authors, license: scan.license,
  files: scan.downloads.map(f => {
    const sha256 = hash(readFileSync(resolve(scanRoot, f.path)));
    assert.equal(sha256, f.sha256); return { path: f.path, sha256 };
  }) };
let last = Date.now(); const start = last;
const save = stage => {
  last = Date.now();
  writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  appendFileSync(resolve(out, '../progress.jsonl'), JSON.stringify({ utc: new Date().toISOString(), stage }) + '\n');
};
save('verified-sources-and-asset');
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'], protocolTimeout: 180000,
});
const watchdog = setInterval(() => {
  if (Date.now() - last > 480000 || Date.now() - start > 1200000)
    void browser.close().finally(() => process.exit(143));
}, 1000);
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => {
    requestAnimationFrame = () => 0;
    window.__contactInputEvents = [];
    addEventListener('keydown', e => __contactInputEvents.push({ key: e.key, trusted: e.isTrusted }));
  });
  page.on('pageerror', e => report.errors.push(e.message));
  await page.setRequestInterception(true);
  page.on('request', r => {
    if (r.url().includes('/@vite/client')) return void r.respond({ status: 200,
      contentType: 'application/javascript', body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
    if (!r.url().startsWith(origin) && !/^(blob:|data:)/.test(r.url())) return void r.abort();
    void r.continue();
  });
  await page.goto(`${origin}/?q=high&sceneAsset=landform`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  report.fixture = await page.evaluate(async legacyAttribution => {
    const { THREE, renderer, scene, camera } = __three;
    const draw = renderer.render.bind(renderer);
    window.__contactDraw = () => draw(scene, camera); renderer.render = () => {};
    __pause(true); await __world.collision.assetsReady;
    await __world.map.group.userData.landformReady; await __renderingReadyPromise;
    const land = __world.map.coast.group.children[0];
    if (__world.map.coast.state.status !== 'loaded') throw Error(JSON.stringify(__world.map.coast.state));
    land.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(land), center = box.getCenter(new THREE.Vector3());
    const ray = new THREE.Raycaster(), meshes = [];
    land.traverse(o => { if (o.isMesh) meshes.push(o); });
    let hit;
    for (const frac of [.6, .5, .7]) {
      ray.set(new THREE.Vector3(box.min.x - 20, box.min.y + (box.max.y - box.min.y) * frac, center.z),
        new THREE.Vector3(1, 0, 0));
      const h = ray.intersectObjects(meshes, false)[0];
      if (h) { hit = h; break; }
    }
    if (!hit) throw Error('No rendered side hit');
    window.__contactFixture = { hit: hit.point.toArray(), faceIndex: hit.faceIndex,
      normal: [-1, 0, 0],
      faceNormal: hit.face.normal.clone().transformDirection(hit.object.matrixWorld).toArray(),
      mesh: hit.object.name, box: [box.min.toArray(), box.max.toArray()] };
    ray.set(new THREE.Vector3(box.min.x - 20, hit.point.y, center.z + 10), new THREE.Vector3(1, 0, 0));
    const rightHit = ray.intersectObjects(meshes, false)[0];
    if (!rightHit) throw Error('No second exterior rendered scan surface');
    window.__contactFixtures = [__contactFixture, { ...__contactFixture, hit: rightHit.point.toArray(),
      faceIndex: rightHit.faceIndex,
      faceNormal: rightHit.face.normal.clone().transformDirection(rightHit.object.matrixWorld).toArray() }];
    window.__contactTrace = [];
    window.__contactMeshes = meshes;
    const collision = __world.collision, original = collision.protectObject;
    const bodyResolve = collision.resolve;
    collision.resolve = (...args) => {
      const result = bodyResolve(...args);
      window.__contactBodyContact = !!result;
      return result;
    };
    window.__contactSample = () => {
      const f = __dragon.instance.flight;
      return { t: __setTime(0), flightTime: f.t, position: f.position.toArray(),
        bodyDistance: collision.nearest(f.position, 50), inside: collision.insideAbove(f.position) };
    };
    const { observePlayerBody } = await import('/tools/player-body-observer.mjs');
    const playerBody = observePlayerBody(collision, __dragon.instance.flight, __contactSample);
    window.__contactQuery = (group = __dragon.instance.group) => {
      const f = __dragon.instance.flight;
      const dummy = { position: f.position.clone(), targetAlt: f.targetAlt, pitch: f.pitch,
        verticalSpeed: f.verticalSpeed, speed: f.speed, state: {} };
      return original(group.clone(true), dummy);
    };
    collision.protectObject = (group, f) => {
      if (f !== __dragon.instance.flight) return original(group, f);
      const body = playerBody.take();
      const before = __contactSample();
      if (body.after.flightTime !== before.flightTime)
        throw Error('Player body observation does not belong to this posed step');
      group.updateMatrixWorld(true);
      const tip = window.__contactTip;
      let motion;
      if (tip) {
        const mesh = group.getObjectByName(tip.mesh);
        const current = new THREE.Vector3().fromBufferAttribute(mesh.geometry.attributes.position, tip.vertex)
          .applyMatrix4(mesh.matrixWorld);
        const delta = current.clone().sub(tip.previous), length = delta.length();
        let crossing;
        if (length > 1e-8) {
          ray.set(tip.previous, delta.divideScalar(length)); ray.near = 1e-7; ray.far = length - 1e-7;
          const h = ray.intersectObjects(meshes, false)[0];
          if (h) crossing = { point: h.point.toArray(), distance: h.distance, faceIndex: h.faceIndex };
        }
        motion = { mesh: tip.mesh, vertex: tip.vertex, previous: tip.previous.toArray(), proposed: current.toArray(),
          length, startInside: collision.insideAbove(tip.previous), endInside: collision.insideAbove(current),
          startDistance: collision.nearest(tip.previous, 4), endDistance: collision.nearest(current, 4), crossing };
      }
      const snapshot = group.clone(true);
      const result = original(group, f);
      if (tip) {
        const mesh = group.getObjectByName(tip.mesh);
        tip.previous.fromBufferAttribute(mesh.geometry.attributes.position, tip.vertex).applyMatrix4(mesh.matrixWorld);
      }
      const record = { before, after: __contactSample(), result, motion, body,
        legacyBodyContact: !!window.__contactBodyContact,
        bodyContact: legacyAttribution ? !!window.__contactBodyContact : body.contact };
      if (result.pushes && before.bodyDistance > 3.4) {
        for (const [name, pattern] of [['head', /^(skull|jaw|chin|horns|frill)$/],
          ['wing', /^(membrane|leading|finger|tendon|wingclaw)/]]) {
          const copy = snapshot.clone(true);
          copy.traverse(o => { if (o.isMesh && !pattern.test(o.name)) o.visible = false; });
          const dummy = { position: new THREE.Vector3(...before.position), targetAlt: f.targetAlt,
            pitch: f.pitch, verticalSpeed: f.verticalSpeed, speed: f.speed, state: {} };
          record[name] = original(copy, dummy);
        }
      }
      __contactTrace.push(record);
      return result;
    };
    return { ...__contactFixture, state: __world.map.coast.state };
  }, legacyAttribution);
  save('rendered-fixture-ready');
  for (const spec of [{ name: 'extended-left-wing', side: 1, part: 'wing', gap: 1 },
    { name: 'extended-right-wing', side: -1, part: 'wing', gap: 1 }]) {
    const item = { spec, samples: [] };
    for (const key of ['Shift', 'a', 'd']) await page.keyboard.up(key);
    item.initial = await page.evaluate(spec => {
      const { THREE } = __three, inst = __dragon.instance, f = inst.flight;
      window.__contactFixture = __contactFixtures[spec.side === 1 ? 0 : 1];
      __key('shift', false);
      __key('a', false); __key('d', false);
      const normal = new THREE.Vector3(...__contactFixture.normal);
      const heading = Math.atan2(normal.x, normal.z) + spec.side * (Math.PI / 2 + .35);
      f.arrive(new THREE.Vector3(0, 150, 0), heading);
      f.speed = 20; f.roll = spec.side * .46; f._snapshot(); inst.repose(0);
      inst.group.updateMatrixWorld(true);
      const selected = [], pattern = spec.part === 'head' ? /^(skull|jaw|chin)$/ : /^(membrane|leading|finger)/;
      inst.group.traverseVisible(o => {
        if (!o.isMesh || !pattern.test(o.name)) return;
        const p = o.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const v = new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).sub(f.position);
          selected.push({ mesh: o.name, vertex: i, offset: v });
        }
      });
      selected.sort((a, b) => a.offset.dot(normal) - b.offset.dot(normal));
      const tip = selected[0], hit = new THREE.Vector3(...__contactFixture.hit);
      const position = hit.clone().sub(tip.offset).addScaledVector(normal, spec.gap);
      f.arrive(position, heading); f.speed = 20; f.roll = spec.side * .46; f._snapshot(); inst.repose(0);
      // Fixture setup only: find the first clear posed start along the ray's
      // exterior half-line. No relocation occurs once fixed-step input starts.
      let setupRetreat = 0, initialCover;
      for (; setupRetreat <= 6; setupRetreat += .5) {
        const p = position.clone().addScaledVector(normal, setupRetreat);
        f.arrive(p, heading); f.speed = 20; f.roll = spec.side * .46; f._snapshot(); inst.repose(0);
        initialCover = __contactQuery();
        if (__world.collision.nearest(f.position, 50) > 3.4 && !initialCover.pushes &&
          !initialCover.recovering && (initialCover.displacement || 0) < .01) break;
      }
      if (setupRetreat > 6) throw Error('No clear fullposed start within the bounded 6m fixture search');
      inst.group.updateMatrixWorld(true);
      const mesh = inst.group.getObjectByName(tip.mesh);
      window.__contactTip = { mesh: tip.mesh, vertex: tip.vertex,
        previous: new THREE.Vector3().fromBufferAttribute(mesh.geometry.attributes.position, tip.vertex)
          .applyMatrix4(mesh.matrixWorld) };
      __contactTrace.length = 0;
      __cam([hit.x - 22, hit.y + 16, hit.z + 30], [hit.x, hit.y + 2, hit.z + 2]);
      return { ...__contactSample(), fixture: __contactFixture,
        tip: { mesh: tip.mesh, vertex: tip.vertex, offset: tip.offset.toArray() },
        setupRetreat, fullposed: initialCover };
    }, spec);
    await page.keyboard.down('Shift');
    await page.keyboard.down(spec.side === 1 ? 'a' : 'd');
    item.input = await page.evaluate(() => ({ events: __contactInputEvents.slice(-2),
      sprint: __world.input.state.sprint, manual: __world.input.state.manual, turn: __world.input.state.turn }));
    assert(item.input.events.every(e => e.trusted) && item.input.sprint && item.input.manual &&
      item.input.turn === spec.side, 'real trusted DOM keyboard events reach the production input layer');
    report.cases.push(item); save(`${spec.name}-setup`);
    for (let i = 0; i <= 45; i++) {
      item.samples.push(await page.evaluate(i => {
        if (i) { __pause(false); __advanceFrame(1 / 60); __pause(true); }
        return __contactSample();
      }, i));
      const contact = await page.evaluate(() => __contactTrace.some(t =>
        !t.bodyContact && t.before.bodyDistance > 3.4 && (t.head?.pushes || t.wing?.pushes)));
      if ([0, 1, 2, 15, 45].includes(i) || (contact && !item.firstContactFrame)) {
        if (contact && !item.firstContactFrame) item.firstContactFrame = i;
        const state = await page.evaluate(() => {
          __contactDraw();
          const { scene, camera, renderer } = __three, f = __dragon.instance.flight;
          const lights = []; scene.traverse(o => { if (o.isLight) lights.push({ type: o.type,
            color: o.color.toArray(), intensity: o.intensity, position: o.position.toArray() }); });
          return { sample: __contactSample(), camera: [camera.position.toArray(), camera.quaternion.toArray(), camera.fov],
            controls: { ...f.controls }, quaternion: __dragon.instance.group.quaternion.toArray(),
            lights, renderer: { pixelRatio: renderer.getPixelRatio(), toneMapping: renderer.toneMapping,
              outputColorSpace: renderer.outputColorSpace, shadowEnabled: renderer.shadowMap.enabled,
              glVersion: renderer.getContext().getParameter(renderer.getContext().VERSION) },
            fullposed: __contactQuery() };
        });
        const path = resolve(out, `${spec.name}-${String(i).padStart(3, '0')}.png`);
        await page.screenshot({ path }); report.captures.push({ path, sha256: hash(readFileSync(path)), state });
        item.trace = await page.evaluate(() => __contactTrace);
        save(`${spec.name}-${i}-${contact ? 'actual-contact' : 'clear'}`);
      }
    }
    item.trace = await page.evaluate(() => __contactTrace);
    item.witnesses = item.trace.filter(t => !t.bodyContact && t.before.bodyDistance > 3.4 && t[spec.part]?.pushes);
    item.thinSolidCrossings = item.trace.filter(t => t.motion?.crossing &&
      !t.motion.startInside && !t.motion.endInside &&
      t.motion.startDistance > .03 && t.motion.endDistance > .03);
    item.bodyContactSteps = item.trace.filter(t => t.bodyContact).length;
    item.minimumWingWitnessBodyDistance = Math.min(...item.witnesses.map(t => t.before.bodyDistance));
    item.maximumCapturedFullposedCorrection = Math.max(...report.captures
      .filter(c => c.path.includes(spec.name)).map(c => c.state.fullposed.displacement || 0));
    item.passed = item.initial.bodyDistance > 3.4 && !item.initial.fullposed.pushes &&
      !item.initial.inside && item.witnesses.length > 0 && item.thinSolidCrossings.length === 0 &&
      item.maximumCapturedFullposedCorrection < .01 && item.trace.every(t => !t.after.inside &&
        (t.after.bodyDistance < 0 || t.after.bodyDistance >= 3.39) && (t.result.solidResidual ?? 0) < .01);
    save(`${spec.name}-complete`);
  }
  assert.deepEqual(report.errors, []);
  report.status = report.cases.every(c => c.passed) ? 'PASS' : 'FAIL';
  if (report.status !== 'PASS') process.exitCode = 1;
} catch (error) { report.status = 'ERROR'; report.error = error.stack; process.exitCode = 1; }
finally { save('finished'); clearInterval(watchdog); await browser.close(); }
console.log(JSON.stringify({ status: report.status, error: report.error, fixture: report.fixture,
  cases: report.cases.map(c => ({ name: c.spec.name, initial: c.initial,
    firstContactFrame: c.firstContactFrame, witnesses: c.witnesses?.length, passed: c.passed })) }));
// Chrome is closed above. Do not let a leftover transport handle keep a
// completed finite evidence adapter alive and stall a serial comparison.
process.exit(process.exitCode || 0);
