import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, appendFileSync } from 'node:fs';
import { resolve } from 'node:path';
const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const report = { renderer: 'headless SwiftShader; no GPU/FPS claim', results: [], errors: [], groundRequests: [] };
let last = Date.now();
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
const watchdog = setInterval(() => { if (Date.now() - last > 480000) void browser.close(); }, 1000);
const save = () => {
  last = Date.now();
  writeFileSync(resolve(out, 'regression.json'), JSON.stringify(report, null, 2));
  appendFileSync(resolve(out, 'progress.jsonl'), JSON.stringify({ utc: new Date().toISOString(),
    stage: `regression-${report.results.at(-1)?.mode ?? 'start'}` }) + '\n');
};
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  page.on('pageerror', e => report.errors.push(e.message));
  await page.goto(`${process.env.ORIGIN ?? 'http://127.0.0.1:5253'}/?q=high`);
  await page.waitForFunction('window.__ready', { timeout: 90000 });
  await page.evaluate(async () => {
    __pause(true); await __world.collision.assetsReady; await window.__renderingReadyPromise;
    if (__world.map.group.getObjectByName('natural-vignette'))
      throw Error('Natural vignette must remain default OFF');
    window.naturalModule = await import('/src/world/natural-vignette.js');
    const { terrain, group } = __world.map;
    window.naturalOriginal = {
      material: terrain.material, geometry: terrain.geometry, uv: terrain.geometry.getAttribute('uv'),
      position: terrain.geometry.attributes.position, index: terrain.geometry.index,
      positions: terrain.geometry.attributes.position.array.slice(),
      indices: terrain.geometry.index.array.slice(),
      uvs: terrain.geometry.getAttribute('uv')?.array.slice(),
      groups: JSON.stringify(terrain.geometry.groups),
      terrainDisposals: 0,
      descriptors: Object.getOwnPropertyDescriptors(__world.collision),
      meshes: [],
    };
    for (const resource of [terrain.geometry, ...[terrain.material].flat()])
      resource.addEventListener('dispose', () => naturalOriginal.terrainDisposals++);
    group.traverse(o => {
      naturalOriginal.meshes.push({ o, visible: o.visible, count: o.count,
        matrices: o.instanceMatrix?.array.slice(), colors: o.instanceColor?.array.slice() });
    });
  });
  let mode;
  await page.setRequestInterception(true);
  page.on('request', request => {
    const url = request.url();
    if (url.includes('/ground-trial/grass001/')) report.groundRequests.push(url);
    if (mode === 'rock-failure' && url.includes('namaqualand_boulder_02_2k.gltf'))
      return void request.respond({ status: 503, body: 'test failure' });
    if (mode === 'ground-failure' && url.includes('/ground-trial/grass001/'))
      return void request.respond({ status: 503, body: 'test failure' });
    if (mode === 'decode-failure' && url.includes('namaqualand_boulder_02_2k.gltf'))
      return void request.respond({ status: 200, contentType: 'application/json', body: '{"asset":{"version":"invalid"}}' });
    if (mode === 'timeout' && url.includes('/namaqualand_boulder_02/namaqualand_boulder_02.bin'))
      return void setTimeout(() => request.continue().catch(() => {}), 16500);
    void request.continue();
  });
  for (mode of ['loaded', 'repeat', 'rock-failure', 'ground-failure', 'decode-failure', 'cancel', 'timeout', 'context-loss']) {
    const result = await page.evaluate(async mode => {
      const { THREE } = __three, { map, collision } = __world;
      const original = naturalOriginal;
      const trial = naturalModule.createNaturalVignette({ heightAt: map.heightAt, terrain: map.terrain });
      map.group.add(trial);
      if (mode === 'cancel') trial.removeFromParent();
      await trial.userData.ready;
      const state = structuredClone(trial.userData.state);
      const resources = new Set(), counts = new Map(), byMaterial = {};
      const v = new THREE.Vector3(), a = v.clone(), b = v.clone(), c = v.clone();
      let solidTriangles = 0, maxNearest = 0, samples = 0, contacts = 0;
      const solids = [];
      if (state.status === 'loaded') {
        trial.updateWorldMatrix(true, true);
        trial.traverse(o => {
          if (o.geometry) resources.add(o.geometry);
          for (const m of [o.material].flat().filter(Boolean)) {
            resources.add(m);
            for (const t of Object.values(m)) if (t?.isTexture) resources.add(t);
          }
          if (!o.isMesh) return;
          const p = o.geometry.attributes.position, idx = o.geometry.index, n = idx?.count ?? p.count;
          byMaterial[o.material.name] = (byMaterial[o.material.name] ?? 0) + n / 3;
          if (/leaves|twig/.test(o.material.name)) return;
          solids.push(o);
          for (let i = 0; i < n; i += 3) {
            a.fromBufferAttribute(p, idx ? idx.getX(i) : i).applyMatrix4(o.matrixWorld);
            b.fromBufferAttribute(p, idx ? idx.getX(i + 1) : i + 1).applyMatrix4(o.matrixWorld);
            c.fromBufferAttribute(p, idx ? idx.getX(i + 2) : i + 2).applyMatrix4(o.matrixWorld);
            if (b.clone().sub(a).cross(c.clone().sub(a)).length() >= 1e-10) solidTriangles++;
          }
          for (const i of [0, Math.floor(n / 6) * 3, n - 3]) {
            v.set(0, 0, 0);
            for (let j = 0; j < 3; j++) v.add(a.fromBufferAttribute(p, idx ? idx.getX(i + j) : i + j));
            v.divideScalar(3).applyMatrix4(o.matrixWorld);
            maxNearest = Math.max(maxNearest, collision.nearest(v, .01));
            samples++;
            const flight = { position: v.clone(), heading: 0, pitch: 0, speed: 16,
              verticalSpeed: 0, targetAlt: v.y, turnRate: 0 };
            if (collision.resolve(flight, 1 / 120) && flight.position.distanceTo(v) > 0) contacts++;
          }
        });
        // Independently count every retained instance, using original geometry
        // and its actual instance matrix rather than the study's reported count.
        const proxy = map.terrain.clone(false); proxy.userData = {};
        const { createCollision } = await import('/src/world/collision.js');
        const base = createCollision({ terrain: proxy, sources: [__world.marks.group, __world.rocks.mesh,
          ...(map.coast ? [map.coast.group] : [])] });
        let contextTriangles = 0, contextInstances = 0, contextMaxNearest = 0;
        map.group.traverseVisible(o => {
          if (!o.isInstancedMesh || !['forest', 'outcrops', 'csmForestBatch'].includes(o.name)) return;
          const p = o.geometry.attributes.position, idx = o.geometry.index, n = idx?.count ?? p.count;
          let triangles = 0;
          for (let i = 0; i < n; i += 3) {
            a.fromBufferAttribute(p, idx ? idx.getX(i) : i);
            b.fromBufferAttribute(p, idx ? idx.getX(i + 1) : i + 1);
            c.fromBufferAttribute(p, idx ? idx.getX(i + 2) : i + 2);
            if (b.sub(a).cross(c.sub(a)).length() >= 1e-10) triangles++;
          }
          contextTriangles += triangles * o.count; contextInstances += o.count;
          for (let i = 0; i < o.count; i++) {
            const matrix = new THREE.Matrix4(); o.getMatrixAt(i, matrix);
            matrix.premultiply(o.matrixWorld);
            v.set(0, 0, 0);
            for (let j = 0; j < 3; j++) v.add(a.fromBufferAttribute(p, idx ? idx.getX(j) : j));
            v.divideScalar(3).applyMatrix4(matrix);
            contextMaxNearest = Math.max(contextMaxNearest, collision.nearest(v, .01));
          }
        });
        state.actualContext = { contextTriangles, contextInstances, contextMaxNearest,
          baseTriangles: base.triCount, total: collision.triCount };
        // Subtraction must preserve the real terrain by identity while active,
        // not merely restore an equivalent copy after disposal.
        state.groundVerified = map.terrain.material === original.material &&
          map.terrain.geometry === original.geometry &&
          map.terrain.geometry.attributes.position === original.position &&
          map.terrain.geometry.index === original.index &&
          map.terrain.geometry.getAttribute('uv') === original.uv &&
          JSON.stringify(map.terrain.geometry.groups) === original.groups &&
          original.positions.every((v, i) => v === map.terrain.geometry.attributes.position.array[i]) &&
          original.indices.every((v, i) => v === map.terrain.geometry.index.array[i]) &&
          (!original.uvs || original.uvs.every((v, i) => v === map.terrain.geometry.getAttribute('uv').array[i])) &&
          !('groundPatch' in state) && !('groundTileMeters' in state);
        state.activeContextPreserved = original.meshes.every(({ o, visible, count, matrices, colors }) =>
          o.visible === visible && o.count === count &&
          (!matrices || matrices.every((v, i) => v === o.instanceMatrix.array[i])) &&
          (!colors || colors.every((v, i) => v === o.instanceColor.array[i])));
        state.originalTerrainUntouched = original.geometry.attributes.position === original.position &&
          original.geometry.index === original.index && original.geometry.getAttribute('uv') === original.uv &&
          JSON.stringify(original.geometry.groups) === original.groups;
        for (const r of resources) {
          counts.set(r, 0);
          r.addEventListener('dispose', () => counts.set(r, counts.get(r) + 1));
        }
      }
      if (mode === 'context-loss') {
        const gl = __three.renderer.getContext(), extension = gl.getExtension('WEBGL_lose_context');
        if (!extension) throw Error('Context loss extension unavailable');
        extension.loseContext();
        await new Promise((resolve, reject) => {
          const deadline = performance.now() + 3000;
          const check = () => trial.userData.state.status === 'disposed' ? resolve() :
            performance.now() > deadline ? reject(Error('Context loss did not dispose')) : setTimeout(check, 10);
          check();
        });
        extension.restoreContext();
      } else { trial.removeFromParent(); trial.userData.dispose(); }
      // Second disposal is deliberately idempotent.
      trial.userData.dispose();
      const same = (a, b) => !a && !b || a?.length === b?.length && a.every((v, i) => v === b[i]);
      const restore = {
        material: map.terrain.material === original.material,
        geometry: map.terrain.geometry === original.geometry,
        uv: map.terrain.geometry.getAttribute('uv') === original.uv,
        position: map.terrain.geometry.attributes.position === original.position,
        index: map.terrain.geometry.index === original.index,
        groups: JSON.stringify(map.terrain.geometry.groups) === original.groups,
        buffers: same(original.positions, map.terrain.geometry.attributes.position.array) &&
          same(original.indices, map.terrain.geometry.index.array) &&
          same(original.uvs, map.terrain.geometry.getAttribute('uv')?.array),
        terrainNotDisposed: original.terrainDisposals === 0,
        collision: Object.entries(original.descriptors).every(([k, d]) =>
          Object.getOwnPropertyDescriptor(collision, k)?.value === d.value &&
          Object.getOwnPropertyDescriptor(collision, k)?.get === d.get),
        meshes: original.meshes.every(({ o, visible, count, matrices, colors }) =>
          o.visible === visible && o.count === count && same(matrices, o.instanceMatrix?.array) &&
          same(colors, o.instanceColor?.array)),
      };
      return { mode, state, statusAfterDispose: trial.userData.state.status, solidTriangles, byMaterial,
        samples, maxNearest, contacts, resourceDisposals: [...counts.values()], restore };
    }, mode);
    report.results.push(result); save();
    assert(Object.values(result.restore).every(Boolean), `${mode}: exact original identity and buffers restored`);
    assert.equal(result.statusAfterDispose, 'disposed');
    if (['loaded', 'repeat', 'ground-failure', 'context-loss'].includes(mode)) {
      assert.equal(result.state.status, 'loaded');
      assert.equal(result.state.registeredSolidTriangles, result.solidTriangles);
      const context = result.state.actualContext;
      assert.equal(context.total, context.baseTriangles + context.contextTriangles + result.solidTriangles);
      assert.equal(result.state.contextInstances, context.contextInstances);
      assert(context.contextInstances > 1000 && context.contextMaxNearest < 1e-7);
      assert.equal(result.state.activeContextPreserved, true);
      assert.equal(result.state.originalTerrainUntouched, true);
      assert.equal(result.state.groundVerified, true);
      assert.deepEqual(result.state.hidden, []);
      assert.equal(result.state.treeInstances, 5);
      assert(result.solidTriangles > 900000);
      assert(result.samples > 10 && result.maxNearest < 1e-7 && result.contacts > 0);
      assert(result.resourceDisposals.length > 20 && result.resourceDisposals.every(n => n === 1));
      assert.equal(result.byMaterial.jacaranda_tree_trunk, 28744);
      assert.equal(result.byMaterial.jacaranda_tree_branches, 615642);
      assert.equal(result.byMaterial.jacaranda_tree_leaves, 1201217);
      assert.equal(result.byMaterial.boulder_02, 97964 * 3);
    } else if (mode === 'cancel') assert.equal(result.state.status, 'disposed');
    else assert.equal(result.state.status, 'fallback');
  }
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.groundRequests, [], 'removed ground has no network dependency, even with Grass001 blocked');
  report.status = 'PASS'; save();
  console.log('PASS 8 actual-game load/repeat/rock-failure/absent-ground/decode/cancel/timeout/context modes; exact terrain/solids/contact/restoration/disposal');
} catch (e) { report.status = 'FAIL'; report.error = e.stack; save(); throw e; }
finally { clearInterval(watchdog); await browser.close(); }
