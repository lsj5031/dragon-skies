import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const report = { captures: [], requests: [], errors: [], warnings: [], flight: [], failures: [] };
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal'], protocolTimeout: 180000,
});
async function open(mode, intercept) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { window.requestAnimationFrame = () => 0; });
  page.on('pageerror', e => report.errors.push({ mode, message: e.message }));
  page.on('console', m => { if (['error', 'warn'].includes(m.type())) report.warnings.push({ mode, message: m.text() }); });
  page.on('request', r => report.requests.push({ mode, url: r.url() }));
  if (intercept) {
    await page.setRequestInterception(true);
    page.on('request', r => r.url().includes('namaqualand_boulder_02.bin') ? r.abort() : r.continue());
  }
  await page.goto(`http://127.0.0.1:5195/?q=high${mode === 'baseline' ? '&coast=0' : ''}`, { waitUntil: 'networkidle0' });
  await page.waitForFunction('window.__ready', { polling: 100 });
  await page.evaluate(async () => {
    __pause(true);
    await __world.collision.assetsReady;
    await window.__renderingReadyPromise;
  });
  return page;
}
const cameras = {
  near: [[150, 54, 700], [62, 18, 582]],
  detail: [[101, 29, 632], [60, 16, 588]],
  far: [[250, 150, 900], [60, 18, 580]],
  orbit: [[-80, 48, 500], [60, 17, 580]],
  approach: [[68, 49, 725], [60, 20, 588]],
};
try {
  for (const mode of ['baseline', 'candidate']) {
    const page = await open(mode);
    await page.evaluate(() => { __setTime(4.5); __pause(true); __teleport(65, 37, 637, Math.PI); });
    for (const [view, [position, target]] of Object.entries(cameras)) {
      const meta = await page.evaluate(({ position, target }) => {
        __cam(position, target);
        const { camera, renderer, scene } = __three;
        return {
          time: __setTime(0), dragon: __dragon.state.position.toArray(),
          camera: { position: camera.position.toArray(), quaternion: camera.quaternion.toArray(), fov: camera.fov },
          lights: scene.children.filter(o => o.isLight).map(o => ({ type: o.type, color: o.color.getHexString(), intensity: o.intensity, position: o.position.toArray() })),
          coast: __world.map.coast?.state ?? null,
          triangles: __world.collision.triCount, memory: renderer.info.memory,
          render: renderer.info.render, shadersFailed: renderer.info.programs.filter(p => p.diagnostics?.runnable === false).length,
        };
      }, { position, target });
      const path = resolve(out, `${mode}-${view}.png`);
      await page.screenshot({ path });
      report.captures.push({ mode, view, path, sha256: hash(path), meta });
      assert.equal(meta.shadersFailed, 0);
      if (mode === 'candidate') {
        const baseline = report.captures.find(c => c.mode === 'baseline' && c.view === view).meta;
        for (const key of ['time', 'dragon', 'camera', 'lights']) assert.deepEqual(meta[key], baseline[key], `matched ${key}`);
      }
    }
    if (mode === 'candidate') {
      report.asset = await page.evaluate(() => {
        const { THREE } = __three, coast = __world.map.coast;
        const geometries = new Set(), materials = new Set(), textures = new Set();
        coast.group.traverse(o => {
          if (o.geometry) geometries.add(o.geometry);
          if (o.material) { materials.add(o.material); for (const v of Object.values(o.material)) if (v?.isTexture) textures.add(v); }
        });
        return { state: coast.state, geometries: geometries.size, materials: materials.size,
          geometryBytes: [...geometries].reduce((n, g) => n + Object.values(g.attributes).reduce((s, a) => s + a.array.byteLength, 0) + (g.index?.array.byteLength ?? 0), 0),
          textures: [...textures].map(t => ({ width: t.image.width, height: t.image.height })),
          bounds: coast.group.children.map(o => { const b = new THREE.Box3().setFromObject(o); return { min: b.min.toArray(), max: b.max.toArray() }; }) };
      });
      assert.equal(report.asset.state.status, 'loaded');
      assert.equal(report.asset.geometries, 1);
      await page.evaluate(() => {
        const c = __world.collision, protect = c.protectObject, resolve = c.resolve;
        window.__coastContacts = { steps: 0, contactSteps: 0, bodyContactSteps: 0, maxDisplacement: 0, maxMs: 0 };
        c.resolve = (...args) => {
          const result = resolve(...args);
          if (result) window.__coastContacts.bodyContactSteps++;
          return result;
        };
        c.protectObject = (...args) => {
          const result = protect(...args), stats = window.__coastContacts;
          stats.steps++;
          if (result.pushes) stats.contactSteps++;
          stats.maxDisplacement = Math.max(stats.maxDisplacement, result.displacement ?? 0);
          stats.maxMs = Math.max(stats.maxMs, result.ms);
          return result;
        };
      });
      // Normal flight steps, not interpolated camera/model animation.
      for (const [name, x, y, z, heading, key] of [
        ['head-on', 60, 23, 624, Math.PI, 'w'],
        ['wing-graze', 88, 23, 615, Math.PI, 'w'],
        ['reverse', 61, 23, 550, 0, 'w'],
        ['low-face', 40, 20, 611, Math.PI, 'w'],
      ]) {
        await page.evaluate(({ x, y, z, heading, key }) => {
          const f = __dragon.instance.flight;
          f.arrive(new __three.THREE.Vector3(x, y, z), heading);
          __key(key, true);
          __teleport(x, y, z, heading);
        }, { x, y, z, heading, key });
        for (let i = 0; i < 24; i++) {
          const sample = await page.evaluate(() => {
            const start = performance.now();
            __setTime(__setTime(0) + 0.25);
            const { collision } = __world, f = __dragon.instance.flight;
            const last = { ...collision.lastEnvelope };
            const verify = collision.protectObject(__dragon.instance.group, f);
            return { time: __setTime(0), position: f.position.toArray(), bodyInside: collision.insideAbove(f.position), last, verify, batchMs: performance.now() - start };
          });
          report.flight.push({ name, i, ...sample });
          assert(!sample.bodyInside, `${name}: body outside`);
          assert(sample.verify.displacement < 0.01, `${name}: settled complete-envelope response`);
          if ([1, 11, 23].includes(i)) {
            await page.evaluate(() => { const p = __dragon.state.position; __cam([p.x + 40, p.y + 24, p.z + 60], [60, 18, 588]); });
            const path = resolve(out, `flight-${name}-${i}.png`); await page.screenshot({ path });
            report.captures.push({ mode: 'flight', view: `${name}-${i}`, path, sha256: hash(path), meta: sample });
          }
        }
        await page.evaluate(key => __key(key, false), key);
      }
      report.contacts = await page.evaluate(() => window.__coastContacts);
      assert(report.contacts.contactSteps + report.contacts.bodyContactSteps > 0,
        'flight must actually contact new solid geometry while the complete envelope is active');
      report.disposal = await page.evaluate(() => {
        const coast = __world.map.coast, seen = new Set(); let events = 0;
        coast.group.traverse(o => {
          for (const r of [o.geometry, o.material, ...Object.values(o.material ?? {}).filter(v => v?.isTexture)].filter(Boolean))
            if (!seen.has(r)) { seen.add(r); r.addEventListener('dispose', () => events++); }
        });
        coast.dispose();
        return { resources: seen.size, events };
      });
      assert.equal(report.disposal.events, report.disposal.resources);
    }
    await page.close();
  }
  const fallback = await open('fallback', true);
  report.fallback = await fallback.evaluate(() => ({ state: __world.map.coast.state, visible: __world.map.coast.group.visible, triangles: __world.collision.triCount }));
  assert.equal(report.fallback.state.status, 'fallback');
  assert(report.fallback.visible);
  await fallback.evaluate(() => { __teleport(65, 37, 637, Math.PI); __cam([150,54,700],[62,18,582]); });
  const path = resolve(out, 'fallback-near.png'); await fallback.screenshot({ path });
  report.captures.push({ mode: 'fallback', path, sha256: hash(path) });
  await fallback.close();
  assert.deepEqual(report.errors, []);
  assert.equal(report.warnings.filter(w => w.mode !== 'fallback').length, 0);
  assert.equal(report.requests.filter(r => /^https?:/.test(r.url) && !r.url.startsWith('http://127.0.0.1:5195/')).length, 0);
  console.log(JSON.stringify({ status: 'PASS', asset: report.asset, disposal: report.disposal, flightSamples: report.flight.length, captures: report.captures.length, fallback: report.fallback }));
} catch (error) {
  report.failures.push(error.stack);
  console.error(error);
  process.exitCode = 1;
} finally {
  writeFileSync(resolve(out, 'game-report.json'), JSON.stringify(report, null, 2));
  await browser.close();
}
