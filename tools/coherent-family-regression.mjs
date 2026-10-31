import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, appendFileSync } from 'node:fs';
import { resolve } from 'node:path';
const out = resolve(process.argv[2]); mkdirSync(out, { recursive: true });
const report = { results: [], errors: [] };
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
let last = Date.now(); const start = last;
const save = stage => {
  last = Date.now();
  writeFileSync(resolve(out, 'regression.json'), JSON.stringify(report, null, 2));
  appendFileSync(resolve(out, 'progress.jsonl'), JSON.stringify({ utc: new Date().toISOString(), stage }) + '\n');
  if (process.env.EVIDENCE_ROOT) appendFileSync(resolve(process.env.EVIDENCE_ROOT, 'progress.jsonl'),
    JSON.stringify({ utc: new Date().toISOString(), stage }) + '\n');
};
const watchdog = setInterval(() => {
  if (Date.now() - last > 480000 || Date.now() - start > 1200000) void browser.close();
}, 1000);
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  page.on('pageerror', e => report.errors.push(e.message));
  await page.goto('http://127.0.0.1:5255/?q=high');
  await page.waitForFunction('window.__ready', { timeout: 90000 });
  await page.evaluate(async () => {
    __pause(true); await __world.collision.assetsReady; await window.__renderingReadyPromise;
    if (__world.map.group.getObjectByName('coherent-family')) throw Error('Must be default OFF');
    window.familyModule = await import('/src/world/coherent-family.js');
  });
  let mode;
  await page.setRequestInterception(true);
  page.on('request', r => {
    if (r.url().includes('/asset-trial-kit23/models/tree_oak.glb')) {
      if (mode === 'failure') return void r.respond({ status: 503, body: 'controlled failure' });
      if (mode === 'decode') return void r.respond({ status: 200, body: 'not a GLB' });
      if (mode === 'timeout') return void setTimeout(() => r.continue().catch(() => {}), 16000);
    }
    void r.continue();
  });
  for (mode of ['loaded', 'repeat', 'failure', 'decode', 'cancel', 'timeout', 'context']) {
    const result = await page.evaluate(async mode => {
      const { THREE } = __three, { map, collision } = __world;
      const terrain = map.terrain, geometry = terrain.geometry, material = terrain.material;
      const positions = geometry.attributes.position.array.slice();
      const descriptors = Object.getOwnPropertyDescriptors(collision);
      const original = [];
      map.group.traverse(o => original.push({ o, visible: o.visible, count: o.count,
        matrices: o.instanceMatrix?.array.slice(), colors: o.instanceColor?.array.slice() }));
      const trial = familyModule.createCoherentFamily({ terrain }); map.group.add(trial);
      if (mode === 'cancel') trial.removeFromParent();
      await trial.userData.ready;
      const state = structuredClone(trial.userData.state), resources = new Set(), counts = new Map();
      let triangles = 0, maxNearest = 0, contacts = 0, outside = 0, selected = 0;
      const same = (a, b) => !a && !b || a?.length === b?.length && a.every((v, i) => v === b[i]);
      if (state.status === 'loaded') {
        trial.updateWorldMatrix(true, true);
        const a = new THREE.Vector3(), b = a.clone(), c = a.clone();
        trial.traverse(o => {
          if (o.geometry) resources.add(o.geometry);
          for (const m of [o.material].flat().filter(Boolean)) {
            resources.add(m); for (const t of Object.values(m)) if (t?.isTexture) resources.add(t);
          }
          if (!o.isMesh) return;
          const p = o.geometry.attributes.position, idx = o.geometry.index, n = idx?.count ?? p.count;
          for (let i = 0; i < n; i += 3) {
            a.fromBufferAttribute(p, idx ? idx.getX(i) : i).applyMatrix4(o.matrixWorld);
            b.fromBufferAttribute(p, idx ? idx.getX(i + 1) : i + 1).applyMatrix4(o.matrixWorld);
            c.fromBufferAttribute(p, idx ? idx.getX(i + 2) : i + 2).applyMatrix4(o.matrixWorld);
            if (b.clone().sub(a).cross(c.clone().sub(a)).length() >= 1e-10) triangles++;
            if (i === 0) {
              const v = a.clone().add(b).add(c).divideScalar(3);
              maxNearest = Math.max(maxNearest, collision.nearest(v, .01));
              const f = { position: v.clone(), heading: 0, pitch: 0, speed: 16, verticalSpeed: 0, targetAlt: v.y, turnRate: 0 };
              if (collision.resolve(f, 1 / 120) && f.position.distanceTo(v) > 0) contacts++;
            }
          }
        });
        for (const item of original) {
          if (item.o.count !== item.count) throw Error('Global count changed');
          if (!same(item.colors, item.o.instanceColor?.array)) throw Error('Color buffer changed');
          if (!item.matrices) {
            if (item.o.visible !== item.visible && !state.selected.some(s => s.name === 'coast-rock' &&
              s.x === item.o.position.x && s.z === item.o.position.z)) throw Error('Outside visibility changed');
            continue;
          }
          for (let i = 0; i < item.count; i++) {
            const isSelected = state.selected.some(s => s.name === item.o.name && s.index === i);
            const before = item.matrices.slice(i * 16, i * 16 + 16);
            const after = item.o.instanceMatrix.array.slice(i * 16, i * 16 + 16);
            if (isSelected) {
              if (Math.hypot(before[12] - 22, before[14] - 594) > 48) throw Error('Unbounded selection');
              selected++;
            } else { if (!same(before, after)) throw Error('Outside matrix changed'); outside++; }
          }
        }
        for (const r of resources) {
          counts.set(r, 0); r.addEventListener('dispose', () => counts.set(r, counts.get(r) + 1));
        }
      }
      if (mode === 'context') {
        const canvas = __three.renderer.domElement, ext = __three.renderer.getContext().getExtension('WEBGL_lose_context');
        const event = name => new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(Error(`Missing ${name}`)), 10000);
          canvas.addEventListener(name, () => { clearTimeout(timer); resolve(); }, { once: true });
        });
        const lost = event('webglcontextlost');
        ext.loseContext(); await lost;
        const restored = event('webglcontextrestored');
        setTimeout(() => ext.restoreContext(), 100); await restored;
      } else trial.removeFromParent();
      trial.userData.dispose(); trial.userData.dispose();
      const restored = original.every(({ o, visible, count, matrices, colors }) =>
        o.visible === visible && o.count === count && same(matrices, o.instanceMatrix?.array) && same(colors, o.instanceColor?.array)) &&
        Object.entries(descriptors).every(([k, d]) => {
          const now = Object.getOwnPropertyDescriptor(collision, k);
          return now.value === d.value && now.get === d.get && now.set === d.set;
        });
      return { mode, state, triangles, maxNearest, contacts, outside, selected, restored,
        ground: terrain.geometry === geometry && terrain.material === material && same(positions, geometry.attributes.position.array),
        disposals: [...counts.values()], after: trial.userData.state.status };
    }, mode);
    report.results.push(result); save(mode);
    assert(result.restored && result.ground, `${mode}: exact original context, collision and terrain restored`);
    assert.equal(result.after, 'disposed');
    if (['loaded', 'repeat', 'context'].includes(mode)) {
      assert.equal(result.state.status, 'loaded');
      assert.equal(result.state.registeredTriangles, result.triangles);
      assert(result.triangles > 1000 && result.maxNearest < 1e-7 && result.contacts > 0);
      assert(result.outside > 1000 && result.selected > 0);
      assert(result.disposals.length > 5 && result.disposals.every(n => n === 1));
    } else assert.equal(result.state.status, mode === 'cancel' ? 'disposed' : 'fallback');
  }
  assert.deepEqual(report.errors, []);
  report.status = 'PASS'; save('regression-complete');
  console.log('PASS 7 actual-game lifecycle modes; exact triangles, contacts, bounded selection, outside buffers and restoration');
} catch (e) { report.status = 'FAIL'; report.error = e.stack; save('regression-failed'); throw e; }
finally { clearInterval(watchdog); await browser.close(); }
