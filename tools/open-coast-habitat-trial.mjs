import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const hash = b => createHash('sha256').update(b).digest('hex');
const sources = ['src/world/map.js', 'src/world/coastal-boulders.js',
  'src/world/coastal-vegetation.js', 'src/world/ground-material-blend.js',
  'src/world/open-coast-habitat.js', 'tools/open-coast-habitat-trial.mjs'];
const report = { viewport: [1600, 900], renderer: 'headless SwiftShader, no native GPU',
  sourceSHA256: Object.fromEntries(sources.map(p => [p, hash(readFileSync(new URL(`../${p}`, import.meta.url)))])),
  mutation: process.env.HABITAT_MUTATION ?? null, modes: {}, captures: [], errors: [] };
const start = Date.now(); let last = start;
const save = stage => {
  last = Date.now();
  appendFileSync(resolve(out, 'progress.jsonl'), JSON.stringify({ utc: new Date().toISOString(), stage }) + '\n');
  writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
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
  let rockRequests = 0;
  page.on('request', r => {
    if (r.url().includes('/@vite/client')) return void r.respond({ status: 200,
      contentType: 'application/javascript', body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
    if (process.env.HABITAT_MUTATION === 'old-patch' && r.url().includes('/src/world/open-coast-habitat.js')) {
      void fetch(r.url()).then(v => v.text()).then(body => r.respond({ status: 200,
        contentType: 'application/javascript', body: body.replace(
          'vignettePlacement: [-380, 480, 1, 0.3]', 'vignettePlacement: [26, 588, 1, 0.3]') }));
      return;
    }
    const tree = r.url().includes('jacaranda_tree_author_lod1.bin');
    const grass = r.url().includes('/grass001/') && r.url().endsWith('.jpg');
    // The release rock request must remain successful; only the optional copy fails.
    const rock = r.url().includes('namaqualand_boulder_02.bin') && ++rockRequests > 1;
    if ((mode === 'tree-abort' && tree) || (mode === 'grass-abort' && grass) ||
      (mode === 'rock-abort' && rock)) return void r.abort();
    if (mode === 'decode' && tree) return void r.respond({ status: 200, body: Buffer.alloc(8) });
    if (['timeout', 'cancel'].includes(mode) && tree) {
      setTimeout(() => r.continue().catch(() => {}), 6500); return;
    }
    void r.continue();
  });
  await page.goto(`http://127.0.0.1:5240/?q=high${mode === 'baseline' ? '' : '&habitat=open-coast'}`,
    { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  await page.evaluate(async mode => {
    __pause(true);
    if (mode === 'cancel') {
      while (!__world.map.group.getObjectByName('open-coast-habitat')) await new Promise(r => setTimeout(r, 10));
      __world.map.group.getObjectByName('open-coast-habitat').removeFromParent();
    }
    await __world.collision.assetsReady;
    await __world.map.group.userData.habitatReady;
    __setTime(4.5); __pause(true);
    __teleport(-380, __ground(-380, 480) + 17, 512, Math.PI);
  }, mode);
  return page;
}
async function snapshot(page) {
  const info = await page.evaluate(() => {
    const bytes = a => Array.from(new Uint8Array(a.array.buffer, a.array.byteOffset, a.array.byteLength));
    const release = [];
    __world.map.group.traverse(o => {
      if (o.isInstancedMesh) release.push({ name: o.name, count: o.count,
        matrix: bytes(o.instanceMatrix), color: o.instanceColor ? bytes(o.instanceColor) : null, visible: o.visible });
    });
    const g = __world.map.group.getObjectByName('open-coast-habitat');
    return { release, collision: __world.collision.triCount, coast: __world.map.coast.state,
      terrain: bytes(__world.map.terrain.geometry.attributes.position),
      status: g?.userData.state.status ?? 'off', tree: g?.userData.tree.userData.state,
      rocks: g?.userData.rocks.state };
  });
  info.terrain = hash(Buffer.from(info.terrain));
  info.release = info.release.map(o => ({ ...o, matrix: hash(Buffer.from(o.matrix)),
    color: o.color ? hash(Buffer.from(o.color)) : null }));
  return info;
}
try {
  save('started');
  const warm = await open('baseline'); await warm.close(); save('warmed-local-assets');
  for (const mode of ['baseline', 'candidate']) {
    const page = await open(mode), info = report.modes[mode] = await snapshot(page);
    assert.equal(info.status, mode === 'baseline' ? 'off' : 'loaded');
    assert.equal(info.coast.status, 'loaded', 'matched loaded release coast required');
    if (mode === 'candidate') {
      assert.deepEqual(info.release, report.modes.baseline.release, 'release instances unchanged');
      assert.deepEqual(info.coast, report.modes.baseline.coast, 'release solids unchanged');
      assert.equal(info.terrain, report.modes.baseline.terrain);
      assert(info.collision > report.modes.baseline.collision);
      assert.equal(info.tree.placements.length, 1);
      assert.equal(info.tree.placements[0].scale, 1);
      assert.equal(info.tree.exclusions, undefined);
      info.proof = await page.evaluate(() => {
        const g = __world.map.group.getObjectByName('open-coast-habitat'), { THREE } = __three;
        const forest = __world.map.group.getObjectByName('forest'), m = new THREE.Matrix4();
        const [cx, , cz] = g.userData.tree.userData.state.placements[0].position;
        let nearestCone = Infinity;
        for (let i = 0; i < forest.count; i++) {
          forest.getMatrixAt(i, m);
          nearestCone = Math.min(nearestCone, Math.hypot(m.elements[12] - cx, m.elements[14] - cz));
        }
        const v = new THREE.Vector3(), solids = [];
        g.updateWorldMatrix(true, true);
        g.traverse(o => {
          if (!o.isMesh || (o.material?.name !== 'jacaranda_tree_trunk' && !g.userData.rocks.group.getObjectById(o.id))) return;
          const p = o.geometry.attributes.position;
          let samples = 0, maxDistance = 0;
          for (let i = 0; i < p.count; i += 53) {
            v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
            const d = __world.collision.nearest(v, .01);
            if (d < 0) throw Error('Rendered solid absent from actual collision');
            maxDistance = Math.max(maxDistance, d); samples++;
          }
          v.fromBufferAttribute(p, Math.floor(p.count / 2)).applyMatrix4(o.matrixWorld);
          const f = { position: v.clone(), heading: 0, pitch: 0, speed: 16, verticalSpeed: 0,
            targetAlt: v.y, turnRate: 0 };
          const contact = __world.collision.resolve(f, 1 / 120);
          solids.push({ name: o.name, samples, maxDistance, contact: !!contact,
            displacement: f.position.distanceTo(v) });
        });
        return { nearestCone, solids };
      });
      assert(info.proof.nearestCone > 100, 'natural cone-free patch, no clearing');
      assert.equal(info.proof.solids.length, 3);
      assert(info.proof.solids.every(s => s.samples > 100 && s.maxDistance < 1e-7));
      assert(info.proof.solids.every(s => s.contact && s.displacement > 0), 'actual solid response');
    }
    save(`loaded-${mode}`);
    for (const [name, pos, target] of (process.env.HABITAT_MUTATION ? [] : [
      ['whole', [-415, 35, 530], [-380, 17, 480]],
      ['base', [-399, 15, 504], [-380, 9, 480]],
      ['orbit', [-340, 33, 487], [-380, 17, 480]],
      ...Array.from({ length: 4 }, (_, i) => [`flight-${i}`, [-421, 35, 552], [-380, 19, 490]]),
    ])) {
      const state = await page.evaluate(({ name, pos, target }) => {
        if (name === 'flight-0') __key('shift', true);
        else if (name.startsWith('flight-')) { __pause(false); __advanceFrame(.1); __pause(true); }
        __cam(pos, target);
        const { renderer, camera, scene } = __three;
        renderer.render(scene, camera);
        const projected = __dragon.state.position.clone().project(camera);
        return { time: __setTime(0), dragon: __dragon.state.position.toArray(),
          quaternion: __dragon.instance.group.quaternion.toArray(),
          controls: { ...__dragon.instance.flight.controls },
          projected: projected.toArray(),
          camera: [camera.position.toArray(), camera.quaternion.toArray(), camera.fov],
          lights: scene.children.filter(o => o.isLight).map(l => [l.type, l.color.getHexString(), l.intensity, l.position.toArray()]) };
      }, { name, pos, target });
      if (name.startsWith('flight-')) {
        assert(state.dragon[1] > 1.6, 'flight subject must be above sea level');
        assert(Math.abs(state.projected[0]) < .95 && Math.abs(state.projected[1]) < .95 &&
          state.projected[2] > -1 && state.projected[2] < 1, 'flight subject must be in frame');
      }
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
        const g = __world.map.group.getObjectByName('open-coast-habitat'), resources = new Set();
        g.traverse(o => {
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
        return { counts: [...counts.values()], collision: __world.collision.triCount };
      });
      assert(info.disposal.counts.every(n => n === 1), 'every owned resource disposed exactly once');
      assert.equal(info.disposal.collision, report.modes.baseline.collision);
      assert.deepEqual((await snapshot(page)).release, report.modes.baseline.release);
      info.context = await page.evaluate(async () => {
        const { createOpenCoastHabitat } = await import('/src/world/open-coast-habitat.js');
        const { map, collision } = __world, { renderer, scene, camera } = __three;
        const original = map.terrain.material, before = collision.triCount;
        const g = createOpenCoastHabitat({ heightAt: map.heightAt, terrain: map.terrain });
        map.group.add(g); await g.userData.ready;
        if (g.userData.state.status !== 'loaded') throw Error('Reload failed');
        renderer.render(scene, camera);
        const canvas = renderer.domElement, ext = renderer.getContext().getExtension('WEBGL_lose_context');
        const event = name => new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(Error(name)), 10000);
          canvas.addEventListener(name, () => { clearTimeout(timer); resolve(); }, { once: true });
        });
        const lost = event('webglcontextlost'); ext.loseContext(); await lost;
        const restored = event('webglcontextrestored'); setTimeout(() => ext.restoreContext(), 100); await restored;
        renderer.render(scene, camera);
        return { status: g.userData.state.status, collision: collision.triCount === before,
          material: map.terrain.material === original, glError: renderer.getContext().getError() };
      });
      assert.deepEqual(info.context, { status: 'disposed', collision: true, material: true, glError: 0 });
    }
    await page.close(); save(`complete-${mode}`);
  }
  for (const mode of ['tree-abort', 'rock-abort', 'grass-abort', 'decode', 'timeout', 'cancel']) {
    const page = await open(mode);
    if (['timeout', 'cancel'].includes(mode)) await page.evaluate(() => new Promise(r => setTimeout(r, 7000)));
    const info = report.modes[mode] = await snapshot(page);
    if (mode === 'cancel') assert.equal(await page.evaluate(() => __world.map.group.userData.habitatReady.then(s => s.status)), 'disposed');
    else assert.equal(info.status, 'fallback');
    assert.equal(info.collision, report.modes.baseline.collision);
    assert.deepEqual(info.release, report.modes.baseline.release);
    assert.equal(info.terrain, report.modes.baseline.terrain);
    assert.equal(await page.evaluate(() => !!__world.map.terrain.material.userData.groundBlend), false);
    await page.close(); save(mode);
  }
  assert.deepEqual(report.errors, []);
  for (const [p, sha] of Object.entries(report.sourceSHA256))
    assert.equal(hash(readFileSync(new URL(`../${p}`, import.meta.url))), sha);
  report.status = 'PASS'; save('complete');
  console.log('PASS matched real-game poses, natural clearance, exact solid registration, fallback and lifecycle');
} catch (e) {
  report.status = 'FAIL'; report.error = e.stack; save('failed'); throw e;
} finally { clearInterval(watchdog); await browser.close(); }
