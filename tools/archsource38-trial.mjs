import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { launch, open } from './atrium36-browser.mjs';

assert.equal(process.env.ORIGIN, 'http://127.0.0.1:5274', 'explicit owned origin required');
const out = resolve(process.argv[2]);
const corrected = process.argv.includes('--corrected');
mkdirSync(out, { recursive: true });
const report = { origin: process.env.ORIGIN, viewport: [1600, 900],
  renderer: 'headless Chrome SwiftShader; no GPU/FPS or CG acceptance claim', corrected, captures: [], errors: [],
  sources: Object.fromEntries(['tools/courtyard35-convert.mjs', 'public/courtyard35/sponza.bin',
    'public/courtyard35/sponza.gltf', 'public/courtyard35/original/sponza.obj',
    'public/courtyard35/original/sponza.mtl', 'public/courtyard35/original/textures/sponza_arch_diff.png',
    'src/main.js', 'src/assettrial/atriumlight37.js', 'src/dragon/dragon.js', 'src/world/collision.js']
    .map(path => [path, createHash('sha256').update(readFileSync(new URL('../' + path, import.meta.url))).digest('hex')])) };
const save = () => writeFileSync(resolve(out, 'material-witness.json'), JSON.stringify(report, null, 2));
const b = await launch();
try {
  if (process.argv.includes('--warm-browser')) {
    // Keep the same browser's real shader/decoder caches. This is explicitly
    // warm evidence, not a cold-load success or a modified production timeout.
    const warm = await open(b, '/?q=high');
    report.warmup = await warm.evaluate(() => ({ coast: { ...__world.map.coast.state } }));
    save();
    await warm.close();
  }
  const p = await open(b, process.argv.includes('--split-entry') ? '/?q=high' : '/src/assettrial/atrium36.html?q=high');
  p.on('pageerror', e => report.errors.push(e.message));
  report.coast = await p.evaluate(() => ({ ...__world.map.coast.state }));
  save();
  if (process.argv.includes('--split-entry')) await p.evaluate(() => import('/src/assettrial/atrium36.js'));
  await p.waitForFunction('!!__world.map.group.userData.atrium36Enter', { polling: 100, timeout: 60000 });
  report.asset = await p.evaluate(() => {
    __pause(true);
    const g = __world.map.group.getObjectByName('courtyard35-sponza');
    if (g.userData.state.status !== 'loaded') throw Error(JSON.stringify({ asset: g.userData.state, coast: __world.map.coast.state }));
    window.__source38 = g;
    return g.userData.state;
  });
  for (const view of ['default', 'arches']) {
    if (view === 'arches') await p.evaluate(() => {
      const y = __source38.userData.state.origin[1];
      __cam([-472, y + 18, 400], [-420, y + 16, 400]);
    });
    for (const mode of corrected ? ['repaired', 'negative-old-v'] : ['before', 'obj-v-origin']) {
      const toggle = mode === 'obj-v-origin' || mode === 'negative-old-v';
      if (toggle) await p.evaluate(() => {
        __source38.traverse(o => {
          const uv = o.geometry?.attributes.uv;
          if (!uv) return;
          for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
          uv.needsUpdate = true;
        });
      });
      const state = await p.evaluate(() => {
        const { THREE, renderer, scene, camera } = __three;
        renderer.render(scene, camera);
        const samples = [], images = new Map();
        for (let y = 120; y < 850; y += 35) for (let x = 20; x < 1580; x += 35) {
          const ray = new THREE.Raycaster();
          ray.setFromCamera(new THREE.Vector2(x / 1600 * 2 - 1, 1 - y / 900 * 2), camera);
          const h = ray.intersectObject(__source38, true)[0];
          if (!h || h.object.material?.name !== 'arch') continue;
          const m = h.object.material, t = m.map;
          if (!images.has(t)) {
            const c = document.createElement('canvas');
            c.width = t.image.width; c.height = t.image.height;
            const ctx = c.getContext('2d'); ctx.drawImage(t.image, 0, 0);
            images.set(t, { w: c.width, h: c.height, ctx });
          }
          const { w, h: height, ctx } = images.get(t);
          const uv = h.uv.clone(); t.transformUv(uv);
          const pixel = [Math.min(w - 1, Math.floor(uv.x * w)), Math.min(height - 1, Math.floor(uv.y * height))];
          const rgba = Array.from(ctx.getImageData(...pixel, 1, 1).data);
          const reflected = Array.from(ctx.getImageData(pixel[0], height - 1 - pixel[1], 1, 1).data);
          samples.push({ screen: [x, y], object: h.object.name, face: h.faceIndex,
            material: m.name, uv: h.uv.toArray(), textureUv: uv.toArray(), pixel, rgba, reflected,
            normal: h.face.normal.toArray(), world: h.point.toArray() });
        }
        const mats = [];
        __source38.traverse(o => {
          if (o.material?.name === 'arch' && !mats.some(m => m.uuid === o.material.uuid)) {
            const m = o.material, t = m.map;
            mats.push({ uuid: m.uuid, name: m.name, color: m.color.toArray(),
              map: { flipY: t.flipY, channel: t.channel, colorSpace: t.colorSpace,
                offset: t.offset.toArray(), repeat: t.repeat.toArray(), rotation: t.rotation,
                matrix: t.matrix.toArray(), dimensions: [t.image.width, t.image.height] },
              attributes: Object.keys(o.geometry.attributes) });
          }
        });
        return { samples, mats, camera: [camera.position.toArray(), camera.quaternion.toArray(), camera.fov],
          time: __setTime(0), dragon: __dragon.state.position.toArray(),
          lightingTrial: !!__world.map.group.userData.atriumLight37,
          coast: __world.map.coast.state.status, shadow: renderer.shadowMap.enabled,
          shaders: renderer.info.programs.filter(p => p.diagnostics?.runnable === false).length };
      });
      const path = resolve(out, `${mode}-${view}.png`);
      await p.screenshot({ path });
      report.captures.push({ view, mode, state, path,
        sha256: createHash('sha256').update(readFileSync(path)).digest('hex') });
      save();
      assert.equal(state.coast, 'loaded');
      assert.equal(state.shaders, 0);
      assert.equal(state.lightingTrial, false);
      assert.equal(state.shadow, false);
      if (toggle) {
        const before = report.captures.at(-2).state;
        assert.deepEqual(state.camera, before.camera);
        assert.deepEqual(state.dragon, before.dragon);
        assert.equal(state.time, before.time);
        await p.evaluate(() => {
          __source38.traverse(o => {
            const uv = o.geometry?.attributes.uv;
            if (!uv) return;
            for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
            uv.needsUpdate = true;
          });
        });
      }
    }
  }
  assert(report.captures.every(c => c.state.samples.length > 0), 'actual arch ray witnesses');
  if (corrected) {
    for (const view of ['default', 'arches']) {
      const good = report.captures.find(c => c.view === view && c.mode === 'repaired').state.samples;
      const bad = report.captures.find(c => c.view === view && c.mode === 'negative-old-v').state.samples;
      const dark = samples => samples.filter(s => Math.max(...s.rgba.slice(0, 3)) < 40).length;
      assert(dark(good) < good.length * .1, view + ' stone not atlas padding');
      assert(dark(bad) > bad.length * .8, view + ' real negative control restores padding defect');
    }
    report.normalDisposal = await p.evaluate(() => {
      const g = __source38, resources = new Set();
      g.traverse(o => {
        if (o.geometry) resources.add(o.geometry);
        for (const m of [o.material].flat().filter(Boolean)) {
          resources.add(m);
          for (const v of Object.values(m)) if (v?.isTexture) resources.add(v);
        }
      });
      const counts = new Map([...resources].map(r => [r, 0]));
      for (const r of resources) r.addEventListener('dispose', () => counts.set(r, counts.get(r) + 1));
      const before = __world.collision.triCount;
      g.removeFromParent(); g.userData.dispose();
      return { counts: [...counts.values()], status: g.userData.state.status,
        collisionRestored: __world.collision.triCount === before - g.userData.state.collisionTriangles,
        shadow: __three.renderer.shadowMap.enabled,
        creditRemoved: !document.body.textContent.includes('Scene trial:') };
    });
    assert(report.normalDisposal.counts.length > 400 && report.normalDisposal.counts.every(n => n === 1));
    assert(report.normalDisposal.collisionRestored && report.normalDisposal.creditRemoved);
    assert.equal(report.normalDisposal.shadow, false);
    await p.close();
    const context = await open(b, '/src/assettrial/atrium36.html?q=high&atriumLight=trial');
    await context.waitForFunction('!!__world.map.group.userData.atriumLight37', { polling: 100, timeout: 60000 });
    report.context = await context.evaluate(async () => {
      const t = __world.map.group.userData.atriumLight37, { renderer, scene, camera } = __three;
      const g = __world.map.group.getObjectByName('courtyard35-sponza');
      renderer.render(scene, camera);
      let releases = 0;
      t.state.light.shadow.map.addEventListener('dispose', () => releases++);
      const ext = renderer.getContext().getExtension('WEBGL_lose_context');
      const lost = new Promise(r => renderer.domElement.addEventListener('webglcontextlost', r, { once: true }));
      ext.loseContext(); await lost;
      const restored = new Promise(r => renderer.domElement.addEventListener('webglcontextrestored', r, { once: true }));
      setTimeout(() => ext.restoreContext(), 100); await restored;
      t.dispose(); g.userData.dispose();
      return { status: t.state.status, disposals: t.state.disposals, releases,
        asset: g.userData.state.status, tone: renderer.toneMapping, shadow: renderer.shadowMap.enabled };
    });
    assert.deepEqual(report.context, { status: 'disposed', disposals: 1, releases: 1,
      asset: 'disposed', tone: 0, shadow: false });
  }
  assert.equal(report.errors.length, 0);
  report.status = 'PASS';
  save();
} catch (e) {
  report.status = 'FAIL'; report.error = e.stack; save(); throw e;
} finally {
  await b.close();
}
