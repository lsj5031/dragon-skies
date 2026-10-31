import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const report = { captures: [], errors: [], warnings: [], failures: [], requests: [] };
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal'], protocolTimeout: 120000,
});
async function open(mode) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { window.requestAnimationFrame = () => 0; });
  page.on('pageerror', e => report.errors.push({ mode, message: e.message }));
  page.on('console', m => { if (['error', 'warn'].includes(m.type())) report.warnings.push({ mode, message: m.text() }); });
  page.on('request', r => report.requests.push({ mode, url: r.url() }));
  if (mode === 'fallback' || mode === 'timeout') {
    await page.setRequestInterception(true);
    page.on('request', r => {
      if (r.url().includes('pine_sapling_small.bin')) {
        if (mode === 'fallback') r.abort();
        else setTimeout(() => r.continue().catch(() => {}), 6000);
      } else r.continue();
    });
  }
  await page.goto(`http://127.0.0.1:5200/?q=high${mode === 'baseline' ? '' : '&vegetation=trial'}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  await page.evaluate(async () => {
    __pause(true);
    await __world.collision.assetsReady;
    await window.__renderingReadyPromise;
    await __world.map.group.userData.vegetationReady;
    __setTime(4.5); __pause(true);
    __teleport(82, 34, 590, Math.PI);
    window.__forestFingerprint = () => {
      const array = __world.map.group.getObjectByName('forest').instanceMatrix.array;
      let hash = 2166136261;
      for (const byte of new Uint8Array(array.buffer, array.byteOffset, array.byteLength))
        hash = Math.imul(hash ^ byte, 16777619) >>> 0;
      return hash;
    };
  });
  return page;
}
try {
  for (const mode of ['baseline', 'candidate']) {
    const page = await open(mode);
    for (const [view, camera, target] of [
      ['gameplay', [140, 65, 675], [70, 19, 550]],
      ['near', [95, 30, 592], [70, 17, 550]],
      ['needles', [77, 22, 568], [70, 20, 550]],
      ['reverse', [5, 37, 505], [70, 18, 550]],
    ]) {
      const meta = await page.evaluate(({ camera, target }) => {
        __cam(camera, target);
        const { renderer, scene, camera: c } = __three;
        const trial = __world.map.group.getObjectByName('coastal-vegetation-trial');
        const geometries = new Set(), materials = new Set(), textures = new Set();
        let triangles = 0, meshes = 0;
        trial?.traverse(o => {
          if (o.geometry) { geometries.add(o.geometry); triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; meshes++; }
          for (const m of [o.material].flat().filter(Boolean)) {
            materials.add(m);
            for (const v of Object.values(m)) if (v?.isTexture) textures.add(v);
          }
        });
        return {
          time: __setTime(0), dragon: __dragon.state.position.toArray(),
          pose: { controls: { ...__dragon.instance.flight.controls }, heading: __dragon.state.heading },
          camera: { position: c.position.toArray(), quaternion: c.quaternion.toArray(), fov: c.fov },
          lights: scene.children.filter(o => o.isLight).map(o => ({ type: o.type, color: o.color.getHexString(), intensity: o.intensity, position: o.position.toArray() })),
          render: { ...renderer.info.render }, memory: { ...renderer.info.memory },
          shadowMap: renderer.shadowMap.enabled,
          collisionTriangles: __world.collision.triCount,
          forestFingerprint: __forestFingerprint(),
          state: trial?.userData.state ?? null,
          asset: {
            triangles, meshes, geometries: geometries.size, materials: [...materials].map(m => ({ name: m.name, alphaTest: m.alphaTest, transparent: m.transparent, depthWrite: m.depthWrite, side: m.side, map: m.map?.image?.src ?? null })),
            geometryBytes: [...geometries].reduce((n, g) => n + Object.values(g.attributes).reduce((s, a) => s + a.array.byteLength, 0) + (g.index?.array.byteLength ?? 0), 0),
            textures: [...textures].map(t => ({ name: t.name, width: t.image.width, height: t.image.height, colorSpace: t.colorSpace })),
            shadersFailed: renderer.info.programs.filter(p => p.diagnostics?.runnable === false).length,
          },
        };
      }, { camera, target });
      const path = resolve(out, `${mode}-${view}.png`);
      await page.screenshot({ path });
      report.captures.push({ mode, view, path, sha256: hash(path), meta });
      assert.equal(meta.asset.shadersFailed, 0);
      if (mode === 'candidate') {
        assert.equal(meta.state.status, 'loaded');
        assert.equal(meta.state.placements.length, 4);
        const before = report.captures.find(c => c.mode === 'baseline' && c.view === view).meta;
        for (const key of ['time', 'dragon', 'pose', 'camera', 'lights', 'collisionTriangles'])
          assert.deepEqual(meta[key], before[key], `matched ${key}`);
      } else assert.equal(meta.state, null);
    }
    report[`${mode}Cost`] = await page.evaluate(() => {
      const { renderer, scene, camera } = __three, samples = [];
      for (let i = 0; i < 35; i++) {
        const start = performance.now(); renderer.render(scene, camera);
        if (i >= 5) samples.push(performance.now() - start);
      }
      samples.sort((a, b) => a - b);
      return { kind: 'Headless CPU + GL submission only, not FPS or GPU time', n: samples.length, medianMs: samples[15], p95Ms: samples[28] };
    });
    if (mode === 'candidate') {
      report.cleanup = await page.evaluate(() => {
        const trial = __world.map.group.getObjectByName('coastal-vegetation-trial');
        const resources = new Set(); let disposed = 0;
        trial.traverse(o => {
          if (o.geometry) resources.add(o.geometry);
          for (const m of [o.material].flat().filter(Boolean)) {
            resources.add(m); for (const v of Object.values(m)) if (v?.isTexture) resources.add(v);
          }
        });
        resources.forEach(r => r.addEventListener('dispose', () => disposed++));
        const indices = trial.userData.state.placements.map(p => p.index);
        trial.userData.dispose();
        trial.userData.dispose();
        const forest = __world.map.group.getObjectByName('forest'), matrix = new __three.THREE.Matrix4();
        return { resources: resources.size, disposed, children: trial.children.length, forestFingerprint: __forestFingerprint(), restored: indices.map(i => { forest.getMatrixAt(i, matrix); return matrix.determinant() !== 0; }) };
      });
      assert.equal(report.cleanup.resources, report.cleanup.disposed);
      assert(report.cleanup.restored.every(Boolean));
      assert.equal(report.cleanup.children, 0);
      assert.equal(report.cleanup.forestFingerprint, report.captures[0].meta.forestFingerprint);
    }
    await page.close();
  }
  for (const mode of ['fallback', 'timeout']) {
    const page = await open(mode);
    report[mode] = await page.evaluate(() => {
      const trial = __world.map.group.getObjectByName('coastal-vegetation-trial');
      return { state: trial.userData.state, children: trial.children.length, forestFingerprint: __forestFingerprint() };
    });
    assert.equal(report[mode].state.status, 'fallback');
    assert.equal(report[mode].children, 0);
    assert.equal(report[mode].forestFingerprint, report.captures[0].meta.forestFingerprint);
    await page.close();
  }
  assert.deepEqual(report.errors, []);
  assert.equal(report.requests.filter(r => /^https?:/.test(r.url) && !r.url.startsWith('http://127.0.0.1:5200/')).length, 0);
  assert.equal(report.requests.filter(r => r.mode === 'baseline' && r.url.includes('pine_sapling')).length, 0);
  assert.equal(report.warnings.filter(w => ['baseline', 'candidate'].includes(w.mode)).length, 0);
  report.status = 'PASS';
} catch (error) {
  report.status = 'FAIL'; report.failures.push(error.stack); process.exitCode = 1;
} finally {
  report.sourceHashes = Object.fromEntries(['src/world/map.js', 'src/world/coastal-vegetation.js', 'tools/coastal-vegetation-trial.mjs'].map(p => [p, hash(new URL(`../${p}`, import.meta.url))]));
  writeFileSync(resolve(out, 'verification.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ status: report.status, failures: report.failures, captures: report.captures.length, cleanup: report.cleanup }));
  await browser.close();
}
