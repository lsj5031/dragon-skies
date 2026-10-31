import puppeteer from 'puppeteer-core';
import { mkdirSync, writeFileSync, readFileSync, appendFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
// Native0 and author1 remain unmodified references. This reruns their real game evidence.
const coverageTrial = process.env.ALPHA_COVERAGE_TRIAL === '1';
const compositeTrial = process.env.ALPHA_COMPOSITE_TRIAL === '1';
const origin = compositeTrial ? 'http://127.0.0.1:5228' : coverageTrial ? 'http://127.0.0.1:5226' : 'http://127.0.0.1:5224';
const reference = coverageTrial ? 'author-material' : 'author1';
const report = { viewport: [1600, 900], checks: [], captures: [], modes: {}, timing: 'gpu fields: actual EXT_disjoint_timer_query_webgl2 elapsed time. submission fields: CPU + GL submission only. Neither is display FPS or sustained performance.' };
report.sourceSHA256 = Object.fromEntries([
  'src/world/coastal-vegetation.js', 'src/main.js',
  'src/world/assets/jacaranda_tree_author_material/jacaranda_tree_leaves_alpha_1k.png',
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
async function open(mode, failure) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  await page.setRequestInterception(true);
  page.on('request', r => {
    if (r.url().includes('/@vite/client')) return r.respond({ status: 200, contentType: 'application/javascript',
      body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
    if (failure && r.url().includes('/jacaranda_tree_leaves_alpha_1k.png')) {
      if (failure === 'abort') return r.abort();
      setTimeout(() => r.continue().catch(() => {}), 6000);
      return;
    }
    return r.continue();
  });
  // Negative control reproduces the missing replacement in the real game.
  const lod = mode.startsWith('coverage') || mode.startsWith('author-material') ? (process.env.ALPHA_MISSING_CONTROL === '1' ? 'author1' : 'author-material') : mode.startsWith('author1') ? 'author1' : 'native0';
  const aa = mode.startsWith('coverage') && process.env.COVERAGE_MISSING_CONTROL !== '1' ? '&jacarandaAA=coverage' : '';
  const composite = mode.startsWith('coverage-opaque') && process.env.COMPOSITE_MISSING_CONTROL !== '1' ? '&jacarandaComposite=opaque-context' : '';
  await page.goto(`${origin}/?q=high&vegetation=mature&canopy=jacaranda&jacarandaLOD=${lod}${aa}${composite}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { timeout: 90000, polling: 100 });
  return page;
}
try {
  for (const mode of (compositeTrial ? ['author-material', 'coverage', 'coverage-opaque', 'author-material-repeat', 'coverage-repeat', 'coverage-opaque-repeat', 'author-material-final', 'coverage-final', 'coverage-opaque-final'] : coverageTrial ? ['author-material', 'coverage', 'author-material-repeat', 'coverage-repeat', 'author-material-final', 'coverage-final'] : process.env.ALPHA_MISSING_CONTROL === '1' ? ['author1', 'author-material'] : ['native0', 'author1', 'author-material', 'author1-repeat', 'author-material-repeat', 'author1-final'])) {
    const candidate = coverageTrial ? mode.startsWith('coverage') : mode.startsWith('author-material');
    const page = await open(mode);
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
        gpuRenderer: gl.getParameter(gl.RENDERER), textureMemory: renderer.info.memory,
        rendererAA: { revision: THREE.REVISION, attributes: gl.getContextAttributes(),
          samples: gl.getParameter(gl.SAMPLES), sampleBuffers: gl.getParameter(gl.SAMPLE_BUFFERS),
          maxSamples: gl.getParameter(gl.MAX_SAMPLES) } };
    });
    assert.equal(report.modes[mode].state.status, 'loaded');
    if (compositeTrial) assert.equal(report.modes[mode].rendererAA.attributes.alpha, !mode.startsWith('coverage-opaque'), 'Opaque context selector must affect the actual context');
    assert.equal(report.modes[mode].specimens.length, 8);
    assert.equal(report.modes[mode].exact.length, 4);
    for (const exact of report.modes[mode].exact) assert(exact.maxError < 1e-5);
    const materialEvidence = await page.evaluate(() => {
      const leaves = [];
      __sample.children[0].traverse(o => {
        if (o.material?.name !== 'jacaranda_tree_leaves') return;
        const m = o.material;
        let mask = null;
        if (m.alphaMap) {
          const canvas = document.createElement('canvas');
          canvas.width = m.alphaMap.image.width; canvas.height = m.alphaMap.image.height;
          const ctx = canvas.getContext('2d'); ctx.drawImage(m.alphaMap.image, 0, 0);
          const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          let zero = 0, full = 0, partial = 0;
          for (let i = 1; i < data.length; i += 4) {
            if (data[i] === 0) zero++; else if (data[i] === 255) full++; else partial++;
          }
          mask = { width: canvas.width, height: canvas.height, zero, full, partial,
            flipY: m.alphaMap.flipY, colorSpace: m.alphaMap.colorSpace };
        }
        leaves.push({ alphaHash: m.alphaHash, alphaToCoverage: m.alphaToCoverage, alphaTest: m.alphaTest, transparent: m.transparent, mask });
      });
      return leaves;
    });
    report.modes[mode].materials = materialEvidence;
    if (candidate) {
      assert(materialEvidence.every(m => (coverageTrial ? !m.alphaHash && m.alphaToCoverage : m.alphaHash) && !m.transparent && m.alphaTest === 0 &&
        m.mask?.zero > 0 && m.mask.full > 0 && m.mask.partial > 0 && m.mask.flipY === false && m.mask.colorSpace === ''));
      if (coverageTrial) assert(report.modes[mode].rendererAA.samples > 1, 'Coverage needs actual multisampling');
      assert.equal(report.modes[mode].collision, report.modes[reference].collision);
      assert.deepEqual(report.modes[mode].state.placements, report.modes[reference].state.placements);
      const geometryOnly = specimens => specimens.map(s => ({...s, meshes: s.meshes.map(({alphaTest, transparent, ...m}) => m)}));
      assert.deepEqual(geometryOnly(report.modes[mode].specimens), geometryOnly(report.modes[reference].specimens));
      report.checks.push(`${mode}: original nonuniform alpha decoded, maintained ${coverageTrial ? 'coverage' : 'hash'} without CLIP, full geometry/placements/collider parity`);
    } else if (coverageTrial) assert(materialEvidence.every(m => m.mask && m.alphaHash && !m.alphaToCoverage && !m.transparent));
    else assert(materialEvidence.every(m => !m.mask && !m.alphaHash && m.transparent));
    report.modes[mode].foliage = await page.evaluate(async () => {
      const { createCollision } = await import('/src/world/collision.js');
      const trunks = [];
      __sample.traverse(o => {
        if (['fir_tree_01_trunk_c', 'jacaranda_tree_trunk'].includes(o.material?.name)) trunks.push(o);
      });
      const owned = createCollision({ sources: trunks }), points = [];
      const v = new __three.THREE.Vector3();
      __sample.children[0].traverse(o => {
        if (!['jacaranda_tree_leaves', 'jacaranda_tree_branches'].includes(o.material?.name)) return;
        const p = o.geometry.attributes.position;
        for (let i = 0; i < p.count && points.filter(x => x.material === o.material.name).length < 20; i += 997) {
          v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
          if (v.y - __ground(v.x, v.z) < 8 || owned.nearest(v, .01) >= 0) continue;
          points.push({ material: o.material.name, point: v.toArray(), distance: __world.collision.nearest(v, .01) });
        }
      });
      return { exactTrunkTriangles: owned.triCount, registeredTriangles: __sample.userData.state.collision.triangles, points };
    });
    const foliage = report.modes[mode].foliage;
    assert.equal(foliage.exactTrunkTriangles, foliage.registeredTriangles);
    for (const material of ['jacaranda_tree_leaves', 'jacaranda_tree_branches']) {
      assert(foliage.points.filter(p => p.material === material).length > 0);
    }
    assert(foliage.points.every(p => p.distance < 0), 'Actual branch/foliage surface points remain passable');
    save(`material-${mode}`);
    save(`loaded-${mode}`);
    for (const [name, pos, target] of [
      ['whole', [13, 29, 632], [26, 18.97741248135747, 588]],
      ['coast', [0, 41, 654], [30, 17, 584]],
      ['backlit', [40, 29, 544], [26, 18.97741248135747, 588]],
      ['wide', [2, 31, 632], [26, 19, 588]],
      ...(coverageTrial ? [
        ['whole-held', [13, 29, 632], [26, 18.97741248135747, 588]],
        ...Array.from({ length: 4 }, (_, i) => [`crown-motion-${i}`, [13 + i * .25, 29, 632], [26, 18.97741248135747, 588]]),
      ] : []),
      ...Array.from({ length: 4 }, (_, i) => [`flight-${i}`, [70, 44, 657], [40, 20, 602]]),
    ]) {
      const metadata = await page.evaluate(({ name, pos, target, compositeTrial }) => {
        if (name === 'flight-0') __key('shift', true);
        else if (name.startsWith('flight-')) { __pause(false); __advanceFrame(.1); __pause(true); }
        __cam(pos, target);
        const { renderer, scene, camera } = __three;
        renderer.info.autoReset = false; renderer.info.reset(); renderer.render(scene, camera);
        const costs = { ...renderer.info.render }; renderer.info.autoReset = true;
        let framebuffer = null;
        if (compositeTrial && name === 'whole') {
          const gl = renderer.getContext(), pixels = new Uint8Array(1600 * 900 * 4);
          gl.readPixels(0, 0, 1600, 900, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
          const alphaHistogram = Array(256).fill(0);
          for (let i = 3; i < pixels.length; i += 4) alphaHistogram[pixels[i]]++;
          framebuffer = { alphaHistogram, clearAlpha: renderer.getClearAlpha(), background: scene.background };
        }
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
          costs, framebuffer, submission: samples.length ? { count: 30, medianMs: samples[15], p95Ms: samples[28] } : null };
      }, { name, pos, target, compositeTrial });
      const path = resolve(out, `${mode}-${name}.png`);
      metadata.cameraSHA256 = createHash('sha256').update(JSON.stringify({
        camera: metadata.camera, time: metadata.time, dragon: metadata.dragon,
        quaternion: metadata.quaternion, lights: metadata.lights, viewport: [1600, 900],
      })).digest('hex');
      await page.screenshot({ path });
      report.captures.push({ mode, name, metadata, path, sha256: createHash('sha256').update(readFileSync(path)).digest('hex') });
      save(`${mode}-${name}`);
    }
    await page.evaluate(() => { __setTime(4.5); __pause(true); __teleport(42, __ground(42, 614) + 12, 614, Math.PI); });
    report.modes[mode].gpu = await page.evaluate(async () => {
      __cam([13, 29, 632], [26, 18.97741248135747, 588]);
      const { renderer, scene, camera } = __three, gl = renderer.getContext();
      const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
      if (!ext) return { available: false };
      const samples = [], warmups = [], cpuSubmissionMs = [], attempts = [];
      for (let i = 0; samples.length < 20 && i < 45; i++) {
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
        if (disjoint) { attempts.push({ ms, disjoint, cpuMs }); continue; }
        attempts.push({ ms, disjoint, cpuMs, intervalStartMs: cpuStart, intervalEndMs: performance.now() });
        if (warmups.length >= 5) { samples.push(ms); cpuSubmissionMs.push(cpuMs); } else warmups.push(ms);
      }
      const raw = [...samples]; samples.sort((a, b) => a - b);
      return { available: true, raw, warmups, cpuSubmissionMs, attempts, medianMs: (samples[9] + samples[10]) / 2, p95Ms: samples[18],
        note: 'EXT_disjoint_timer_query_webgl2 actual GPU elapsed render time, headless Metal, 20 valid samples + five warmups, serialized, not display FPS' };
    });
    assert.equal(report.modes[mode].gpu.raw.length, 20);
    assert.equal(report.modes[mode].gpu.warmups.length, 5);
    report.modes[mode].gpu.cameraSHA256 = await page.evaluate(async () => { const c=__three.camera; return JSON.stringify({camera:[c.position.toArray(),c.quaternion.toArray(),c.fov],time:__setTime(0),dragon:__dragon.state.position.toArray(),viewport:[1600,900]}); });
    report.modes[mode].gpu.cameraSHA256 = createHash('sha256').update(report.modes[mode].gpu.cameraSHA256).digest('hex');
    save(`gpu-${mode}`); console.log(mode, report.modes[mode].gpu.medianMs);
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
  for (const capture of report.captures.filter(c => c.mode === (coverageTrial ? 'coverage' : 'author-material'))) {
    const before = report.captures.find(c => c.mode === reference && c.name === capture.name);
    for (const key of ['time', 'dragon', 'quaternion', 'camera', 'lights']) assert.deepEqual(capture.metadata[key], before.metadata[key]);
  }
  report.checks.push('All real-game cameras, simulation times, dragon poses and lights match');
  for (const failure of ['abort', 'timeout', 'cancel']) {
    const page = await open(compositeTrial ? 'coverage-opaque' : coverageTrial ? 'coverage' : 'author-material', failure);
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
    if (failure === 'timeout') assert.match(data.state.error, /timed out after 5000ms/);
    assert.equal(data.collision, 340933); assert.equal(data.children, 0);
    report.modes[failure] = data; report.checks.push(`Real candidate ${failure} retains fallback and no owned collider`);
    await page.close(); save(failure);
  }
  assert.equal(new Set(Object.values(report.modes).filter(m => m.gpu).map(m => m.gpu.cameraSHA256)).size, 1);
  report.status = 'PASS';
} catch (e) { report.status = 'FAIL'; report.failure = e.stack; process.exitCode = 1; }
finally { clearInterval(watchdog); save('finished'); await browser.close(); }
console.log(JSON.stringify({ status: report.status, checks: report.checks, failure: report.failure }));
