import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const hash = b => createHash('sha256').update(b).digest('hex');
const report = { viewport: [1600, 900], renderer: 'headless Chrome SwiftShader, no GPU/FPS claim',
  modes: {}, captures: [], errors: [], source: {} };
for (const p of ['src/main.js', 'src/world/map.js', 'src/world/collision.js', 'src/assettrial/courtyard35.js', 'tools/courtyard35-trial.mjs'])
  report.source[p] = hash(readFileSync(new URL(`../${p}`, import.meta.url)));
const save = stage => {
  writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2));
  appendFileSync(resolve(out, 'trace.jsonl'), JSON.stringify({ stage, utc: new Date().toISOString() }) + '\n');
  console.log(stage);
};
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
async function open(mode) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  page.on('pageerror', e => report.errors.push({ mode, error: e.message }));
  await page.setRequestInterception(true);
  page.on('request', r => {
    if (r.url().includes('/@vite/client')) return void r.respond({ status: 200,
      contentType: 'application/javascript', body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
    if (r.url().endsWith('/courtyard35/sponza.gltf')) {
      if (mode === 'abort') return void r.abort();
      if (mode === 'decode') return void r.respond({ status: 200, body: Buffer.alloc(8) });
      if (['timeout', 'cancel'].includes(mode)) {
        setTimeout(() => r.continue().catch(() => {}), 16000); return;
      }
    }
    void r.continue();
  });
  await page.setCacheEnabled(true);
  // Warm the unchanged release files before creating the high-resolution
  // SwiftShader context. Keep the production five-second gate intact.
  await page.goto('http://127.0.0.1:5268/courtyard35/ATTRIBUTION.md');
  await page.evaluate(async () => {
    const base = '/src/world/assets/namaqualand_boulder_02/';
    await Promise.all(['namaqualand_boulder_02_2k.gltf', 'namaqualand_boulder_02.bin',
      ...['diff', 'nor_gl', 'arm'].map(k => `textures/namaqualand_boulder_02_${k}_2k.jpg`)]
      .map(async path => {
        const response = await fetch(base + path); if (!response.ok) throw Error(path);
        await response.arrayBuffer();
        if (path.endsWith('.jpg')) {
          const image = new Image(); image.src = base + path; await image.decode();
        }
      }));
  });
  save(`prewarmed-release-${mode}`);
  await page.goto(`http://127.0.0.1:5268/src/assettrial/courtyard35.html?q=high${mode === 'baseline' ? '&courtyard=0' : ''}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  if (mode !== 'baseline') await page.waitForFunction('!!window.__world.map.group.userData.courtyard35Ready', { timeout: 30000 });
  await page.evaluate(async mode => {
    __pause(true);
    await __world.collision.assetsReady;
    if (mode === 'cancel') {
      while (!__world.map.group.getObjectByName('courtyard35-sponza')) await new Promise(r => setTimeout(r, 10));
      __world.map.group.getObjectByName('courtyard35-sponza').removeFromParent();
    }
    await __world.map.group.userData.courtyard35Ready;
  }, mode);
  return page;
}
async function snapshot(page) {
  return page.evaluate(() => {
    const g = __world.map.group.getObjectByName('courtyard35-sponza');
    const arrays = [], resources = new Set();
    __world.map.group.traverse(o => {
      if (o.isInstancedMesh) arrays.push([o.name, o.count, Array.from(o.instanceMatrix.array), o.visible]);
    });
    let renderedTriangles = 0, solidTriangles = 0, samples = 0, maxDistance = -Infinity;
    const { THREE } = __three, a = new THREE.Vector3(), b = a.clone(), c = a.clone();
    g?.updateWorldMatrix(true, true);
    g?.traverse(o => {
      if (!o.isMesh) return;
      const p = o.geometry.attributes.position, idx = o.geometry.index, n = idx?.count ?? p.count;
      renderedTriangles += n / 3;
      for (let i = 0; i < n; i += 3) {
        a.fromBufferAttribute(p, idx ? idx.getX(i) : i).applyMatrix4(o.matrixWorld);
        b.fromBufferAttribute(p, idx ? idx.getX(i + 1) : i + 1).applyMatrix4(o.matrixWorld);
        c.fromBufferAttribute(p, idx ? idx.getX(i + 2) : i + 2).applyMatrix4(o.matrixWorld);
        if (b.sub(a).cross(c.sub(a)).length() >= 1e-10) {
          solidTriangles++;
          if (i % 303 === 0) { samples++; maxDistance = Math.max(maxDistance, __world.collision.nearest(a, .01)); }
        }
      }
      for (const m of [o.material].flat()) for (const v of Object.values(m)) if (v?.isTexture) resources.add(v.uuid);
    });
    return { status: g?.userData.state.status ?? 'off', state: g?.userData.state,
      visible: g?.visible ?? false, renderedTriangles, solidTriangles, samples, maxDistance,
      textures: resources.size, collision: __world.collision.triCount,
      release: arrays, terrain: Array.from(__world.map.terrain.geometry.attributes.position.array),
      coast: __world.map.coast.state };
  }).then(info => ({ ...info, release: hash(JSON.stringify(info.release)), terrain: hash(JSON.stringify(info.terrain)) }));
}
async function disposeCheck(page, context = false) {
  return page.evaluate(async context => {
    const g = __world.map.group.getObjectByName('courtyard35-sponza'), resources = new Set();
    g.traverse(o => {
      if (o.geometry) resources.add(o.geometry);
      for (const m of [o.material].flat().filter(Boolean)) {
        resources.add(m); for (const t of Object.values(m)) if (t?.isTexture) resources.add(t);
      }
    });
    const counts = new Map([...resources].map(r => [r, 0]));
    for (const r of resources) r.addEventListener('dispose', () => counts.set(r, counts.get(r) + 1));
    if (context) {
      const { renderer } = __three, ext = renderer.getContext().getExtension('WEBGL_lose_context');
      const lost = new Promise(r => renderer.domElement.addEventListener('webglcontextlost', r, { once: true }));
      ext.loseContext(); await lost;
      const restored = new Promise(r => renderer.domElement.addEventListener('webglcontextrestored', r, { once: true }));
      setTimeout(() => ext.restoreContext(), 100); await restored;
    } else g.removeFromParent();
    g.userData.dispose();
    return { status: g.userData.state.status, visible: g.visible, counts: [...counts.values()],
      collision: __world.collision.triCount, creditRemoved: !document.body.textContent.includes('Scene trial:') };
  }, context);
}
try {
  save('started');
  for (const mode of ['baseline', 'candidate', 'abort', 'decode', 'timeout', 'cancel', 'context']) {
    const page = await open(mode), info = report.modes[mode] = await snapshot(page);
    assert.equal(info.coast.status, 'loaded');
    if (mode === 'baseline') assert.equal(info.status, 'off');
    else {
      assert.equal(info.release, report.modes.baseline.release);
      assert.equal(info.terrain, report.modes.baseline.terrain);
      if (['candidate', 'context'].includes(mode)) {
        assert.equal(info.status, 'loaded');
        assert.equal(info.state.collisionTriangles, info.solidTriangles);
        assert(info.textures >= 24 && info.samples > 100 && info.maxDistance < 1e-7);
      } else {
        assert.equal(info.collision, report.modes.baseline.collision);
        assert.equal(info.visible, false);
        if (mode !== 'cancel') assert.equal(info.status, 'fallback');
        else assert.equal(await page.evaluate(() => __world.map.group.userData.courtyard35Ready.then(s => s.status)), 'disposed');
      }
    }
    save(`loaded-${mode}`);
    if (['baseline', 'candidate'].includes(mode)) {
      const floor = await page.evaluate(() => {
        let floor = -Infinity;
        for (let x = -460; x <= -390; x += 2.5) for (let z = 365; z <= 435; z += 2.5) floor = Math.max(floor, __ground(x, z));
        return floor + .03;
      });
      await page.evaluate(floor => { __setTime(.2); __teleport(-425, floor + 38, 400, Math.PI / 2); }, floor);
      for (const [i, name, pos, target] of [
        [0, 'whole', [-470, floor + 95, 465], [-425, floor + 8, 400]],
        [1, 'atrium', [-445, floor + 10, 400], [-415, floor + 8, 400]],
        [2, 'hero', null, null],
        [3, 'head', null, null],
        ...Array.from({ length: 5 }, (_, i) => [i + 4, `flight-${i}`, null, null]),
      ]) {
        const state = await page.evaluate(({ name, pos, target }) => {
          if (name === 'flight-0') __key('shift', true);
          if (name.startsWith('flight-')) { __pause(false); __advanceFrame(.1); __pause(true); }
          __cam(pos, target);
          if (name === 'hero' || name.startsWith('flight-')) __view('hero2', 26, 35);
          if (name === 'head') __view('fh3', 4.5, 35);
          const { renderer, camera, scene } = __three; renderer.render(scene, camera);
          return { time: __setTime(0), dragon: __dragon.state.position.toArray(),
            quaternion: __dragon.instance.group.quaternion.toArray(), controls: { ...__dragon.instance.flight.controls },
            camera: [camera.position.toArray(), camera.quaternion.toArray(), camera.fov],
            lights: scene.children.filter(o => o.isLight).map(l => [l.type, l.color.getHexString(), l.intensity, l.position.toArray()]),
            cost: __stats() };
        }, { name, pos, target });
        const { cost, ...matched } = state, stateSHA256 = hash(JSON.stringify(matched));
        if (mode === 'candidate') assert.equal(stateSHA256, report.captures.find(c => c.mode === 'baseline' && c.name === name).stateSHA256);
        const path = resolve(out, `${mode}-${String(i).padStart(2, '0')}-${name}.png`);
        await page.screenshot({ path });
        report.captures.push({ mode, name, state, stateSHA256, path, sha256: hash(readFileSync(path)) });
        save(`${mode}-${name}`);
      }
    }
    if (['candidate', 'context'].includes(mode)) {
      info.disposal = await disposeCheck(page, mode === 'context');
      assert(info.disposal.counts.length > 20 && info.disposal.counts.every(n => n === 1));
      assert.equal(info.disposal.collision, report.modes.baseline.collision);
      assert(info.disposal.creditRemoved && !info.disposal.visible);
    }
    await page.close(); save(`complete-${mode}`);
  }
  assert.deepEqual(report.errors, []);
  report.status = 'PASS'; save('complete');
} catch (e) { report.status = 'FAIL'; report.error = e.stack; save('failed'); throw e; }
finally { await browser.close(); }
