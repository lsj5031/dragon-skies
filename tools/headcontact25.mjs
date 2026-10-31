import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const root = resolve(new URL('..', import.meta.url).pathname);
const out = resolve(process.argv[2]), origin = 'http://127.0.0.1:5248';
mkdirSync(out, { recursive: true });
const hash = x => createHash('sha256').update(x).digest('hex');
const report = { mode: 'Headless Chrome / SwiftShader, no GPU or FPS claim', viewport: [1600, 900],
  sha: execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  sources: Object.fromEntries(['src/main.js', 'src/dragon/dragon.js', 'src/dragon/flight.js',
    'src/world/collision.js', 'src/world/landform-trial.js', 'tools/headcontact25.mjs']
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
  report.fixture = await page.evaluate(async () => {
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
      // The same resolver also serves the distant flock. Only the player
      // can attribute a body contact to the posed player envelope below.
      if (args[0] === __dragon.instance.flight) window.__contactBodyContact = !!result;
      return result;
    };
    window.__headBounds = (group = __dragon.instance.group) => {
      group.updateMatrixWorld(true);
      // The render-group origin is behind the chest pivot. The collision
      // sphere is centred at flight.position, not at group.position.
      const root = __dragon.instance.flight.position, v = new THREE.Vector3(), parts = [];
      group.getObjectByName('head').traverseVisible(o => {
        if (!o.isMesh) return;
        const p = o.geometry.attributes.position, idx = o.geometry.index;
        let maxRadius = 0, farthest;
        // Indexed triangles only, excluding any unused storage vertices.
        for (let i = 0, n = idx ? idx.count : p.count; i < n; i++) {
          const vi = idx ? idx.getX(i) : i;
          v.fromBufferAttribute(p, vi).applyMatrix4(o.matrixWorld);
          const r = v.distanceTo(root);
          if (r > maxRadius) { maxRadius = r; farthest = { index: vi, position: v.toArray() }; }
        }
        parts.push({ mesh: o.name, vertices: p.count, triangles: (idx ? idx.count : p.count) / 3,
          maxRadius, farthest });
      });
      const core = parts.filter(p => /^(skull|jaw|chin)$/.test(p.mesh));
      return { bodyCenter: root.toArray(), renderOrigin: group.position.toArray(),
        bodyRadius: collision.radius, parts, coreMaxRadius: Math.max(...core.map(p => p.maxRadius)),
        completeHeadMaxRadius: Math.max(...parts.map(p => p.maxRadius)) };
    };
    window.__contactSample = () => {
      const f = __dragon.instance.flight;
      return { t: __setTime(0), flightTime: f.t, position: f.position.toArray(), speed: f.speed,
        heading: f.heading, pitch: f.pitch,
        bodyDistance: collision.nearest(f.position, 50), inside: collision.insideAbove(f.position) };
    };
    window.__contactQuery = (group = __dragon.instance.group, pattern = null) => {
      const f = __dragon.instance.flight;
      const dummy = { position: f.position.clone(), targetAlt: f.targetAlt, pitch: f.pitch,
        verticalSpeed: f.verticalSpeed, speed: f.speed, state: {} };
      const copy = group.clone(true);
      if (pattern) copy.traverse(o => { if (o.isMesh && !pattern.test(o.name)) o.visible = false; });
      return original(copy, dummy);
    };
    collision.protectObject = (group, f) => {
      const before = __contactSample();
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
      const headBounds = __headBounds(group);
      const snapshot = group.clone(true);
      const result = original(group, f);
      const fullposed = __contactQuery(group);
      if (tip) {
        const mesh = group.getObjectByName(tip.mesh);
        tip.previous.fromBufferAttribute(mesh.geometry.attributes.position, tip.vertex).applyMatrix4(mesh.matrixWorld);
      }
      const record = { before, after: __contactSample(), result, fullposed, motion, headBounds,
        bodyContact: !!window.__contactBodyContact };
      if (result.pushes && before.bodyDistance > 3.4) {
        for (const [name, pattern] of [['head', /^(skull|jaw|chin)$/],
          ['wing', /^(membrane|leading|finger|tendon|wingclaw)/]]) {
          const copy = snapshot.clone(true);
          copy.traverse(o => { if (o.isMesh && !pattern.test(o.name)) o.visible = false; });
          const dummy = { position: new THREE.Vector3(...before.position), targetAlt: f.targetAlt,
            pitch: f.pitch, verticalSpeed: f.verticalSpeed, speed: f.speed, state: {} };
          record[name] = original(copy, dummy);
        }
      }
      if ((record.head?.pushes && !record.wing?.pushes || !__contactTrace.length) && tip) {
        const mesh = snapshot.getObjectByName(tip.mesh);
        const vertex = new THREE.Vector3().fromBufferAttribute(mesh.geometry.attributes.position, tip.vertex)
          .applyMatrix4(mesh.matrixWorld);
        const tri = new THREE.Triangle(), q = new THREE.Vector3();
        let best = Infinity, surface;
        for (const scanMesh of meshes) {
          const p = scanMesh.geometry.attributes.position, idx = scanMesh.geometry.index;
          for (let i = 0, n = idx ? idx.count : p.count; i < n; i += 3) {
            for (const [v, j] of [[tri.a, 0], [tri.b, 1], [tri.c, 2]])
              v.fromBufferAttribute(p, idx ? idx.getX(i + j) : i + j).applyMatrix4(scanMesh.matrixWorld);
            tri.closestPointToPoint(vertex, q);
            const d = vertex.distanceTo(q);
            if (d < best) { best = d; surface = { mesh: scanMesh.name, faceIndex: i / 3,
              point: q.toArray(), triangle: [tri.a.toArray(), tri.b.toArray(), tri.c.toArray()], distance: d }; }
          }
        }
        record.headGeometry = { mesh: tip.mesh, vertexIndex: tip.vertex, vertex: vertex.toArray(), surface };
      }
      __contactTrace.push(record);
      return result;
    };
    return { ...__contactFixtures[1], state: __world.map.coast.state };
  });
  save('rendered-fixture-ready');
  for (const spec of [{ name: 'head-first', part: 'head', gap: 1, speed: 20, frame: 1 / 60 },
    { name: 'head-first-highspeed-spike', part: 'head', gap: 1, speed: 34, frame: .25 }]) {
    const item = { spec, samples: [] };
    for (const key of ['Shift', 'a', 'd']) await page.keyboard.up(key);
    item.initial = await page.evaluate(spec => {
      const { THREE } = __three, inst = __dragon.instance, f = inst.flight;
      window.__contactFixture = __contactFixtures[1];
      __key('shift', false);
      __key('a', false); __key('d', false);
      const normal = new THREE.Vector3(...__contactFixture.normal);
      const heading = Math.atan2(-normal.x, -normal.z);
      f.arrive(new THREE.Vector3(0, 150, 0), heading);
      f.speed = spec.speed; f._snapshot(); inst.repose(0);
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
      f.arrive(position, heading); f.speed = spec.speed; f._snapshot(); inst.repose(0);
      // Fixture setup only: find the first clear posed start along the ray's
      // exterior half-line. No relocation occurs once fixed-step input starts.
      let setupRetreat = 0, initialCover;
      for (; setupRetreat <= 6; setupRetreat += .5) {
        const p = position.clone().addScaledVector(normal, setupRetreat);
        f.arrive(p, heading); f.speed = spec.speed; f._snapshot(); inst.repose(0);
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
        setupRetreat, fullposed: initialCover, headBounds: __headBounds(),
        headCover: __contactQuery(inst.group, /^(skull|jaw|chin)$/) };
    }, spec);
    await page.keyboard.down('Shift');

    item.input = await page.evaluate(() => ({ events: __contactInputEvents.slice(-1),
      sprint: __world.input.state.sprint, manual: __world.input.state.manual, turn: __world.input.state.turn }));
    assert(item.input.events.every(e => e.trusted) && item.input.sprint && item.input.manual &&
      item.input.turn === 0, 'real trusted DOM keyboard events reach the production input layer');
    report.cases.push(item); save(`${spec.name}-setup`);
    for (let i = 0; i <= 45; i++) {
      item.samples.push(await page.evaluate(({ i, frame }) => {
        if (i) { __pause(false); __advanceFrame(frame); __pause(true); }
        return __contactSample();
      }, { i, frame: spec.frame }));
      const contact = await page.evaluate(() => __contactTrace.some(t =>
        !t.bodyContact && t.before.bodyDistance > 3.4 && t.head?.pushes && !t.wing?.pushes));
      if ([0, 15, 45].includes(i) || (contact && !item.firstContactFrame)) {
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
    item.witnesses = item.trace.filter(t => !t.bodyContact && t.before.bodyDistance > 3.4 && t.head?.pushes && !t.wing?.pushes);
    item.thinSolidCrossings = item.trace.filter(t => t.motion?.crossing &&
      !t.motion.startInside && !t.motion.endInside &&
      t.motion.startDistance > .03 && t.motion.endDistance > .03);
    item.bodyContactSteps = item.trace.filter(t => t.bodyContact).length;
    item.minimumHeadWitnessBodyDistance = Math.min(...item.witnesses.map(t => t.before.bodyDistance));
    item.maximumCapturedFullposedCorrection = Math.max(...report.captures
      .filter(c => c.path.includes(spec.name)).map(c => c.state.fullposed.displacement || 0));
    item.passed = item.initial.bodyDistance > 3.4 && !item.initial.fullposed.pushes &&
      !item.initial.inside && item.witnesses.length > 0 && item.thinSolidCrossings.length === 0 &&
      item.maximumCapturedFullposedCorrection < .01 && item.trace.every(t => !t.after.inside &&
        (t.after.bodyDistance < 0 || t.after.bodyDistance >= 3.39) && (t.result.solidResidual ?? 0) < .01 && !t.fullposed.recovering &&
        (t.fullposed.displacement || 0) < .01);
    save(`${spec.name}-complete`);
  }
  const bounds = report.cases.flatMap(c => [c.initial.headBounds, ...c.trace.map(t => t.headBounds)]);
  const maxRadius = Math.max(...bounds.map(b => b.completeHeadMaxRadius));
  report.geometry = { status: maxRadius < 3.4 ? 'BOUNDED_GEOMETRY_IMPOSSIBILITY' : 'NOT_PROVEN',
    sampledPoses: bounds.length, bodyRadius: 3.4, completeHeadMaxRadius: maxRadius,
    margin: 3.4 - maxRadius,
    proof: 'Every indexed vertex of every visible head-group mesh is inside the collision-centred sphere. ' +
      'A ball is convex, so every rendered head triangle is inside it. At these poses a solid surface ' +
      'farther than 3.4m from the body centre cannot intersect the actual head mesh.',
    limits: 'Sampled poses only. Conservative posed cover spheres may extend outside the actual mesh. ' +
      'No all-animation or arbitrary continuous-solid safety claim; selected-vertex segments only.' };
  writeFileSync(resolve(out, 'geometry-impossibility.json'), JSON.stringify(report.geometry, null, 2) + '\n');
  assert.deepEqual(report.errors, []);
  report.status = report.cases.every(c => c.passed) ? 'PASS' : 'FAIL';
  if (report.status !== 'PASS') process.exitCode = 1;
} catch (error) { report.status = 'ERROR'; report.error = error.stack; process.exitCode = 1; }
finally { save('finished'); clearInterval(watchdog); await browser.close(); }
console.log(JSON.stringify({ status: report.status, error: report.error, fixture: report.fixture,
  cases: report.cases.map(c => ({ name: c.spec.name, initialBodyDistance: c.initial.bodyDistance,
    firstContactFrame: c.firstContactFrame, witnesses: c.witnesses?.length, passed: c.passed })) }));
// Chrome is closed above. Do not let a leftover transport handle keep a
// completed finite evidence adapter alive and stall a serial comparison.
process.exit(process.exitCode || 0);
