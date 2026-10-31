import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

// Evidence only, using landcollision23/wingcontact24's actual fixed-step contract.
const root = resolve(new URL('..', import.meta.url).pathname);
const collisionRevision = process.env.NATURAL_COLLISION_REVISION;
const collisionSource = collisionRevision ? execFileSync('git', ['-C', root, 'show',
  `${collisionRevision}:src/world/collision.js`], { encoding: 'utf8' }) : null;
const out = resolve(process.argv[2]), origin = process.env.NATURAL_CONTACT_ORIGIN ?? 'http://127.0.0.1:5252';
const mode = process.argv[3] ?? 'observed';
const clearSuite = process.argv[4] === 'clear';
const recoverySuite = process.argv[4] === 'recovery';
const recoveryTraceOnly = process.argv[4] === 'recovery48';
const recoveryTarget = process.env.NATURAL_RECOVERY_TARGET;
const attribution = mode === 'attribution';
assert(['baseline', 'observed', 'attribution'].includes(mode));
mkdirSync(out, { recursive: true });
const hash = x => createHash('sha256').update(x).digest('hex');
const report = { mode, origin, viewport: [1600, 900], renderer: 'headless SwiftShader; no GPU/FPS claim',
  base: execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  observerSourceSHA: 'a7fab3ff3402ab31030444303aa1d8ce806abbe6',
  sources: Object.fromEntries(['src/main.js', 'src/world/natural-vignette.js', 'src/world/collision.js',
    'src/dragon/dragon.js', 'src/dragon/flight.js', 'tools/player-body-observer.mjs']
    .map(p => [p, hash(readFileSync(resolve(root, p)))])), cases: [], captures: [], errors: [] };
if (collisionSource) {
  report.collisionRevision = collisionRevision;
  report.sources['src/world/collision.js'] = hash(collisionSource);
}
let last = Date.now(); const start = last;
const save = stage => {
  last = Date.now();
  writeFileSync(resolve(out, `${mode}.json`), JSON.stringify(report, null, 2) + '\n');
  appendFileSync(resolve(out, 'progress.jsonl'), JSON.stringify({ utc: new Date().toISOString(), mode, stage }) + '\n');
};
save('source-verified');
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'], protocolTimeout: 120000,
});
const watchdog = setInterval(() => {
  if (Date.now() - last > 480000 || Date.now() - start > 1100000)
    void browser.close().finally(() => process.exit(143));
}, 1000);
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => {
    requestAnimationFrame = () => 0;
    window.__ncEvents = [];
    addEventListener('keydown', e => __ncEvents.push({ key: e.key, trusted: e.isTrusted }));
  });
  page.on('pageerror', e => report.errors.push(e.message));
  await page.setRequestInterception(true);
  page.on('request', r => {
    const url = r.url();
    if (url.includes('/@vite/client')) return void r.respond({ status: 200, contentType: 'application/javascript',
      body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
    if (collisionSource && new URL(url).pathname === '/src/world/collision.js') {
      const body = collisionSource.replace("'three'", "'/node_modules/.vite/deps/three.js'");
      report.collisionTransportSHA256 = hash(body);
      return void r.respond({ status: 200, contentType: 'application/javascript', body });
    }
    if (!(url === origin || url.startsWith(origin + '/') || /^(blob:|data:)/.test(url))) return void r.abort();
    void r.continue();
  });
  await page.goto(`${origin}/?q=high&sceneAsset=natural-vignette`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  report.fixture = await page.evaluate(async ({ mode, clearSuite, recoverySuite, recoveryTraceOnly }) => {
    const { THREE, renderer, scene, camera } = __three;
    const draw = renderer.render.bind(renderer);
    window.__ncDraw = () => draw(scene, camera); renderer.render = () => {};
    __pause(true); await __world.collision.assetsReady;
    await __world.map.group.userData.naturalVignetteReady; await __renderingReadyPromise;
    const trial = __world.map.group.getObjectByName('natural-vignette');
    if (trial?.userData.state.status !== 'loaded') throw Error(`Natural vignette did not load: ${JSON.stringify(trial?.userData.state)}`);
    trial.updateWorldMatrix(true, true);
    const meshes = [], solids = [];
    trial.traverse(o => { if (o.isMesh && !/leaves|twig/.test(o.material?.name ?? '')) solids.push(o); });
    const rock = solids.find(o => o.material.name === 'boulder_02');
    const trunk = solids.find(o => o.material.name === 'jacaranda_tree_trunk');
    if (!rock || !trunk) throw Error('Missing displayed rock/trunk');
    const ray = new THREE.Raycaster();
    const fixture = mesh => {
      const box = new THREE.Box3().setFromObject(mesh), center = box.getCenter(new THREE.Vector3());
      let side;
      for (const frac of [.5, .35, .7, .2]) {
        ray.set(new THREE.Vector3(box.max.x + 20, box.min.y + (box.max.y - box.min.y) * frac, center.z),
          new THREE.Vector3(-1, 0, 0));
        const hit = ray.intersectObject(mesh, false)[0];
        if (hit) { side = hit; break; }
      }
      ray.set(new THREE.Vector3(center.x, box.max.y + 20, center.z), new THREE.Vector3(0, -1, 0));
      const top = ray.intersectObject(mesh, false)[0];
      if (!side) throw Error('No exact rendered side hit');
      return { side: side.point.toArray(), faceIndex: side.faceIndex, mesh: mesh.name,
        material: mesh.material.name, normal: side.face.normal.clone().transformDirection(mesh.matrixWorld).toArray(),
        top: top?.point.toArray(), bounds: [box.min.toArray(), box.max.toArray()] };
    };
    window.__ncFixtures = { rock: fixture(rock), trunk: fixture(trunk) };
    for (const [name, mesh, forward] of clearSuite ?
      [['rock-clear', rock, [1, 0, 0]], ['trunk-clear', trunk, [0, 0, -1]]] : []) {
      const box = new THREE.Box3().setFromObject(mesh), center = box.getCenter(new THREE.Vector3());
      const direction = new THREE.Vector3(...forward);
      let hit;
      for (const frac of [.8, .65, .5, .35, .2]) {
        for (const dx of [0, -2, 2, -4, 4]) {
          const start = center.clone().addScaledVector(direction, -40);
          start.x += dx;
          start.y = box.min.y + (box.max.y - box.min.y) * frac;
          ray.set(start, direction);
          hit = ray.intersectObject(mesh, false)[0];
          if (hit) break;
        }
        if (hit) break;
      }
      if (!hit) throw Error(`No exact clear-suite target ray: ${name}`);
      __ncFixtures[name] = { side: hit.point.toArray(), mesh: hit.object.name,
        material: hit.object.material.name, faceIndex: hit.faceIndex, forward,
        normal: hit.face.normal.clone().transformDirection(mesh.matrixWorld).toArray() };
    }
    const c = __world.collision, f = __dragon.instance.flight, envelope = c.protectObject;
    window.__ncTrace = [];
    window.__ncSample = () => {
      const d = c.nearest(f.position, 4);
      return { time: __setTime(0), flightTime: f.t, position: f.position.toArray(), heading: f.heading,
        pitch: f.pitch, speed: f.speed, distance: d, inside: c.insideAbove(f.position) };
    };
    const observer = mode === 'observed' || recoverySuite || recoveryTraceOnly ?
      (await import('/tools/player-body-observer.mjs')).observePlayerBody(c, f, __ncSample) : null;
    window.__ncQuery = () => envelope(__dragon.instance.group.clone(true), {
      position: f.position.clone(), targetAlt: f.targetAlt, pitch: f.pitch,
      verticalSpeed: f.verticalSpeed, speed: f.speed, state: {},
    });
    c.protectObject = function (group, actor) {
      if (actor !== f) return envelope.call(this, group, actor);
      const before = __ncSample(), body = observer?.take();
      group.updateMatrixWorld(true);
      const tip = window.__ncTip, mesh = tip && group.getObjectByName(tip.mesh);
      let proposed, crossing;
      if (mesh) {
        proposed = new THREE.Vector3().fromBufferAttribute(mesh.geometry.attributes.position, tip.vertex)
          .applyMatrix4(mesh.matrixWorld);
        const delta = proposed.clone().sub(tip.previous), length = delta.length();
        if (length > 1e-7) {
          ray.set(tip.previous, delta.divideScalar(length)); ray.near = 1e-7; ray.far = length - 1e-7;
          const hit = ray.intersectObjects(solids, false)[0];
          if (hit) crossing = { point: hit.point.toArray(), faceIndex: hit.faceIndex,
            mesh: hit.object.name, material: hit.object.material.name, distance: hit.distance };
        }
      }
      const result = envelope.call(this, group, actor);
      const motion = proposed && { mesh: tip.mesh, vertex: tip.vertex, previous: tip.previous.toArray(),
        proposed: proposed.toArray(), crossing };
      if (mesh) {
        tip.previous.fromBufferAttribute(mesh.geometry.attributes.position, tip.vertex).applyMatrix4(mesh.matrixWorld);
        motion.corrected = tip.previous.toArray();
        motion.correctedDistance = c.nearest(tip.previous, 4);
        motion.correctedInside = c.insideAbove(tip.previous);
      }
      const after = __ncSample();
      __ncTrace.push({ body, before, after, result, correction: after.position.map((x, i) => x - before.position[i]), motion });
      return result;
    };
    // Reconstruct the authorized full displayed index and exclude hidden originals.
    const { createCollision } = await import('/src/world/collision.js');
    const expected = createCollision({ sources: [__world.marks.group, __world.rocks.mesh, ...solids] });
    const probes = solids.map(o => {
      const p = o.geometry.attributes.position, idx = o.geometry.index;
      const point = new THREE.Vector3().fromBufferAttribute(p, idx ? idx.getX(0) : 0).applyMatrix4(o.matrixWorld);
      return { material: o.material.name, nearest: c.nearest(point, .01),
        triangles: (idx?.count ?? p.count) / 3 };
    });
    __world.map.group.traverse(o => { if (['forest', 'outcrops', 'csmForestBatch'].includes(o.name))
      meshes.push({ name: o.name, visible: o.visible }); });
    meshes.push({ name: 'coast', visible: __world.map.coast.group.visible });
    return { ...__ncFixtures, state: structuredClone(trial.userData.state), probes, hidden: meshes,
      triangles: c.triCount, reconstructedTriangles: expected.triCount, radius: c.radius };
  }, { mode, clearSuite, recoverySuite, recoveryTraceOnly });
  assert.equal(report.fixture.radius, 3.4);
  assert.equal(report.fixture.triangles, report.fixture.reconstructedTriangles);
  assert(report.fixture.hidden.every(o => !o.visible));
  assert(report.fixture.probes.every(p => p.nearest >= 0 && p.nearest < 1e-7));
  save('full-displayed-solids-and-hidden-exclusion');
  if (attribution) {
    // Supplemental read-only attribution of archived actual-flight positions.
    // This is NOT a replacement route or an independent collision engine.
    const records = ['', 'clear/'].map(prefix => ({ prefix,
      cases: JSON.parse(readFileSync(resolve(out, `${prefix}observed.json`))).cases }));
    report.attribution = await page.evaluate(async records => {
      const { createCollision } = await import('/src/world/collision.js'), { THREE } = __three;
      const trial = __world.map.group.getObjectByName('natural-vignette'), meshes = [];
      trial.traverse(o => { if (o.isMesh) meshes.push(o); });
      const probes = ['boulder_02', 'jacaranda_tree_trunk', 'jacaranda_tree_branches'].map(material =>
        ({ material, index: createCollision({ sources: meshes.filter(o => o.material.name === material) }) }));
      return records.map(({ prefix, cases }) => ({ prefix, cases: cases.map(c => ({
        name: c.spec.name, materials: probes.map(({ material, index }) => {
          const distances = c.trace.map(t => ({
            sequence: t.body.sequence, bodyContact: t.body.contact,
            bodyPre: index.nearest(new THREE.Vector3(...t.body.before.position), 3.4),
            bodyPost: index.nearest(new THREE.Vector3(...t.body.after.position), 3.4),
            posedPost: index.nearest(new THREE.Vector3(...t.after.position), 3.4),
          }));
          return { material, bodyContactSteps: distances.filter(d => d.bodyContact && d.bodyPre >= 0).length,
            distances };
        }),
      })) }));
    }, records);
    report.status = 'PASS';
  } else {
  const specs = clearSuite ? [
    { name: 'rock-clear-highspeed', asset: 'rock-clear', gap: 8, clear: true },
    { name: 'rock-clear-grazing-turn', asset: 'rock-clear', gap: 8, clear: true, turn: true },
    { name: 'trunk-clear-highspeed', asset: 'trunk-clear', gap: 8, clear: true },
    { name: 'trunk-clear-grazing-spike', asset: 'trunk-clear', gap: 8, clear: true, turn: true, spike: true },
  ] : [
    { name: 'rock-highspeed', asset: 'rock', gap: 5 },
    { name: 'rock-grazing-turn', asset: 'rock', gap: 5, turn: true },
    { name: 'rock-downward-spike', asset: 'rock', gap: 5, top: true, spike: true },
    { name: 'rock-embedded', asset: 'rock', gap: -.25, embedded: true },
    { name: 'trunk-highspeed', asset: 'trunk', gap: 5 },
    { name: 'trunk-grazing-turn', asset: 'trunk', gap: 5, turn: true },
  ];
  for (const spec of specs) {
    for (const key of ['Shift', 'a', 'w']) await page.keyboard.up(key);
    const item = { spec, samples: [] };
    item.initial = await page.evaluate(spec => {
      const { THREE } = __three, inst = __dragon.instance, f = inst.flight;
      const fix = __ncFixtures[spec.asset], base = spec.top && fix.top ? fix.top : fix.side;
      const p = new THREE.Vector3(...base);
      const direction = spec.clear ? new THREE.Vector3(...fix.forward) : new THREE.Vector3(-1, 0, 0);
      if (spec.clear) p.addScaledVector(direction, -spec.gap);
      else if (spec.top) { p.y += spec.gap; p.x += 3; } else { p.x += spec.gap; if (spec.turn) p.z += 2; }
      const heading = Math.atan2(direction.x, direction.z);
      f.arrive(p, heading); f.speed = 34; f.pitch = spec.top ? -.62 : 0;
      f._snapshot(); inst.repose(0); inst.group.updateMatrixWorld(true);
      let setupRetreat = 0, fullposed;
      if (spec.clear) {
        for (; setupRetreat <= 16; setupRetreat += 1) {
          f.arrive(p.clone().addScaledVector(direction, -setupRetreat), heading); f.speed = 34;
          f._snapshot(); inst.repose(0);
          const sample = __ncSample(); fullposed = __ncQuery();
          if (!sample.inside && (sample.distance < 0 || sample.distance >= 3.39) &&
            !fullposed.recovering && (fullposed.displacement || 0) < .01) break;
        }
        if (setupRetreat > 16) throw Error(`${spec.name}: no fully clear start in bounded 16m search`);
      }
      let selected;
      inst.group.traverseVisible(o => {
        if (!o.isMesh || !/^(membrane|leading|finger)/.test(o.name)) return;
        const a = o.geometry.attributes.position;
        for (let i = 0; i < a.count; i++) {
          const v = new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld);
          if (!selected || v.x < selected.previous.x) selected = { mesh: o.name, vertex: i, previous: v };
        }
      });
      window.__ncTip = selected; __ncTrace.length = 0;
      __cam([base[0] + 28, base[1] + 20, base[2] + 32], base);
      return { ...__ncSample(), fixture: fix, setupRetreat, fullposed: fullposed ?? __ncQuery() };
    }, spec);
    await page.keyboard.down('Shift');
    if (spec.turn) await page.keyboard.down('a');
    if (spec.top) await page.keyboard.down('w');
    item.input = await page.evaluate(() => ({ events: __ncEvents.slice(-3),
      sprint: __world.input.state.sprint, manual: __world.input.state.manual, turn: __world.input.state.turn }));
    assert(item.input.sprint && item.input.manual && item.input.events.every(e => e.trusted));
    report.cases.push(item); save(`${spec.name}-requested`);
    for (let i = 0; i <= 24; i++) {
      item.samples.push(await page.evaluate(({ i, spike }) => {
        const count = __ncTrace.length;
        if (i) { __pause(false); __advanceFrame(spike && i === 12 ? .6 : 1 / 60); __pause(true); }
        return { ...__ncSample(), steps: __ncTrace.length - count };
      }, { i, spike: spec.spike }));
      if ([0, 1, 12, 24].includes(i) && (!recoveryTarget || recoveryTarget === spec.name)) {
        const state = await page.evaluate(() => {
          __ncDraw();
          const { camera } = __three;
          return { sample: __ncSample(), camera: [camera.position.toArray(), camera.quaternion.toArray(), camera.fov],
            controls: { ...__dragon.instance.flight.controls }, quaternion: __dragon.instance.group.quaternion.toArray() };
        });
        const path = resolve(out, `${mode}-${spec.name}-${String(i).padStart(3, '0')}.png`);
        await page.screenshot({ path });
        const bytes = readFileSync(path); assert.equal(bytes.readUInt32BE(16), 1600); assert.equal(bytes.readUInt32BE(20), 900);
        report.captures.push({ path, name: `${spec.name}-${i}`, sha256: hash(bytes), state });
        item.trace = await page.evaluate(() => __ncTrace); save(`${spec.name}-actualflight-${i}`);
      }
    }
    item.trace = await page.evaluate(() => __ncTrace);
    item.settled = await page.evaluate(() => __ncQuery());
    item.contacts = item.trace.filter(t => t.body?.contact || t.result.pushes).length;
    item.bodyContacts = item.trace.filter(t => t.body?.contact).length;
    item.blockedSteps = item.trace.filter(t => t.result.blocked).length;
    item.recoveringSteps = item.trace.filter(t => t.result.recovering).length;
    item.maxSolidResidual = Math.max(...item.trace.map(t => t.result.solidResidual ?? 0));
    item.passed = item.contacts > 0 && item.trace.every(t => !t.after.inside &&
      t.after.position.every(Number.isFinite) && (t.after.distance < 0 || t.after.distance >= 3.39) &&
      (t.result.solidResidual ?? 0) < .01) && !item.settled.recovering && (item.settled.displacement || 0) < .01;
    if (recoverySuite && (!recoveryTarget || recoveryTarget === spec.name)) {
      // Preserve the original trace and instantaneous verdict verbatim. The
      // additional bounded-120-step criterion is not a replacement safety gate.
      const originalSteps = item.trace.length;
      const remaining = 120 - originalSteps;
      for (let i = 0; i < remaining; i++) {
        await page.evaluate(() => { __pause(false); __advanceFrame(1 / 120); __pause(true); });
        if (i % 24 === 0) save(`${spec.name}-eventual-${originalSteps + i + 1}`);
      }
      item.eventual = await page.evaluate(() => {
        const sample = __ncSample(), settled = __ncQuery();
        return { sample, settled, trace: __ncTrace.slice(),
          passed: !sample.inside && (sample.distance < 0 || sample.distance >= 3.39) &&
            !settled.recovering && (settled.displacement || 0) < .01 };
      });
      await page.evaluate(() => __ncDraw());
      const path = resolve(out, `${mode}-${spec.name}-120steps.png`);
      await page.screenshot({ path });
      item.eventual.capture = { path, sha256: hash(readFileSync(path)) };
    }
    if (spec.spike) assert.equal(item.samples[12].steps, 10, 'unchanged real ten-step spike cap');
    save(`${spec.name}-complete`);
    if (recoverySuite && recoveryTarget === spec.name) break;
  }
  assert.deepEqual(report.errors, []);
  report.status = report.cases.every(c => c.passed) ? 'PASS' : 'FAIL';
  if (mode === 'observed' && !recoverySuite) {
    const baseline = JSON.parse(readFileSync(resolve(out, 'baseline.json')));
    assert.deepEqual(report.captures.map(c => [c.name, c.state]), baseline.captures.map(c => [c.name, c.state]),
      'measurement adapter preserves exact camera/time/actor/control states');
    report.matchedPairs = report.captures.length;
  }
  if (report.status !== 'PASS') process.exitCode = 1;
  }
} catch (error) { report.status = 'ERROR'; report.error = error.stack; process.exitCode = 1; }
finally { save('finished'); clearInterval(watchdog); await browser.close(); }
console.log(JSON.stringify({ status: report.status, error: report.error, matchedPairs: report.matchedPairs,
  cases: report.cases.map(c => ({ name: c.spec.name, passed: c.passed, contacts: c.contacts,
    bodyContacts: c.bodyContacts, blocked: c.blockedSteps, recovering: c.recoveringSteps,
    maxSolidResidual: c.maxSolidResidual, settled: c.settled })) }));
process.exit(process.exitCode || 0);
