import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const hash = b => createHash('sha256').update(b).digest('hex');
const modelCounts = { ground_grass: 3, cliff_block_rock: 1, cliff_blockSlope_rock: 2,
  tree_oak: 3, tree_pineRoundA: 3, rock_largeD: 8, rock_largeA: 6 };
const expectedTriangles = Object.entries(modelCounts).reduce((sum, [name, count]) => {
  const bytes = readFileSync(new URL(`../public/asset-trial-kit23/models/${name}.glb`, import.meta.url));
  const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
  return sum + count * gltf.meshes.reduce((n, m) => n + m.primitives.reduce((n, p) =>
    n + gltf.accessors[p.indices ?? p.attributes.POSITION].count / 3, 0), 0);
}, 0);
const sources = ['src/world/map.js', 'src/world/nature-kit-adapted.js', 'tools/nature-kit-adapted-trial.mjs'];
const report = { renderer: 'headless SwiftShader; no native GPU/performance claim', viewport: [1600, 900],
  sourceSHA256: Object.fromEntries(sources.map(p => [p, hash(readFileSync(new URL(`../${p}`, import.meta.url)))])),
  modes: {}, captures: [], errors: [] };
let last = Date.now(); const start = last;
const save = stage => {
  last = Date.now();
  appendFileSync(resolve(out, 'progress.jsonl'), JSON.stringify({ utc: new Date().toISOString(), stage }) + '\n');
  writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2));
};
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
const watchdog = setInterval(() => {
  if (Date.now() - last > 480000 || Date.now() - start > 1200000)
    void browser.close().finally(() => process.exit(143));
}, 1000);
async function open(mode) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  page.on('pageerror', e => report.errors.push({ mode, error: e.message }));
  await page.setRequestInterception(true);
  page.on('request', r => {
    if (r.url().includes('/@vite/client')) return void r.respond({ status: 200,
      contentType: 'application/javascript', body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
    if (r.url().includes('/asset-trial-kit23/models/')) {
      if (mode === 'abort') return void r.abort();
      if (mode === 'decode' && r.url().endsWith('.glb')) return void r.respond({ status: 200, body: Buffer.alloc(8) });
      if (['timeout', 'cancel'].includes(mode) && r.url().endsWith('.glb')) {
        setTimeout(() => r.continue().catch(() => {}), 6500); return;
      }
    }
    void r.continue();
  });
  await page.goto(`http://127.0.0.1:5245/?q=high${mode === 'baseline' ? '' : '&sceneAsset=nature-kit-adapted'}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  await page.evaluate(async mode => {
    __pause(true);
    if (mode === 'cancel') {
      while (!__world.map.group.getObjectByName('nature-kit-adapted')) await new Promise(r => setTimeout(r, 10));
      __world.map.group.getObjectByName('nature-kit-adapted').removeFromParent();
    }
    await __world.collision.assetsReady;
    await window.__renderingReadyPromise;
    await __world.map.group.userData.natureKitReady;
    __setTime(4.5); __pause(true);
    __teleport(-420, __ground(-420, 420) + 17, 450, Math.PI);
  }, mode);
  return page;
}
async function snapshot(page) {
  const info = await page.evaluate(() => {
    const bytes = a => Array.from(new Uint8Array(a.array.buffer, a.array.byteOffset, a.array.byteLength));
    const release = [];
    __world.map.group.traverse(o => {
      if (o.isInstancedMesh) release.push({ name: o.name, count: o.count, matrix: bytes(o.instanceMatrix),
        color: o.instanceColor ? bytes(o.instanceColor) : null, visible: o.visible });
    });
    const g = __world.map.group.getObjectByName('nature-kit-adapted');
    let renderedTriangles = 0, solidTriangles = 0;
    const a = new __three.THREE.Vector3(), b = a.clone(), c = a.clone();
    g?.updateWorldMatrix(true, true);
    g?.traverse(o => {
      if (!o.isMesh) return;
      const p = o.geometry.attributes.position, index = o.geometry.index;
      const n = index?.count ?? p.count;
      renderedTriangles += n / 3;
      for (let i = 0; i < n; i += 3) {
        a.fromBufferAttribute(p, index ? index.getX(i) : i).applyMatrix4(o.matrixWorld);
        b.fromBufferAttribute(p, index ? index.getX(i + 1) : i + 1).applyMatrix4(o.matrixWorld);
        c.fromBufferAttribute(p, index ? index.getX(i + 2) : i + 2).applyMatrix4(o.matrixWorld);
        // Match the existing index's unchanged zero-area source cutoff.
        if (b.sub(a).cross(c.sub(a)).length() >= 1e-10) solidTriangles++;
      }
    });
    return { renderedTriangles, solidTriangles, release, collision: __world.collision.triCount, coast: __world.map.coast.state,
      terrain: bytes(__world.map.terrain.geometry.attributes.position), status: g?.userData.state.status ?? 'off',
      state: g?.userData.state };
  });
  info.terrain = hash(Buffer.from(info.terrain));
  info.release = info.release.map(o => ({ ...o, matrix: hash(Buffer.from(o.matrix)), color: o.color ? hash(Buffer.from(o.color)) : null }));
  return info;
}
try {
  save('started');
  const warm = await open('baseline'); await warm.close(); save('warmed');
  for (const mode of (process.argv.includes('--replay') ? ['baseline', 'candidate'] :
    ['baseline', 'candidate', 'abort', 'decode', 'timeout', 'cancel'])) {
    const page = await open(mode);
    if (['timeout', 'cancel'].includes(mode)) await page.evaluate(() => new Promise(r => setTimeout(r, 7000)));
    const info = report.modes[mode] = await snapshot(page);
    if (mode === 'baseline') {
      assert.equal(info.status, 'off'); assert.equal(info.coast.status, 'loaded');
    } else {
      assert.deepEqual(info.release, report.modes.baseline.release);
      assert.deepEqual(info.coast, report.modes.baseline.coast);
      assert.equal(info.terrain, report.modes.baseline.terrain);
      if (mode === 'candidate') {
        assert.equal(info.status, 'loaded');
        assert.equal(info.renderedTriangles, expectedTriangles, 'exact original GLB triangle counts times documented instance counts');
        assert.equal(info.solidTriangles, 2472, 'exact nondegenerate source triangles at documented placements');
        assert.equal(info.state.collisionTriangles, info.solidTriangles, 'all nondegenerate kit triangles registered');
        info.contact = await page.evaluate(() => {
          const { THREE } = __three, g = __world.map.group.getObjectByName('nature-kit-adapted');
          const results = [], v = new THREE.Vector3();
          g.traverse(o => {
            if (!o.isMesh) return;
            const p = o.geometry.attributes.position;
            for (let i = 0; i < p.count; i += 17) {
              v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
              results.push(__world.collision.nearest(v, .01));
            }
          });
          const flight = { position: v.clone(), heading: 0, pitch: 0, speed: 16,
            verticalSpeed: 0, targetAlt: v.y, turnRate: 0 };
          const contact = __world.collision.resolve(flight, 1 / 120);
          return { samples: results.length, max: Math.max(...results), contact: !!contact, moved: flight.position.distanceTo(v) };
        });
        assert(info.contact.samples > 60 && info.contact.max < 1e-7 && info.contact.contact && info.contact.moved > 0);
      } else {
        if (mode === 'cancel') assert.equal(await page.evaluate(() => __world.map.group.userData.natureKitReady.then(s => s.status)), 'disposed');
        else assert.equal(info.status, 'fallback');
        assert.equal(info.collision, report.modes.baseline.collision);
      }
    }
    save(`loaded-${mode}`);
    if (['baseline', 'candidate'].includes(mode)) {
      for (const [name, pos, target] of [
        ['whole', [-482, 62, 513], [-420, 23, 418]],
        ['close', [-452, 34, 473], [-420, 26, 436]],
        ['orbit', [-347, 55, 430], [-420, 23, 418]],
        ...Array.from({ length: 4 }, (_, i) => [`flight-${i}`, [-469, 47, 508], [-420, 30, 441]]),
      ]) {
        const state = await page.evaluate(({ name, pos, target }) => {
          if (name === 'flight-0') __key('shift', true);
          else if (name.startsWith('flight-')) { __pause(false); __advanceFrame(.1); __pause(true); }
          __cam(pos, target);
          const { renderer, camera, scene } = __three;
          renderer.render(scene, camera);
          return { environment: structuredClone(window.__cc0EnvStatus), time: __setTime(0), dragon: __dragon.state.position.toArray(),
            quaternion: __dragon.instance.group.quaternion.toArray(), controls: { ...__dragon.instance.flight.controls },
            projected: __dragon.state.position.clone().project(camera).toArray(),
            camera: [camera.position.toArray(), camera.quaternion.toArray(), camera.fov],
            lights: scene.children.filter(o => o.isLight).map(l => [l.type, l.color.getHexString(), l.intensity, l.position.toArray()]) };
        }, { name, pos, target });
        if (name.startsWith('flight-')) assert(state.dragon[1] > 1.6 && Math.abs(state.projected[0]) < .95 && Math.abs(state.projected[1]) < .95);
        const stateSHA256 = hash(JSON.stringify(state));
        if (mode === 'candidate') assert.equal(stateSHA256, report.captures.find(c => c.mode === 'baseline' && c.name === name).stateSHA256);
        const path = resolve(out, `${mode}-${name}.png`);
        await page.screenshot({ path });
        report.captures.push({ mode, name, state, stateSHA256, path, sha256: hash(readFileSync(path)) });
        save(`${mode}-${name}`);
      }
    }
    if (mode === 'candidate') {
      info.disposal = await page.evaluate(() => {
        const g = __world.map.group.getObjectByName('nature-kit-adapted'), resources = new Set();
        g.traverse(o => {
          if (o.geometry) resources.add(o.geometry);
          for (const m of [o.material].flat().filter(Boolean)) {
            resources.add(m); for (const t of Object.values(m)) if (t?.isTexture) resources.add(t);
          }
        });
        const counts = new Map([...resources].map(r => [r, 0]));
        for (const r of resources) r.addEventListener('dispose', () => counts.set(r, counts.get(r) + 1));
        g.removeFromParent(); g.userData.dispose();
        return { counts: [...counts.values()], status: g.userData.state.status, collision: __world.collision.triCount };
      });
      assert(info.disposal.counts.length >= 5 && info.disposal.counts.every(n => n === 1));
      assert.equal(info.disposal.collision, report.modes.baseline.collision);
      assert.deepEqual((await snapshot(page)).release, report.modes.baseline.release);
    }
    await page.close(); save(`complete-${mode}`);
  }
  assert.deepEqual(report.errors, []);
  for (const [p, sha] of Object.entries(report.sourceSHA256)) assert.equal(hash(readFileSync(new URL(`../${p}`, import.meta.url))), sha);
  report.status = 'PASS'; save('complete');
  console.log('PASS matched real-game poses; exact kit collision, unchanged release, fallback and disposal');
} catch (e) { report.status = 'FAIL'; report.error = e.stack; save('failed'); throw e; }
finally { clearInterval(watchdog); await browser.close(); }
