import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const report = {
  captures: [], errors: [], warnings: [], failures: [], requests: [],
  gameplayCameraSource: 'Native snapCamera from __teleport, no camera position/look override',
  lightingScope: 'Harness-only existing-sun depth-map preview, not enabled by the opt-in URL alone or in production',
};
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
      if (r.url().includes('pine_sapling_small_lod.bin')) {
        if (mode === 'fallback') r.abort();
        else setTimeout(() => r.continue().catch(() => {}), 6000);
      } else r.continue();
    });
  }
  await page.goto(`http://127.0.0.1:5203/?q=high${mode === 'baseline' ? '' : mode === 'source' ? '&vegetation=source' : '&vegetation=trial'}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  await page.evaluate(async () => {
    __pause(true);
    await __world.collision.assetsReady;
    await window.__renderingReadyPromise;
    await __world.map.group.userData.vegetationReady;
    // Isolated preview only: real depth-map shadows from the existing sun.
    // Both sides use the same direction, color, intensity and shadow settings.
    // No production lighting changes, extra lights or fake contact overlays.
    const { renderer, scene, THREE } = __three;
    const sun = scene.children.find(o => o.isDirectionalLight);
    const focus = new THREE.Vector3(35, 10, 597);
    sun.position.add(focus);
    sun.target.position.copy(focus);
    sun.target.updateMatrixWorld(true);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 35, bottom: -35, near: 300, far: 500 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias = -0.00002;
    sun.shadow.normalBias = 0.015;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    __world.map.terrain.receiveShadow = true;
    __world.map.coast.group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    __setTime(4.5); __pause(true);
    __teleport(30, 14, 615, Math.PI);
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
  for (const mode of ['baseline', 'source', 'candidate']) {
    const page = await open(mode);
    for (const [view, camera, target] of [
      ['gameplay', null, null],
      ['near', [24, 12, 608], [32, 10.5, 597]],
      ['needles', [31.8, 10.7, 601], [31, 10.1, 597]],
      ['scale-reference', [8, 20, 642], [36, 12, 603]],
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
          shadowSettings: {
            type: renderer.shadowMap.type,
            camera: (({ left, right, top, bottom, near, far }) => ({ left, right, top, bottom, near, far }))(scene.children.find(o => o.isDirectionalLight).shadow.camera),
            mapSize: scene.children.find(o => o.isDirectionalLight).shadow.mapSize.toArray(),
            bias: scene.children.find(o => o.isDirectionalLight).shadow.bias,
            normalBias: scene.children.find(o => o.isDirectionalLight).shadow.normalBias,
          },
          collisionTriangles: __world.collision.triCount,
          forestFingerprint: __forestFingerprint(),
          forestCount: __world.map.group.getObjectByName('forest').count,
          state: trial?.userData.state ?? null,
          asset: {
            triangles, meshes, geometries: geometries.size, materials: [...materials].map(m => ({ name: m.name, color: m.color.getHexString(), alphaTest: m.alphaTest, transparent: m.transparent, depthWrite: m.depthWrite, side: m.side })),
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
        assert(meta.state.placements.every(p => p.scale >= 0.85 && p.scale <= 1.08 && p.height < 1.5 && p.height > 0.8));
        const before = report.captures.find(c => c.mode === 'baseline' && c.view === view).meta;
        for (const key of ['time', 'dragon', 'pose', 'camera', 'lights', 'collisionTriangles', 'forestFingerprint', 'forestCount'])
          assert.deepEqual(meta[key], before[key], `matched ${key}`);
        assert.deepEqual(meta.shadowSettings, before.shadowSettings);
        assert.equal(meta.shadowMap, true);
        const source = report.captures.find(c => c.mode === 'source' && c.view === view).meta;
        const placements = state => state.placements.map(({ position, scale, yaw }) => ({ position, scale, yaw }));
        assert.deepEqual(placements(meta.state), placements(source.state), 'No scale or placement change');
        assert(meta.state.placements.every((p, i) => Math.abs(p.height - source.state.placements[i].height) < 0.02),
          'Authored silhouette height retained within 2 cm');
        assert(meta.asset.triangles < source.asset.triangles * 0.8, 'Meaningful triangle reduction');
        assert(meta.asset.geometryBytes < source.asset.geometryBytes, 'Smaller geometry');
      } else if (mode === 'baseline') assert.equal(meta.state, null);
      else assert.equal(meta.state.status, 'loaded');
      if (mode === 'candidate' && view === 'near') {
        report.shadowControl = await page.evaluate(() => {
          const { renderer, scene, camera } = __three;
          const trial = __world.map.group.getObjectByName('coastal-vegetation-trial');
          const read = () => {
            renderer.render(scene, camera);
            const gl = renderer.getContext(), pixels = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
            gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
            return pixels;
          };
          const before = read();
          trial.traverse(o => { if (o.isMesh) o.castShadow = false; });
          const after = read();
          let changedPixels = 0, maxRGBDelta = 0;
          for (let i = 0; i < before.length; i += 4) {
            const delta = Math.abs(before[i] - after[i]) + Math.abs(before[i + 1] - after[i + 1]) + Math.abs(before[i + 2] - after[i + 2]);
            if (delta > 3) changedPixels++;
            maxRGBDelta = Math.max(maxRGBDelta, delta);
          }
          return { changedPixels, maxRGBDelta, intervention: 'Only sapling castShadow true -> false, geometry remains visible; same sun, receivers, camera and pose' };
        });
        const path = resolve(out, 'candidate-near-no-sapling-shadows.png');
        await page.screenshot({ path });
        report.captures.push({ mode: 'shadow-control', view, path, sha256: hash(path) });
        assert(report.shadowControl.changedPixels > 0, 'Actual depth-map sapling shadows must affect rendered pixels');
        await page.evaluate(() => {
          __world.map.group.getObjectByName('coastal-vegetation-trial').traverse(o => { if (o.isMesh) o.castShadow = true; });
          __three.renderer.render(__three.scene, __three.camera);
        });
      }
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
      report.placementChecks = await page.evaluate(() => {
        const trial = __world.map.group.getObjectByName('coastal-vegetation-trial');
        return trial.userData.state.placements.map(p => {
          const [x, y, z] = p.position, root = new __three.THREE.Vector3(x, y + 0.03, z);
          return { position: p.position, insideRock: __world.collision.insideAbove(root),
            groundInset: __world.map.heightAt(x, z) - y,
            lateralDistanceFromNearestPriorStraightApproach: 40 - x };
        });
      });
      assert(report.placementChecks.every(p => !p.insideRock && Math.abs(p.groundInset - 0.02) < 1e-6 && p.lateralDistanceFromNearestPriorStraightApproach >= 7.2 - 1e-6));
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
        trial.userData.dispose();
        trial.userData.dispose();
        return { resources: resources.size, disposed, children: trial.children.length, forestFingerprint: __forestFingerprint() };
      });
      assert.equal(report.cleanup.resources, report.cleanup.disposed);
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
  assert.equal(report.requests.filter(r => /^https?:/.test(r.url) && !r.url.startsWith('http://127.0.0.1:5203/')).length, 0);
  assert.equal(report.requests.filter(r => r.mode === 'baseline' && r.url.includes('pine_sapling')).length, 0);
  assert.equal(report.warnings.filter(w => ['baseline', 'source', 'candidate'].includes(w.mode)).length, 0);
  report.status = 'PASS';
} catch (error) {
  report.status = 'FAIL'; report.failures.push(error.stack); process.exitCode = 1;
} finally {
  report.sourceHashes = Object.fromEntries(['src/world/map.js', 'src/world/coastal-vegetation.js', 'tools/coastal-vegetation-trial.mjs'].map(p => [p, hash(new URL(`../${p}`, import.meta.url))]));
  writeFileSync(resolve(out, 'verification.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ status: report.status, failures: report.failures, captures: report.captures.length, cleanup: report.cleanup }));
  await browser.close();
}
