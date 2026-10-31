import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, appendFileSync } from 'node:fs';
import { resolve } from 'node:path';

const out = resolve(process.argv[2]); mkdirSync(out, { recursive: true });
const report = { modes: {}, errors: [], renderer: 'headless SwiftShader' };
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
let last = Date.now(); const start = last;
const save = stage => {
  last = Date.now();
  appendFileSync(resolve(out, 'progress.jsonl'), JSON.stringify({ stage, utc: new Date().toISOString() }) + '\n');
  writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2));
};
const watchdog = setInterval(() => {
  if (Date.now() - last > 480000 || Date.now() - start > 1200000)
    void browser.close().finally(() => process.exit(143));
}, 1000);
try {
  save('started');
  for (const mode of ['model-abort', 'missing-collision', 'identity', 'context']) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
    await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
    page.on('pageerror', e => report.errors.push(e.message));
    await page.setRequestInterception(true);
    page.on('request', r => {
      if (r.url().includes('/@vite/client')) return void r.respond({ status: 200,
        contentType: 'application/javascript', body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
      if (mode === 'model-abort' && r.url().includes('/asset-trial-kit23/models/tree_oak.glb')) return void r.abort();
      if (mode === 'missing-collision' && r.url().includes('/src/world/continuous-terrain-trial.js')) {
        void fetch(r.url()).then(v => v.text()).then(body => {
          assert(body.includes('rebuild([group]);'));
          return r.respond({ status: 200, contentType: 'application/javascript',
            body: body.replace('rebuild([group]);', 'rebuild([]);') });
        }).catch(e => { report.errors.push(e.message); void r.abort(); });
        return;
      }
      void r.continue();
    });
    await page.goto(`http://127.0.0.1:5247/?q=high${mode === 'identity' ? '' : '&sceneAsset=continuous-terrain'}`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
    const info = report.modes[mode] = await page.evaluate(async mode => {
      __pause(true);
      if (mode === 'identity') {
        await __world.collision.assetsReady;
        const { map, collision } = __world;
        const material = map.terrain.material, geometry = map.terrain.geometry;
        const descriptors = Object.getOwnPropertyDescriptors(collision);
        let releaseDisposals = 0, ownedDisposals = 0;
        material.addEventListener('dispose', () => releaseDisposals++);
        const { createContinuousTerrainTrial } = await import('/src/world/continuous-terrain-trial.js');
        const g = createContinuousTerrainTrial({ heightAt: map.heightAt });
        map.group.add(g);
        await g.userData.ready;
        const owned = map.terrain.material;
        owned.addEventListener('dispose', () => ownedDisposals++);
        const active = owned !== material && g.userData.state.status === 'loaded';
        g.removeFromParent();
        g.userData.dispose();
        return { active, materialIdentity: map.terrain.material === material,
          geometryIdentity: map.terrain.geometry === geometry, ownedDisposals, releaseDisposals,
          indexIdentity: Reflect.ownKeys(descriptors).every(k =>
            Object.getOwnPropertyDescriptor(collision, k).value === descriptors[k].value &&
            Object.getOwnPropertyDescriptor(collision, k).get === descriptors[k].get) };
      }
      await __world.map.group.userData.natureKitReady;
      const g = __world.map.group.getObjectByName('continuous-terrain');
      const info = { ...g.userData.state, visible: g.visible, coast: __world.map.coast.state.status };
      if (mode !== 'context') return info;
      const forest = __world.map.group.getObjectByName('forest');
      const matrix = new __three.THREE.Matrix4();
      let nearestCone = Infinity;
      for (let i = 0; i < forest.count; i++) {
        forest.getMatrixAt(i, matrix);
        nearestCone = Math.min(nearestCone, Math.hypot(matrix.elements[12] + 420, matrix.elements[14] - 420));
      }
      info.nearestCone = nearestCone;
      info.uniformScale = g.children.every(o => o.scale.equals(new __three.THREE.Vector3(12, 12, 12)));
      info.rootsFounded = g.children.every(o => Math.abs(new __three.THREE.Box3().setFromObject(o).min.y - o.userData.support.bottom) < 1e-5);
      info.onlyTreesAndRocks = g.children.every(o => /^(tree_|rock_)/.test(o.name));
      const trialMaterial = __world.map.terrain.material;
      info.materialTrial = trialMaterial.flatShading && !trialMaterial.vertexColors;
      let materialDisposals = 0;
      trialMaterial.addEventListener('dispose', () => materialDisposals++);
      const resources = new Set();
      g.traverse(o => {
        if (o.geometry) resources.add(o.geometry);
        for (const m of [o.material].flat().filter(Boolean)) {
          resources.add(m);
          for (const t of Object.values(m)) if (t?.isTexture) resources.add(t);
        }
      });
      const counts = new Map([...resources].map(r => [r, 0]));
      for (const r of resources) r.addEventListener('dispose', () => counts.set(r, counts.get(r) + 1));
      const { renderer, scene, camera } = __three, canvas = renderer.domElement;
      renderer.render(scene, camera);
      const ext = renderer.getContext().getExtension('WEBGL_lose_context');
      const event = name => new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(Error(name)), 10000);
        canvas.addEventListener(name, () => { clearTimeout(timer); resolve(); }, { once: true });
      });
      const lost = event('webglcontextlost'); ext.loseContext(); await lost;
      const restored = event('webglcontextrestored');
      setTimeout(() => ext.restoreContext(), 100); await restored;
      renderer.render(scene, camera);
      g.userData.dispose();
      return { ...info, after: g.userData.state.status, collision: __world.collision.triCount,
        glError: renderer.getContext().getError(), counts: [...counts.values()],
        materialDisposals, originalTerrainRestored: __world.map.terrain.material !== trialMaterial && __world.map.terrain.material.vertexColors };
    }, mode);
    if (mode === 'model-abort') {
      assert.equal(info.status, 'fallback'); assert.equal(info.visible, false);
    } else if (mode === 'missing-collision') {
      assert.equal(info.status, 'loaded');
      assert.equal(info.collisionTriangles, 0, 'reproduced visible scan absent from collision');
      info.regressionGateRejected = info.collisionTriangles === 0;
      assert(info.regressionGateRejected);
    } else if (mode === 'identity') {
      assert(info.active && info.materialIdentity && info.geometryIdentity && info.indexIdentity);
      assert.equal(info.ownedDisposals, 1);
      assert.equal(info.releaseDisposals, 0);
    } else {
      assert.equal(info.status, 'loaded'); assert.equal(info.after, 'disposed');
      assert.equal(info.coast, 'loaded', 'optional study must preserve successful release loading');
      assert(info.nearestCone > 100, 'naturally open coast, no forest clearing');
      assert(info.uniformScale, 'documented uniform12 scale, no source deformation');
      assert(info.rootsFounded, 'all roots and rock bases match sampled continuous terrain minus documented burial');
      assert(info.onlyTreesAndRocks, 'no pads, caps, platforms or support modules');
      assert(info.materialTrial && info.originalTerrainRestored);
      assert.equal(info.materialDisposals, 1);
      assert(info.counts.length >= 5 && info.counts.every(n => n === 1));
      assert.equal(info.glError, 0);
    }
    await page.close(); save(mode);
  }
  assert.deepEqual(report.errors, []);
  report.status = 'PASS'; save('complete');
  console.log('PASS model failure, missing-collision negative control, natural clearance, uniform scale, sampled continuous-terrain roots and exact material lifecycle and context lifecycle');
} catch (e) { report.status = 'FAIL'; report.error = e.stack; save('failed'); throw e; }
finally { clearInterval(watchdog); await browser.close(); }
