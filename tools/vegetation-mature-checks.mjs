import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';

const out = resolve(process.argv[2]);
const port = process.env.PORT || '5204';
mkdirSync(out, { recursive: true });
const report = { captures: [], errors: [], warnings: [], failures: [], requests: [],
  environment: `Actual Three.js game, Chrome headless ANGLE/Metal, 1600x900, port ${port}. No lighting/renderer/shadow interventions.`,
  checks: [] };
const hash = file => createHash('sha256').update(readFileSync(file)).digest('hex');
const progress = stage => appendFileSync(resolve(out, '../progress.jsonl'),
  JSON.stringify({ utc: new Date().toISOString(), stage }) + '\n');
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal'], protocolTimeout: 120000,
});
async function open(mode) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { window.requestAnimationFrame = () => 0; });
  page.on('pageerror', e => report.errors.push({ mode, message: e.message }));
  page.on('console', m => {
    if (['error', 'warn'].includes(m.type())) report.warnings.push({ mode, message: m.text() });
  });
  page.on('request', r => report.requests.push({ mode, url: r.url() }));
  if (['fallback', 'timeout', 'cancel'].includes(mode)) {
    await page.setRequestInterception(true);
    page.on('request', r => {
      if (r.url().includes('fir_tree_01_c_lod.bin')) {
        if (mode === 'fallback') r.abort();
        else setTimeout(() => r.continue().catch(() => {}), 6000);
      } else r.continue().catch(() => {});
    });
  }
  const vegetation = mode.startsWith('sapling-') ? mode.slice(8) : 'mature';
  await page.goto(`http://127.0.0.1:${port}/?q=high${mode === 'baseline' ? '' : `&vegetation=${vegetation}`}`,
    { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  await page.evaluate(async cancel => {
    __pause(true);
    if (cancel) {
      // Observe the actual in-flight trial, not a mocked loader.
      while (!__world.map.group.getObjectByName('coastal-vegetation-trial'))
        await new Promise(resolve => setTimeout(resolve, 10));
      __world.map.group.getObjectByName('coastal-vegetation-trial').userData.dispose();
    }
    await __world.collision.assetsReady;
    await window.__renderingReadyPromise;
    await __world.map.group.userData.vegetationReady;
    __setTime(4.5); __pause(true);
    const h = __world.map.heightAt(26, 588);
    __teleport(26, h + 8, 620, Math.PI);
    window.__matureFingerprint = () => {
      const forest = __world.map.group.getObjectByName('forest');
      const bytes = new Uint8Array(forest.instanceMatrix.array.buffer);
      let hash = 2166136261;
      for (const byte of bytes) hash = Math.imul(hash ^ byte, 16777619) >>> 0;
      const h = __world.map.heightAt(26, 588);
      const queries = [0, 2, 6, 11, 16].map(y => {
        const p = new __three.THREE.Vector3(26, h + y, 588);
        return { distance: __world.collision.nearest(p, 6), inside: __world.collision.insideAbove(p) };
      });
      return { hash, count: forest.count, collision: __world.collision.triCount, queries };
    };
  }, mode === 'cancel');
  return page;
}
function resourceCapture() {
  const trial = __world.map.group.getObjectByName('coastal-vegetation-trial');
  const resources = new Set(), geometries = new Set(), materials = new Set(), textures = new Set();
  let triangles = 0, meshes = 0;
  trial?.traverse(o => {
    if (o.geometry) {
      resources.add(o.geometry); geometries.add(o.geometry); meshes++;
      triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
    }
    for (const m of [o.material].flat().filter(Boolean)) {
      resources.add(m); materials.add(m);
      for (const value of Object.values(m)) if (value?.isTexture) { resources.add(value); textures.add(value); }
    }
  });
  return { trial, resources, geometries, materials, textures, triangles, meshes };
}
try {
  for (const mode of ['baseline', 'candidate']) {
    progress(`game-${mode}-start`);
    const page = await open(mode);
    await page.evaluate(`window.__matureResources = ${resourceCapture.toString()}`);
    for (const view of ['gameplay', 'whole-tree', 'trunk', 'context']) {
      const meta = await page.evaluate(view => {
        const h = __world.map.heightAt(26, 588);
        const views = {
          gameplay: [null, null],
          'whole-tree': [[5, h + 10, 610], [26, h + 7, 588]],
          trunk: [[23, h + 3, 594], [26, h + 3, 588]],
          context: [[0, h + 22, 648], [32, h + 8, 588]],
        };
        __cam(...views[view]);
        const { renderer, scene, camera } = __three;
        const asset = __matureResources();
        return {
          time: __setTime(0), forest: __matureFingerprint(),
          camera: { position: camera.position.toArray(), quaternion: camera.quaternion.toArray(), fov: camera.fov },
          dragon: { position: __dragon.state.position.toArray(), heading: __dragon.state.heading, controls: { ...__dragon.instance.flight.controls } },
          lights: scene.children.filter(o => o.isLight).map(o => ({
            type: o.type, color: o.color.getHexString(), intensity: o.intensity, position: o.position.toArray(), castShadow: o.castShadow })),
          shadows: { enabled: renderer.shadowMap.enabled, type: renderer.shadowMap.type },
          state: asset.trial?.userData.state ?? null,
          cost: { triangles: asset.triangles, meshes: asset.meshes, geometries: asset.geometries.size,
            geometryBytes: [...asset.geometries].reduce((n, g) => n + Object.values(g.attributes).reduce((s, a) => s + a.array.byteLength, 0) + (g.index?.array.byteLength ?? 0), 0),
            materials: asset.materials.size, textures: [...asset.textures].map(t => ({ width: t.image.width, height: t.image.height })),
            render: { ...renderer.info.render }, memory: { ...renderer.info.memory },
            failedShaders: renderer.info.programs.filter(p => p.diagnostics?.runnable === false).length },
        };
      }, view);
      const path = resolve(out, `${mode}-${view}.png`);
      await page.screenshot({ path });
      report.captures.push({ mode, view, path, sha256: hash(path), meta });
      assert.equal(meta.cost.failedShaders, 0);
      if (mode === 'candidate') {
        assert.equal(meta.state.status, 'loaded');
        assert.equal(meta.state.placements.length, 1);
        assert.equal(meta.state.placements[0].scale, 1);
        assert(Math.abs(meta.state.placements[0].height - 14.520581595600651) < 0.001);
        assert(meta.cost.triangles <= 150000 && meta.cost.triangles > 0);
        const baseline = report.captures.find(c => c.mode === 'baseline' && c.view === view).meta;
        assert.equal(meta.forest.hash, baseline.forest.hash);
        assert.equal(meta.forest.count, baseline.forest.count);
        assert.equal(meta.forest.collision - baseline.forest.collision, 12000);
        assert.notDeepEqual(meta.forest.queries, baseline.forest.queries, 'Actual trunk changes spatial queries');
        for (const key of ['time', 'camera', 'dragon', 'lights', 'shadows'])
          assert.deepEqual(meta[key], baseline[key], `Matched ${key}`);
        meta.cost.addedDrawnTriangles = meta.cost.render.triangles - baseline.cost.render.triangles;
        meta.cost.addedDrawCalls = meta.cost.render.calls - baseline.cost.render.calls;
        assert(meta.cost.addedDrawnTriangles <= 150000);
        if (view === 'whole-tree') assert.equal(meta.cost.addedDrawnTriangles, 147846);
      } else assert.equal(meta.state, null);
    }
    report[`${mode}Submission`] = await page.evaluate(() => {
      const { renderer, scene, camera } = __three, samples = [];
      for (let i = 0; i < 35; i++) {
        const start = performance.now(); renderer.render(scene, camera);
        if (i >= 5) samples.push(performance.now() - start);
      }
      samples.sort((a, b) => a - b);
      return { kind: 'Headless CPU plus GL submission, not FPS/GPU/display pacing', n: samples.length,
        medianMs: samples[15], p95Ms: samples[28] };
    });
    if (mode === 'candidate') {
      report.correspondence = await page.evaluate(() => {
        const { trial } = __matureResources(), c = __world.collision, v = new __three.THREE.Vector3();
        let checked = 0, maxDistance = 0, triangles = 0;
        trial.updateMatrixWorld(true);
        trial.traverse(o => {
          if (o.material?.name !== 'fir_tree_01_trunk_c') return;
          const p = o.geometry.attributes.position;
          triangles += o.geometry.index.count / 3;
          for (let i = 0; i < p.count; i += 37) {
            v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
            const d = c.nearest(v, 0.01);
            if (d < 0) throw new Error('Rendered trunk vertex missing from collision index');
            checked++; maxDistance = Math.max(maxDistance, d);
          }
        });
        return { checked, maxDistance, triangles };
      });
      assert.equal(report.correspondence.triangles, 12000);
      assert(report.correspondence.checked > 100 && report.correspondence.maxDistance < 1e-7);
      report.disposal = await page.evaluate(() => {
        const { trial, resources } = __matureResources();
        let disposed = 0;
        resources.forEach(r => r.addEventListener('dispose', () => disposed++));
        const before = __matureFingerprint();
        trial.userData.dispose(); trial.userData.dispose();
        __three.renderer.render(__three.scene, __three.camera);
        return { resources: resources.size, disposed, children: trial.children.length,
          state: trial.userData.state.status, before, after: __matureFingerprint() };
      });
      assert.equal(report.disposal.resources, report.disposal.disposed);
      assert.equal(report.disposal.children, 0);
      assert.equal(report.disposal.state, 'disposed');
      assert.equal(report.disposal.before.hash, report.disposal.after.hash);
      assert.equal(report.disposal.before.count, report.disposal.after.count);
      assert.equal(report.disposal.before.collision - report.disposal.after.collision, 12000);
      assert.equal(report.disposal.after.collision, report.captures[0].meta.forest.collision);
      assert.deepEqual(report.disposal.after.queries, report.captures[0].meta.forest.queries, 'No ghost trunk after disposal');
    }
    await page.close();
    report.checks.push(`${mode}: matched captures, shaders, native scale and forest/collision integrity`);
    progress(`game-${mode}-complete`);
  }
  for (const mode of ['fallback', 'timeout', 'cancel']) {
    const page = await open(mode);
    report[mode] = await page.evaluate(() => {
      const trial = __world.map.group.getObjectByName('coastal-vegetation-trial');
      return { state: trial.userData.state, children: trial.children.length, forest: __matureFingerprint() };
    });
    assert.equal(report[mode].state.status, mode === 'cancel' ? 'disposed' : 'fallback');
    assert.equal(report[mode].children, 0);
    assert.deepEqual(report[mode].forest, report.captures[0].meta.forest);
    await page.close();
    report.checks.push(`${mode}: empty sample and unchanged forest/collision`);
    progress(`game-${mode}-complete`);
  }
  report.saplings = [];
  for (const mode of ['sapling-trial', 'sapling-source']) {
    const page = await open(mode);
    const sample = await page.evaluate(() => {
      const trial = __world.map.group.getObjectByName('coastal-vegetation-trial');
      const before = __matureFingerprint(), state = structuredClone(trial.userData.state);
      trial.userData.dispose(); trial.userData.dispose();
      return { state, before, after: __matureFingerprint() };
    });
    assert.equal(sample.state.status, 'loaded');
    assert.deepEqual(sample.state.placements.map(p => p.scale), [1, 0.9, 1.08, 0.85]);
    assert.deepEqual(sample.before, report.captures[0].meta.forest);
    assert.deepEqual(sample.after, sample.before);
    report.saplings.push({ mode, ...sample });
    await page.close();
  }
  assert.deepEqual(report.errors, []);
  assert.equal(report.requests.filter(r => /^https?:/.test(r.url) && !r.url.startsWith(`http://127.0.0.1:${port}/`)).length, 0);
  assert.equal(report.requests.filter(r => r.mode === 'baseline' && r.url.includes('fir_tree_01')).length, 0);
  assert.equal(report.warnings.filter(w => ['baseline', 'candidate'].includes(w.mode)).length, 0);
  report.status = 'PASS';
} catch (error) {
  report.status = 'FAIL'; report.failures.push(error.stack); process.exitCode = 1;
} finally {
  report.sourceHashes = Object.fromEntries(['src/world/map.js', 'src/world/coastal-vegetation.js', 'tools/vegetation-mature-checks.mjs']
    .map(p => [p, hash(new URL(`../${p}`, import.meta.url))]));
  writeFileSync(resolve(out, 'verification.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ status: report.status, failures: report.failures, captures: report.captures.length, checks: report.checks, disposal: report.disposal }));
  await browser.close();
}
