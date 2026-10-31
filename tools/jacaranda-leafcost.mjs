import puppeteer from 'puppeteer-core';
import { mkdirSync, writeFileSync, appendFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const report = { viewport: [1600, 900], modes: {}, captures: [], checks: [] };
const hash = x => createHash('sha256').update(x).digest('hex');
report.sourceSHA256 = Object.fromEntries([
  'src/world/coastal-vegetation.js', 'src/main.js',
  'src/world/assets/jacaranda_tree/jacaranda_tree_1k.gltf',
  'src/world/assets/jacaranda_tree/jacaranda_tree.bin',
  'src/world/assets/jacaranda_tree_author_lod1/jacaranda_tree_author_lod1.gltf',
  'src/world/assets/jacaranda_tree_author_lod1/jacaranda_tree_author_lod1.bin',
].map(p => [p, hash(readFileSync(new URL(`../${p}`, import.meta.url)))]));
let lastProgress = Date.now();
const started = lastProgress;
function save(stage) {
  lastProgress = Date.now();
  appendFileSync(resolve(out, 'progress.jsonl'), JSON.stringify({ utc: new Date().toISOString(), stage }) + '\n');
  writeFileSync(resolve(out, 'ablation.json'), JSON.stringify(report, null, 2) + '\n');
}
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'], protocolTimeout: 120000,
});
const watchdog = setInterval(() => {
  if (Date.now() - lastProgress > 480000 || Date.now() - started > 1200000) {
    report.status = 'FAIL'; report.failure = '8-minute stale / 20-minute total watchdog';
    save('watchdog'); void browser.close().finally(() => process.exit(1));
  }
}, 1000);
try {
  for (const mode of ['author1', 'no-leaves', 'no-branches', 'no-trunk', 'leaf-single-pass', 'leaf-opaque', 'author1-repeat']) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
    await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
    await page.setRequestInterception(true);
    page.on('request', r => r.url().includes('/@vite/client') ? r.respond({ status: 200, contentType: 'application/javascript',
      body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' }) : r.continue());
    await page.goto('http://127.0.0.1:5221/?q=high&vegetation=mature&canopy=jacaranda&jacarandaLOD=author1', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction('window.__ready', { timeout: 90000, polling: 100 });
    report.modes[mode] = await page.evaluate(async mode => {
      __pause(true); await __world.collision.assetsReady; await __world.map.group.userData.vegetationReady;
      __setTime(4.5); __pause(true); __teleport(42, __ground(42, 614) + 12, 614, Math.PI);
      const { renderer, scene, camera, THREE } = __three;
      const sample = __world.map.group.getObjectByName('coastal-vegetation-trial');
      window.__sample = sample;
      const tree = sample.children[0], b = new THREE.Box3().setFromObject(tree), materials = [];
      tree.traverse(m => {
        if (!m.isMesh) return;
        const mat = m.material, color = m.geometry.attributes.color;
        let alphaMin = 1, alphaMax = 0, nonOpaque = 0;
        if (color?.itemSize === 4) for (let i = 0; i < color.count; i++) {
          const a = color.getW(i); alphaMin = Math.min(alphaMin, a); alphaMax = Math.max(alphaMax, a); if (a !== 1) nonOpaque++;
        }
        materials.push({ name: mat.name, transparent: mat.transparent, opacity: mat.opacity, alphaTest: mat.alphaTest,
          alphaMap: !!mat.alphaMap, side: mat.side, forceSinglePass: mat.forceSinglePass,
          vertexColors: mat.vertexColors, vertexAlpha: { size: color?.itemSize, alphaMin, alphaMax, nonOpaque },
          map: mat.map && { src: mat.map.source.data.src, width: mat.map.image.width, height: mat.map.image.height,
            format: mat.map.format, mipmaps: mat.map.generateMipmaps, minFilter: mat.map.minFilter },
          triangles: (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3 });
        if (mode === 'no-leaves' && mat.name.endsWith('_leaves')) m.visible = false;
        if (mode === 'no-branches' && mat.name.endsWith('_branches')) m.visible = false;
        if (mode === 'no-trunk' && mat.name.endsWith('_trunk')) m.visible = false;
        if (mat.name.endsWith('_leaves')) {
          if (mode === 'leaf-single-pass') mat.forceSinglePass = true;
          if (mode === 'leaf-opaque') { mat.transparent = false; mat.needsUpdate = true; }
        }
      });
      __cam([13, 29, 632], [26, (b.min.y + b.max.y) / 2, 588]);
      const gl = renderer.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
      if (!ext) throw Error('GPU elapsed timer unavailable');
      const raw = [], warmups = [], cpu = [], attempts = [];
      for (let i = 0; raw.length < 20 && i < 45; i++) {
        const q = gl.createQuery();
        gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
        const start = performance.now(); renderer.render(scene, camera);
        const submissionMs = performance.now() - start;
        gl.endQuery(ext.TIME_ELAPSED_EXT); gl.flush();
        const deadline = performance.now() + 5000;
        while (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) {
          if (performance.now() > deadline) throw Error('GPU query timeout');
          await new Promise(r => setTimeout(r, 10));
        }
        const disjoint = gl.getParameter(ext.GPU_DISJOINT_EXT), ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
        gl.deleteQuery(q); attempts.push({ ms, disjoint, submissionMs });
        if (disjoint) continue;
        if (warmups.length < 5) warmups.push(ms); else { raw.push(ms); cpu.push(submissionMs); }
      }
      const sorted = [...raw].sort((a, b) => a - b);
      return { materials, bounds: [b.min.toArray(), b.max.toArray()], state: structuredClone(sample.userData.state),
        camera: [camera.position.toArray(), camera.quaternion.toArray(), camera.fov], time: __setTime(0),
        dragon: __dragon.state.position.toArray(), shadow: { enabled: renderer.shadowMap.enabled, type: renderer.shadowMap.type },
        gpu: { raw, warmups, attempts, medianMs: (sorted[9] + sorted[10]) / 2 }, cpuSubmissionMs: cpu,
        costs: { ...renderer.info.render }, gpuRenderer: gl.getParameter(gl.RENDERER) };
    }, mode);
    const data = report.modes[mode];
    assert.equal(data.gpu.raw.length, 20);
    data.cameraSHA256 = hash(JSON.stringify({ camera: data.camera, time: data.time, dragon: data.dragon, viewport: report.viewport }));
    const path = resolve(out, `diagnostic-${mode}.png`);
    await page.screenshot({ path });
    report.captures.push({ mode, path, sha256: hash(readFileSync(path)), diagnosticOnly: mode !== 'author1' && mode !== 'author1-repeat' });
    save(mode); console.log(mode, data.gpu.medianMs);
    await page.close();
  }
  assert.equal(new Set(Object.values(report.modes).map(m => m.cameraSHA256)).size, 1);
  report.status = 'PASS'; report.checks.push('Serialized GPU queries; 20 non-disjoint samples plus five warmups per mode; matched camera/time/state');
} catch (e) { report.status = 'FAIL'; report.failure = e.stack; process.exitCode = 1; }
finally { clearInterval(watchdog); save('ablation-finished'); await browser.close(); }
