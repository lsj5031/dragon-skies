import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { launch, open } from './atrium36-browser.mjs';
const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
process.env.ORIGIN = 'http://127.0.0.1:5302';
const hash = b => createHash('sha256').update(b).digest('hex');
const trustedSource = execFileSync('git', ['-C', new URL('..', import.meta.url).pathname,
  'show', 'fcbb9ec9be06ecddb9364e1cbccee9f0c439f74b:src/world/collision.js'], { encoding: 'utf8' });
const report = { checks: [], captures: [], errors: [], provenance: {
  driver: 'puppeteer-core, headless Chrome, SwiftShader; not GPU/FPS evidence',
  viewport: [1600, 900], sources: Object.fromEntries(['src/world/collision.js',
    'src/main.js', 'src/dragon/dragon.js', 'tools/boundsrepair51-game.mjs'].map(p =>
    [p, hash(readFileSync(new URL('../' + p, import.meta.url)))])) } };
const save = () => writeFileSync(resolve(out, 'game.json'), JSON.stringify(report, null, 2));
const check = (name, passed, data) => { report.checks.push({ name, passed, data }); save(); };
const browser = await launch();
const timer = setTimeout(() => browser.process()?.kill('SIGTERM'), 420000);
timer.unref();
try {
  const page = await open(browser, '/?q=high');
  page.on('pageerror', e => report.errors.push(String(e)));
  report.fixture = await page.evaluate(async trustedSource => {
    const T = __three.THREE, d = __dragon.instance, f = d.flight, world = __world;
    const { createCollision } = await import('/src/world/collision.js');
    const trustedURL = 'data:text/javascript;charset=utf-8,' + encodeURIComponent(trustedSource.replace(
      "'three'", JSON.stringify(location.origin + '/node_modules/.vite/deps/three.js')));
    const { createCollision: createTrusted } = await import(trustedURL);
    const parent = new T.Group(), solid = new T.Mesh(new T.BoxGeometry(60, 80, 2),
      new T.MeshStandardMaterial({ color: 0x996644, roughness: .9 }));
    parent.name = 'boundsrepair51-owned-fixture'; solid.name = 'boundsrepair51-registered-wall';
    parent.add(solid); parent.rotation.y = f.heading;
    const forward = new T.Vector3(Math.sin(f.heading), 0, Math.cos(f.heading));
    parent.position.copy(f.position).addScaledVector(forward, 60);
    __three.scene.add(parent);
    const terrain = world.map.terrain.clone(false); terrain.userData = {};
    const sources = [world.marks.group, world.rocks.mesh,
      ...(world.map.coast ? [world.map.coast.group] : []), solid];
    const rebuild = () => createCollision({ sources, terrain });
    const rebuildTrusted = () => createTrusted({ sources, terrain });
    const stale = rebuild();
    stale.nearest(parent.position, 4); // warm exact bucket bounds before mutation
    window.__bounds51 = { parent, solid, stale, rebuild, rebuildTrusted, forward, original: world.collision };
    addEventListener('keydown', e => (__bounds51.keys ??= []).push({ key: e.key, trusted: e.isTrusted }));
    return { root: f.position.toArray(), heading: f.heading, triangles: stale.triCount,
      samePlayer: d === __three.dragon.instance, center: parent.position.toArray() };
  }, trustedSource);
  const capture = async name => {
    const state = await page.evaluate(() => {
      const T = __three.THREE, d = __dragon.instance, a = __bounds51;
      d.group.updateMatrixWorld(true); a.parent.updateWorldMatrix(true, true);
      const inverse = a.solid.matrixWorld.clone().invert(), v = new T.Vector3();
      let triangles = 0, hidden = 0, meshes = 0, maxZ = -Infinity, witness;
      const pose = [], sorted = [];
      d.group.traverse(o => {
        if (!o.isMesh) return;
        meshes++; hidden += Number(!o.visible);
        const p = o.geometry.attributes.position, idx = o.geometry.index;
        triangles += (idx?.count ?? p.count) / 3;
        let localMax = -Infinity, localIndex = -1;
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).applyMatrix4(inverse);
          if (v.z > localMax) { localMax = v.z; localIndex = i; }
        }
        sorted.push({ mesh: o.name, vertex: localIndex, wallLocalZ: localMax });
        if (localMax > maxZ) { maxZ = localMax; witness = { mesh: o.name, vertex: localIndex }; }
        pose.push({ name: o.name, visible: o.visible, matrixWorld: o.matrixWorld.toArray(),
          position: Array.from(p.array), index: idx ? Array.from(idx.array) : null });
      });
      sorted.sort((a, b) => a.mesh.localeCompare(b.mesh) || a.vertex - b.vertex);
      return { root: d.flight.position.toArray(), heading: d.flight.heading,
        triangles, hidden, meshes, clearance: -1 - maxZ, witness, sorted, pose,
        wallMatrix: a.solid.matrixWorld.toArray(), envelope: { ...__world.collision.lastEnvelope },
        keys: a.keys ?? [] };
    });
    const pose = state.pose; delete state.pose;
    const posePath = resolve(out, name + '-pose.json');
    writeFileSync(posePath, JSON.stringify({ wallMatrix: state.wallMatrix, meshes: pose }));
    const camera = await page.evaluate(() => {
      const a = __bounds51, T = __three.THREE, root = __dragon.instance.flight.position;
      const side = new T.Vector3(a.forward.z, 0, -a.forward.x);
      const p = root.clone().addScaledVector(a.forward, -20).addScaledVector(side, 16);
      p.y += 8;
      __three.camera.fov = 45; __three.camera.updateProjectionMatrix();
      __cam(p.toArray(), root.clone().addScaledVector(a.forward, 1).toArray());
      return { p: __three.camera.position.toArray(), q: __three.camera.quaternion.toArray(), fov: 45 };
    });
    const path = resolve(out, name + '.png'); await page.screenshot({ path });
    const bytes = readFileSync(path);
    assert.equal(bytes.readUInt32BE(16), 1600); assert.equal(bytes.readUInt32BE(20), 900);
    report.captures.push({ name, state, camera, path, sha256: hash(bytes),
      posePath, poseSHA256: hash(readFileSync(posePath)) });
    save(); console.log(name);
  };
  await capture('00-before-transform');
  const mutation = await page.evaluate(() => {
    const a = __bounds51, c = __world.collision;
    a.parent.position.addScaledVector(a.forward, -48);
    const point = a.parent.position.clone(); // deliberately no render/world update
    const staleInside = a.stale.insideAbove(point);
    const trustedInside = a.rebuildTrusted().insideAbove(point);
    const rebuilt = a.rebuild(), inside = rebuilt.insideAbove(point);
    Object.defineProperties(c, Object.getOwnPropertyDescriptors(rebuilt));
    return { staleInside, trustedInside, inside, center: point.toArray(),
      sameOwner: c === __dragon.instance.flight.collision,
      triangles: rebuilt.triCount, previousTriangles: a.stale.triCount };
  });
  check('unrendered changed solid ancestor re-registers, stale snapshot stays negative',
    mutation.inside && !mutation.staleInside && !mutation.trustedInside && mutation.sameOwner &&
    mutation.triangles === mutation.previousTriangles, mutation);
  await capture('01-after-transform');
  const step = async n => page.evaluate(n => {
    const r = __three.renderer, draw = r.render; r.render = () => {};
    try { __setTime(__setTime(0) + (n - .5) / 120); } finally { r.render = draw; }
  }, n);
  await step(60); await capture('02-approach');
  await step(120); await capture('03-contact');
  await page.keyboard.down('a'); await step(60); await page.keyboard.up('a');
  await capture('04-trusted-turn');
  check('actual fixed-step game advances without actor relocation',
    report.captures.at(-1).state.root.some((v, i) => Math.abs(v - report.fixture.root[i]) > .01));
  check('trusted keyboard exercised actual player',
    report.captures.at(-1).state.keys.some(k => k.key === 'a' && k.trusted));
  check('every complete actor capture remains on safe side of finite wall',
    report.captures.every(c => c.state.clearance >= -1e-7),
    report.captures.map(c => ({ name: c.name, clearance: c.state.clearance })));
  check('all actor triangles and visible meshes retained',
    report.captures.every(c => c.state.triangles === 79088 && c.state.meshes === 70 && c.state.hidden === 0));
  check('no browser errors', report.errors.length === 0, report.errors);
  report.status = report.checks.every(c => c.passed) ? 'PASS' : 'FAIL';
  assert.equal(report.status, 'PASS');
} catch (e) { report.status = 'FAIL'; report.failure = e.stack; process.exitCode = 1; }
finally { save(); clearTimeout(timer); await browser.close(); }
console.log(JSON.stringify({ status: report.status, checks: report.checks }));
