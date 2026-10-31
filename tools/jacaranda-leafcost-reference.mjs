import puppeteer from 'puppeteer-core';
import { mkdirSync, writeFileSync, readFileSync, appendFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
// Native0 and author1 remain unmodified references. This reruns their real game evidence.
const origin = 'http://127.0.0.1:5221';
const report = { checks: [], captures: [], modes: {}, timing: 'Headless CPU + GL submission, not GPU time, display FPS or sustained performance' };
report.sourceSHA256 = Object.fromEntries([
  'src/world/coastal-vegetation.js', 'src/main.js',
  'src/world/assets/jacaranda_tree/jacaranda_tree_1k.gltf',
  'src/world/assets/jacaranda_tree/jacaranda_tree.bin',
  'src/world/assets/jacaranda_tree_author_lod1/jacaranda_tree_author_lod1.gltf',
  'src/world/assets/jacaranda_tree_author_lod1/jacaranda_tree_author_lod1.bin',
].map(p => [p, createHash('sha256').update(readFileSync(new URL(`../${p}`, import.meta.url))).digest('hex')]));
let lastProgress = Date.now();
const started = lastProgress;
const save = stage => {
  lastProgress = Date.now();
  appendFileSync(resolve(out, 'progress.jsonl'), JSON.stringify({ utc: new Date().toISOString(), stage }) + '\n');
  writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
};
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'], protocolTimeout: 180000,
});
const watchdog = setInterval(() => {
  if (Date.now() - lastProgress > 480000 || Date.now() - started > 1200000) {
    report.status = 'FAIL'; report.failure = '8-minute stale / 20-minute total watchdog';
    save('watchdog'); void browser.close().finally(() => process.exit(1));
  }
}, 1000);
async function open(candidate, failure) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  await page.setRequestInterception(true);
  page.on('request', r => {
    if (r.url().includes('/@vite/client')) return r.respond({ status: 200, contentType: 'application/javascript',
      body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
    if (failure && r.url().includes('/jacaranda_tree_author_lod1.bin')) {
      if (failure === 'abort') return r.abort();
      setTimeout(() => r.continue().catch(() => {}), 6000);
      return;
    }
    return r.continue();
  });
  // Negative control reproduces the missing replacement in the real game.
  const replace = candidate && process.env.CANOPY_MISSING_CONTROL !== '1';
  await page.goto(`${origin}/?q=high&vegetation=mature&canopy=jacaranda${replace ? '&jacarandaLOD=author1' : ''}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { timeout: 90000, polling: 100 });
  return page;
}
try {
  for (const candidate of [false, true]) {
    const mode = candidate ? 'author1' : 'native0';
    const page = await open(candidate);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    report.modes[mode] = await page.evaluate(async () => {
      __pause(true);
      await __world.collision.assetsReady;
      await __world.map.group.userData.vegetationReady;
      __setTime(4.5); __pause(true);
      __teleport(42, __ground(42, 614) + 12, 614, Math.PI);
      const { THREE, renderer } = __three;
      window.__sample = __world.map.group.getObjectByName('coastal-vegetation-trial');
      const state = structuredClone(__sample.userData.state);
      const specimens = __sample.children.map(root => {
        const b = new THREE.Box3().setFromObject(root), meshes = [];
        root.traverse(m => {
          if (!m.isMesh) return;
          meshes.push({ material: m.material.name, triangles: (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3,
            geometryBytes: (m.geometry.index?.array.byteLength ?? 0) + Object.values(m.geometry.attributes).reduce((n, a) => n + a.array.byteLength, 0),
            alphaTest: m.material.alphaTest, transparent: m.material.transparent, side: m.material.side });
        });
        return { bounds: [b.min.toArray(), b.max.toArray()], root: root.position.toArray(), yaw: root.rotation.y, scale: root.scale.toArray(), meshes };
      });
      const exact = [], v = new THREE.Vector3();
      __sample.updateMatrixWorld(true);
      __sample.traverse(m => {
        if (!['fir_tree_01_trunk_c', 'jacaranda_tree_trunk'].includes(m.material?.name)) return;
        let maxError = 0, samples = 0;
        for (let i = 0; i < m.geometry.attributes.position.count; i += 257) {
          v.fromBufferAttribute(m.geometry.attributes.position, i).applyMatrix4(m.matrixWorld);
          const d = __world.collision.nearest(v, .01);
          if (d < 0) throw Error('Missing exact rendered trunk');
          maxError = Math.max(maxError, d); samples++;
        }
        exact.push({ material: m.material.name, maxError, samples });
      });
      const gl = renderer.getContext();
      return { state, specimens, exact, collision: __world.collision.triCount,
        gpuTimerAvailable: !!gl.getExtension('EXT_disjoint_timer_query_webgl2'),
        gpuRenderer: gl.getParameter(gl.RENDERER), textureMemory: renderer.info.memory };
    });
    assert.equal(report.modes[mode].state.status, 'loaded');
    assert.equal(report.modes[mode].specimens.length, 8);
    assert.equal(report.modes[mode].exact.length, 4);
    for (const exact of report.modes[mode].exact) assert(exact.maxError < 1e-5);
    if (candidate) {
      assert.deepEqual(report.modes.author1.state.placements.slice(1), report.modes.native0.state.placements.slice(1));
      assert.deepEqual(report.modes.author1.specimens.slice(1), report.modes.native0.specimens.slice(1));
      assert.equal(report.modes.author1.collision - report.modes.native0.collision, 28744 - 230112);
      assert.deepEqual(report.modes.author1.specimens[0].root, report.modes.native0.specimens[0].root);
      assert.equal(report.modes.author1.state.placements[0].nativeHeight, 19.473109751939774);
      assert.deepEqual(Object.fromEntries(report.modes.author1.specimens[0].meshes.map(m => [m.material, m.triangles])),
        { jacaranda_tree_trunk: 28744, jacaranda_tree_branches: 615642, jacaranda_tree_leaves: 1201217 });
      assert.deepEqual(report.modes.author1.specimens[0].scale, [1, 1, 1]);
      report.checks.push('Only complete authored LOD1 selected; native scale, root, seven controls and exact authored trunk-only delta protected');
    }
    save(`loaded-${mode}`);
    for (const [name, pos, target] of [
      ['whole', [13, 29, 632], [26, 18.97741248135747, 588]],
      ['coast', [0, 41, 654], [30, 17, 584]],
      ['backlit', [40, 29, 544], [26, 18.97741248135747, 588]],
      ['wide', [2, 31, 632], [26, 19, 588]],
      ...Array.from({ length: 4 }, (_, i) => [`flight-${i}`, [70, 44, 657], [40, 20, 602]]),
    ]) {
      const metadata = await page.evaluate(({ name, pos, target }) => {
        if (name === 'flight-0') __key('shift', true);
        else if (name.startsWith('flight-')) { __pause(false); __advanceFrame(.1); __pause(true); }
        __cam(pos, target);
        const { renderer, scene, camera } = __three;
        renderer.info.autoReset = false; renderer.info.reset(); renderer.render(scene, camera);
        const costs = { ...renderer.info.render }; renderer.info.autoReset = true;
        const samples = [];
        if (name === 'whole') for (let i = 0; i < 35; i++) {
          const start = performance.now(); renderer.render(scene, camera);
          if (i >= 5) samples.push(performance.now() - start);
        }
        samples.sort((a, b) => a - b);
        return { time: __setTime(0), dragon: __dragon.state.position.toArray(),
          quaternion: __dragon.instance.group.quaternion.toArray(),
          camera: [camera.position.toArray(), camera.quaternion.toArray(), camera.fov],
          lights: scene.children.filter(o => o.isLight).map(l => [l.type, l.color.getHexString(), l.intensity, l.position.toArray()]),
          costs, submission: samples.length ? { count: 30, medianMs: samples[15], p95Ms: samples[28] } : null };
      }, { name, pos, target });
      const path = resolve(out, `${mode}-${name}.png`);
      metadata.cameraSHA256 = createHash('sha256').update(JSON.stringify({
        camera: metadata.camera, time: metadata.time, dragon: metadata.dragon,
        quaternion: metadata.quaternion, lights: metadata.lights, viewport: [1600, 900],
      })).digest('hex');
      await page.screenshot({ path });
      report.captures.push({ mode, name, metadata, path, sha256: createHash('sha256').update(readFileSync(path)).digest('hex') });
      save(`${mode}-${name}`);
    }
    report.modes[mode].gpu = await page.evaluate(async () => {
      __cam([13, 29, 632], [26, 18.97741248135747, 588]);
      const { renderer, scene, camera } = __three, gl = renderer.getContext();
      const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
      if (!ext) return { available: false };
      const samples = [], warmups = [], cpuSubmissionMs = [], attempts = [];
      for (let i = 0; i < 25; i++) {
        const query = gl.createQuery();
        gl.beginQuery(ext.TIME_ELAPSED_EXT, query);
        const cpuStart = performance.now(); renderer.render(scene, camera);
        const cpuMs = performance.now() - cpuStart;
        gl.endQuery(ext.TIME_ELAPSED_EXT); gl.flush();
        const deadline = performance.now() + 5000;
        while (!gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) {
          if (performance.now() > deadline) { gl.deleteQuery(query); return { available: true, failure: 'query timeout', samples }; }
          await new Promise(r => setTimeout(r, 10));
        }
        const disjoint = gl.getParameter(ext.GPU_DISJOINT_EXT);
        const ms = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6;
        gl.deleteQuery(query);
        if (disjoint) return { available: true, failure: 'disjoint GPU query', samples };
        attempts.push({ ms, disjoint, cpuMs });
        if (i >= 5) { samples.push(ms); cpuSubmissionMs.push(cpuMs); } else warmups.push(ms);
      }
      const raw = [...samples]; samples.sort((a, b) => a - b);
      return { available: true, raw, warmups, cpuSubmissionMs, attempts, medianMs: (samples[9] + samples[10]) / 2, p95Ms: samples[18],
        note: 'EXT_disjoint_timer_query_webgl2 actual GPU elapsed render time, headless Metal, 20 valid samples + five warmups, serialized, not display FPS' };
    });
    assert.equal(report.modes[mode].gpu.raw.length, 20);
    report.modes[mode].disposal = await page.evaluate(() => {
      const resources = new Set(), counts = new Map();
      __sample.traverse(o => {
        if (o.geometry) resources.add(o.geometry);
        for (const m of [o.material].flat().filter(Boolean)) {
          resources.add(m); for (const t of Object.values(m)) if (t?.isTexture) resources.add(t);
        }
      });
      for (const r of resources) { counts.set(r, 0); r.addEventListener('dispose', () => counts.set(r, counts.get(r) + 1)); }
      __sample.userData.dispose(); __sample.userData.dispose();
      return { resources: resources.size, exactlyOnce: [...counts.values()].every(n => n === 1),
        collision: __world.collision.triCount, children: __sample.children.length };
    });
    assert(report.modes[mode].disposal.exactlyOnce);
    assert.equal(report.modes[mode].disposal.collision, 340933);
    assert.equal(report.modes[mode].disposal.children, 0);
    assert.deepEqual(errors, []);
    report.checks.push(`${mode}: loaded, eight specimens, four exact trunks, double-disposal clean`);
    await page.close();
  }
  for (const capture of report.captures.filter(c => c.mode === 'author1')) {
    const before = report.captures.find(c => c.mode === 'native0' && c.name === capture.name);
    for (const key of ['time', 'dragon', 'quaternion', 'camera', 'lights']) assert.deepEqual(capture.metadata[key], before.metadata[key]);
  }
  report.checks.push('All eight real-game cameras, simulation times, dragon poses and lights match');
  for (const failure of ['abort', 'timeout', 'cancel']) {
    const page = await open(true, failure);
    const data = await page.evaluate(async failure => {
      __pause(true);
      while (!__world.map.group.getObjectByName('coastal-vegetation-trial')) await new Promise(r => setTimeout(r, 10));
      const group = __world.map.group.getObjectByName('coastal-vegetation-trial');
      if (failure === 'cancel') group.userData.dispose();
      await __world.collision.assetsReady; await __world.map.group.userData.vegetationReady;
      const state = structuredClone(group.userData.state);
      group.userData.dispose(); group.userData.dispose();
      return { state, collision: __world.collision.triCount, children: group.children.length };
    }, failure);
    assert.equal(data.state.status, failure === 'cancel' ? 'disposed' : 'fallback');
    assert.equal(data.collision, 340933); assert.equal(data.children, 0);
    report.modes[failure] = data; report.checks.push(`Real candidate ${failure} retains fallback and no owned collider`);
    await page.close(); save(failure);
  }
  report.status = 'PASS';
} catch (e) { report.status = 'FAIL'; report.failure = e.stack; process.exitCode = 1; }
finally { clearInterval(watchdog); save('finished'); await browser.close(); }
console.log(JSON.stringify({ status: report.status, checks: report.checks, failure: report.failure }));
