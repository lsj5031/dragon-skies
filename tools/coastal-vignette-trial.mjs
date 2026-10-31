import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const hash = value => createHash('sha256').update(value).digest('hex');
const sourcePaths = ['src/world/map.js', 'src/world/coastal-vegetation.js',
  'src/world/coastal-vignette.js', 'src/world/ground-material-blend.js', 'tools/coastal-vignette-trial.mjs'];
const report = { viewport: [1600, 900], mutation: process.env.VIGNETTE_MUTATION ?? null, modes: {}, captures: [], errors: [],
  sourceSHA256: Object.fromEntries(sourcePaths.map(p => [p, hash(readFileSync(new URL(`../${p}`, import.meta.url)))])) };
const start = Date.now(); let last = start;
const save = stage => {
  last = Date.now();
  appendFileSync(resolve(out, 'progress.jsonl'), JSON.stringify({ utc: new Date().toISOString(), stage }) + '\n');
  writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
};
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'],
});
const watchdog = setInterval(() => {
  if (Date.now() - last > 480000 || Date.now() - start > 1200000) {
    save('watchdog'); void browser.close().finally(() => process.exit(1));
  }
}, 1000);
async function open(mode) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  page.on('pageerror', error => report.errors.push({ mode, error: error.message }));
  await page.setRequestInterception(true);
  page.on('request', async r => {
    if (r.url().includes('/@vite/client')) return r.respond({ status: 200, contentType: 'application/javascript',
      body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
    if (process.env.VIGNETTE_MUTATION === 'clear-forest' && r.url().includes('/src/world/coastal-vegetation.js')) {
      const body = await (await fetch(r.url())).text();
      assert(body.includes('if (!vignette) map.group.traverse'));
      return r.respond({ status: 200, contentType: 'application/javascript',
        body: body.replace('if (!vignette) map.group.traverse', 'map.group.traverse') });
    }
    const tree = r.url().includes('jacaranda_tree_author_lod1.bin');
    const grass = r.url().includes('/grass001/') && r.url().endsWith('.jpg');
    if ((mode === 'tree-abort' && tree) || (mode === 'grass-abort' && grass)) return r.abort();
    if (mode === 'tree-decode' && tree) return r.respond({ status: 200, body: Buffer.alloc(8) });
    if (['timeout', 'cancel'].includes(mode) && tree) {
      setTimeout(() => r.continue().catch(() => {}), 6500); return;
    }
    return r.continue();
  });
  await page.goto(`http://127.0.0.1:5237/?q=high${mode === 'baseline' ? '' : '&composition=grass-jacaranda'}`,
    { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  await page.evaluate(async mode => {
    __pause(true);
    if (mode === 'cancel') {
      while (!__world.map.group.getObjectByName('coastal-vignette-trial')) await new Promise(r => setTimeout(r, 10));
      const g = __world.map.group.getObjectByName('coastal-vignette-trial');
      g.removeFromParent();
    }
    await __world.collision.assetsReady;
    await __world.map.group.userData.compositionReady;
    __setTime(4.5); __pause(true);
    __teleport(42, __ground(42, 614) + 12, 614, Math.PI);
  }, mode);
  return page;
}
const snapshot = page => page.evaluate(() => {
  const bytes = a => Array.from(new Uint8Array(a.array.buffer, a.array.byteOffset, a.array.byteLength));
  const forest = [];
  __world.map.group.traverse(o => {
    if (o.isInstancedMesh && o.name === 'forest') forest.push({
      count: o.count, matrix: bytes(o.instanceMatrix), color: bytes(o.instanceColor), visible: o.visible,
    });
  });
  const v = __world.map.group.getObjectByName('coastal-vignette-trial');
  return { forest, collision: __world.collision.triCount, coast: __world.map.coast.state,
    terrain: bytes(__world.map.terrain.geometry.attributes.position),
    status: v?.userData.state.status ?? 'off', tree: v?.userData.tree.userData.state,
    ground: v?.userData.ground?.state };
});
function compact(info) {
  info.terrain = hash(Buffer.from(info.terrain));
  info.forest = info.forest.map(f => ({ ...f, matrix: hash(Buffer.from(f.matrix)), color: hash(Buffer.from(f.color)) }));
  return info;
}
try {
  for (const mode of ['baseline', 'candidate']) {
    const page = await open(mode);
    const info = report.modes[mode] = compact(await snapshot(page));
    assert.equal(info.status, mode === 'baseline' ? 'off' : 'loaded');
    if (mode === 'candidate') {
      assert.equal(info.tree.placements.length, 1);
      assert.equal(info.tree.placements[0].scale, 1);
      assert.deepEqual(info.forest, report.modes.baseline.forest, 'release forest unchanged');
      assert.equal(info.tree.exclusions, undefined);
      assert.deepEqual(info.coast, report.modes.baseline.coast, 'release coast unchanged');
      assert.equal(info.terrain, report.modes.baseline.terrain);
      assert(info.collision > report.modes.baseline.collision);
      info.trunkProof = await page.evaluate(() => {
        const { tree } = __world.map.group.getObjectByName('coastal-vignette-trial').userData;
        const { THREE } = __three, v = new THREE.Vector3();
        tree.updateWorldMatrix(true, true);
        let samples = 0, maxDistance = 0;
        tree.traverse(o => {
          if (o.material?.name !== 'jacaranda_tree_trunk') return;
          const p = o.geometry.attributes.position;
          for (let i = 0; i < p.count; i += 37) {
            v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
            const d = __world.collision.nearest(v, .01);
            if (d < 0) throw new Error('Missing rendered solid trunk vertex');
            maxDistance = Math.max(maxDistance, d); samples++;
          }
        });
        return { samples, maxDistance };
      });
      assert(info.trunkProof.samples > 100 && info.trunkProof.maxDistance < 1e-7);
    }
    save(`loaded-${mode}`);
    for (const [name, pos, target] of [
      ['whole', [13,29,632], [26,18.97741248135747,588]],
      ['coast', [0,41,654], [30,17,584]],
      ['treebase', [11,17,611], [26,10,588]],
      ...Array.from({ length: 4 }, (_, i) => [`flight-${i}`, [70,44,657], [40,20,602]]),
    ]) {
      const state = await page.evaluate(({ name, pos, target }) => {
        if (name === 'flight-0') __key('shift', true);
        else if (name.startsWith('flight-')) { __pause(false); __advanceFrame(.1); __pause(true); }
        __cam(pos, target);
        const { renderer, camera, scene } = __three;
        renderer.render(scene, camera);
        return { time: __setTime(0), dragon: __dragon.state.position.toArray(),
          quaternion: __dragon.instance.group.quaternion.toArray(),
          camera: [camera.position.toArray(), camera.quaternion.toArray(), camera.fov],
          lights: scene.children.filter(o => o.isLight).map(l => [l.type,l.color.getHexString(),l.intensity,l.position.toArray()]) };
      }, { name, pos, target });
      const stateSHA256 = hash(JSON.stringify(state));
      if (mode === 'candidate') assert.equal(stateSHA256,
        report.captures.find(c => c.mode === 'baseline' && c.name === name).stateSHA256);
      const path = resolve(out, `${mode}-${name}.png`);
      await page.screenshot({ path });
      report.captures.push({ mode, name, path, state, stateSHA256, sha256: hash(readFileSync(path)) });
      save(`${mode}-${name}`);
    }
    if (mode === 'candidate') {
      info.disposal = await page.evaluate(() => {
        const g = __world.map.group.getObjectByName('coastal-vignette-trial');
        const { tree, ground } = g.userData, resources = new Set();
        tree.traverse(o => {
          if (o.geometry) resources.add(o.geometry);
          for (const m of [o.material].flat().filter(Boolean)) {
            resources.add(m);
            for (const t of Object.values(m)) if (t?.isTexture) resources.add(t);
          }
        });
        resources.add(__world.map.terrain.material);
        for (const u of Object.values(__world.map.terrain.material.userData.groundBlend)) if (u.value?.isTexture) resources.add(u.value);
        const counts = new Map([...resources].map(r => [r, 0]));
        for (const r of resources) r.addEventListener('dispose', () => counts.set(r, counts.get(r) + 1));
        g.userData.dispose(); g.userData.dispose();
        return { counts: [...counts.values()], status: g.userData.state.status,
          ground: ground.state.status, collision: __world.collision.triCount };
      });
      assert(info.disposal.counts.every(n => n === 1));
      assert.equal(info.disposal.collision, report.modes.baseline.collision);
      assert.deepEqual(compact(await snapshot(page)).forest, report.modes.baseline.forest);
      info.contextRestoration = await page.evaluate(async () => {
        const { createCoastalVignette } = await import('/src/world/coastal-vignette.js');
        const { map, collision } = __world, { renderer, scene, camera } = __three;
        const original = map.terrain.material, before = collision.triCount;
        const fresh = createCoastalVignette({ heightAt: map.heightAt, terrain: map.terrain });
        map.group.add(fresh); await fresh.userData.ready;
        if (fresh.userData.state.status !== 'loaded') throw Error('Explicit reload failed');
        renderer.render(scene, camera);
        const canvas = renderer.domElement;
        const extension = renderer.getContext().getExtension('WEBGL_lose_context');
        if (!extension) throw Error('Context loss unavailable');
        const event = name => new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(Error(name + ' timed out')), 5000);
          canvas.addEventListener(name, () => { clearTimeout(timer); resolve(); }, { once: true });
        });
        const lost = event('webglcontextlost'); extension.loseContext(); await lost;
        const restored = event('webglcontextrestored');
        setTimeout(() => extension.restoreContext(), 100); await restored;
        renderer.render(scene, camera);
        return { status: fresh.userData.state.status, collisionRestored: collision.triCount === before,
          materialRestored: map.terrain.material === original, glError: renderer.getContext().getError() };
      });
      assert.deepEqual(info.contextRestoration, { status: 'disposed', collisionRestored: true,
        materialRestored: true, glError: 0 });
    }
    await page.close(); save(`complete-${mode}`);
  }
  for (const mode of ['tree-abort','grass-abort','tree-decode','timeout','cancel']) {
    const page = await open(mode);
    await page.evaluate(() => new Promise(r => setTimeout(r, 7000)));
    const info = report.modes[mode] = compact(await snapshot(page));
    // Removed groups are absent, while their retained lifecycle promise settles disposed.
    if (mode === 'cancel') assert.equal(await page.evaluate(() => __world.map.group.userData.compositionReady.then(s => s.status)), 'disposed');
    else assert.equal(info.status, 'fallback');
    assert.equal(info.collision, report.modes.baseline.collision);
    assert.deepEqual(info.forest, report.modes.baseline.forest);
    assert.equal(info.terrain, report.modes.baseline.terrain);
    assert.equal(await page.evaluate(() => !!__world.map.terrain.material.userData.groundBlend), false);
    await page.close(); save(mode);
  }
  assert.deepEqual(report.errors, []);
  for (const [path, expected] of Object.entries(report.sourceSHA256))
    assert.equal(hash(readFileSync(new URL(`../${path}`, import.meta.url))), expected);
  report.status = 'PASS'; save('complete'); console.log('PASS composition, forest preservation, exact states, trunk ownership, fallback and disposal');
} catch (error) {
  report.status = 'FAIL'; report.error = error.stack; save('failed'); throw error;
} finally { clearInterval(watchdog); await browser.close(); }
