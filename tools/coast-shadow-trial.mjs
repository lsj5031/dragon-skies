import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const report = { captures: [], checks: [], errors: [], warnings: [], costs: [],
  baseline: '924cf6bff7fd79431c8de2a24e268126d514830f',
  measurement: 'Headless Metal, deterministic actual game. CPU + GL submission only, not FPS or sustained GPU performance.',
  sources: Object.fromEntries(['src/main.js', 'src/rendering/coast-shadows.js',
    'src/world/map.js', 'src/world/collision.js', 'src/dragon/dragon.js',
    'src/world/coastal-material.js', 'tools/coast-shadow-trial.mjs'].map(p =>
    [p, hash(new URL(`../${p}`, import.meta.url))])) };
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'],
  protocolTimeout: 90000,
});
const check = (name, passed, data) => {
  report.checks.push({ name, passed, data });
  assert.ok(passed, name);
};
try {
  for (const mode of ['before', 'trial', 'fallback']) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
    await page.evaluateOnNewDocument(() => { window.requestAnimationFrame = () => 0; });
    page.on('pageerror', e => report.errors.push({ mode, message: e.message }));
    page.on('console', m => {
      if (['error', 'warn'].includes(m.type())) report.warnings.push({ mode, message: m.text() });
    });
    if (mode === 'fallback') {
      await page.setRequestInterception(true);
      page.on('request', r => r.url().includes('namaqualand_boulder_02.bin') ? r.abort() : r.continue());
    }
    await page.goto(`http://127.0.0.1:5201/?q=high${mode === 'before' ? '' : '&shadows=trial'}`,
      { waitUntil: 'networkidle0', timeout: 90000 });
    await page.waitForFunction('window.__ready', { polling: 100 });
    await page.evaluate(async () => {
      __pause(true);
      await __world.collision.assetsReady;
      __setTime(4.5);
      __teleport(95, __ground(95, 615) + 7, 615, Math.PI);
    });
    const meta = () => page.evaluate(() => {
      const { scene, camera, renderer, THREE } = __three;
      const sun = scene.children.find(o => o.isDirectionalLight);
      const shadow = __coastShadows?.shadow;
      return {
        time: __setTime(0), position: __dragon.state.position.toArray(),
        controls: { ...__dragon.instance.controls },
        camera: { position: camera.position.toArray(), quaternion: camera.quaternion.toArray(), fov: camera.fov },
        lights: scene.children.filter(o => o.isLight).map(o => ({
          type: o.type, intensity: o.intensity, color: o.color.getHexString(),
          direction: o.target ? o.position.clone().sub(o.target.position).normalize().toArray().map(n => +n.toFixed(10)) : null,
        })),
        shadow: shadow ? { size: shadow.mapSize.toArray(),
          frustum: ['left', 'right', 'top', 'bottom', 'near', 'far'].map(k => shadow.camera[k]),
          bias: shadow.bias, normalBias: shadow.normalBias,
          map: !!shadow.map, textureType: shadow.map?.texture.type,
          depth: shadow.map?.depthBuffer, enabled: sun.castShadow,
          texelMetres: (shadow.camera.right - shadow.camera.left) / shadow.mapSize.x } : null,
        memory: { ...renderer.info.memory }, render: { ...renderer.info.render },
        programs: renderer.info.programs.length,
        failedPrograms: renderer.info.programs.filter(p => p.diagnostics?.runnable === false).length,
        legacyVisible: __world.map.group.getObjectByName('dragonShadow').visible,
        coast: __world.map.coast.state,
        dragonMeshes: (() => { let n = 0; __dragon.instance.group.traverse(o => { if (o.castShadow) n++; }); return n; })(),
        gl: renderer.getContext().getParameter(renderer.getContext().VERSION),
      };
    });
    const views = mode === 'fallback' ? { fallback: [[150, 54, 700], [62, 18, 582]] } : {
      normal: [[150, 54, 700], [62, 18, 582]],
      reverse: [[-80, 48, 500], [60, 17, 580]],
      backlit: [[-65, 38, 688], [65, 12, 605]],
      contact: [[120, 35, 640], [95, 12, 610]],
      overhead: [[65, 150, 638], [65, 0, 610]],
    };
    for (const [view, [position, target]] of Object.entries(views)) {
      await page.evaluate(({ position, target }) => __cam(position, target), { position, target });
      const data = await meta();
      const path = resolve(out, `${mode}-${view}.png`);
      await page.screenshot({ path });
      report.captures.push({ mode, view, path, sha256: hash(path), meta: data });
      check(`${mode}/${view} shaders compile`, data.failedPrograms === 0);
      if (mode === 'trial') {
        const prior = report.captures.find(c => c.mode === 'before' && c.view === view).meta;
        for (const key of ['time', 'position', 'controls', 'camera', 'lights'])
          assert.deepEqual(data[key], prior[key], `matched ${view}/${key}`);
        check(`matched ${view} camera/sun/time/pose`, true);
        check(`${view} actual depth map, hero casters, no legacy blob`,
          !!data.shadow.map && data.dragonMeshes > 0 && !data.legacyVisible);
        const before = readFileSync(report.captures.find(c => c.mode === 'before' && c.view === view).path);
        const after = readFileSync(path);
        const pixels = await page.evaluate(async ({ before, after }) => {
          const load = async data => {
            const image = new Image(); image.src = `data:image/png;base64,${data}`; await image.decode();
            const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
            const ctx = canvas.getContext('2d'); ctx.drawImage(image, 0, 0);
            return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          };
          const a = await load(before), b = await load(after);
          let changed = 0, darker = 0, brighter = 0, sum = 0;
          for (let i = 0; i < a.length; i += 4) {
            const delta = b[i] + b[i + 1] + b[i + 2] - a[i] - a[i + 1] - a[i + 2];
            if (Math.abs(delta) > 9) { changed++; if (delta < 0) darker++; else brighter++; }
            sum += Math.abs(delta);
          }
          return { changed, darker, brighter, meanChannelDelta: sum / (a.length / 4 * 3) };
        }, { before: before.toString('base64'), after: after.toString('base64') });
        check(`${view} rendered pixels change`, pixels.changed > 100, pixels);
      }
    }
    if (mode !== 'fallback') {
      await page.evaluate(() => __cam([95, 70, 635], [100, 10, 610]));
      await page.keyboard.down('w');
      for (const offset of [0, .25, .5, .75]) {
        if (offset) await page.evaluate(() => __setTime(__setTime(0) + .25));
        const data = await meta();
        const path = resolve(out, `${mode}-move-${offset}.png`);
        await page.screenshot({ path });
        report.captures.push({ mode, view: `move-${offset}`, path, sha256: hash(path), meta: data });
        if (mode === 'trial') {
          const prior = report.captures.find(c => c.mode === 'before' && c.view === `move-${offset}`).meta;
          for (const key of ['time', 'position', 'controls', 'camera', 'lights'])
            assert.deepEqual(data[key], prior[key], `matched motion/${offset}/${key}`);
        }
      }
      await page.keyboard.up('w');
      const cost = await page.evaluate(() => {
        const { renderer, scene, camera } = __three;
        for (let i = 0; i < 3; i++) renderer.render(scene, camera);
        const batches = [];
        for (let batch = 0; batch < 5; batch++) {
          const start = performance.now();
          for (let i = 0; i < 8; i++) renderer.render(scene, camera);
          batches.push((performance.now() - start) / 8);
        }
        renderer.info.autoReset = false; renderer.info.reset();
        renderer.render(scene, camera);
        const allPasses = { ...renderer.info.render };
        renderer.info.autoReset = true;
        return { batchesMs: batches, render: { ...renderer.info.render },
          allPasses, memory: { ...renderer.info.memory }, programs: renderer.info.programs.length };
      });
      report.costs.push({ mode, ...cost });
      await page.keyboard.press('e');
      await page.evaluate(() => __setTime(__setTime(0) + 6));
      for (const view of ['side2', 'three', 'threeBack', 'top', 'front']) {
        await page.evaluate(view => __view(view, 16, 45, true), view);
        const data = await meta();
        const path = resolve(out, `${mode}-landed-${view}.png`);
        await page.screenshot({ path });
        report.captures.push({ mode, view: `landed-${view}`, path, sha256: hash(path), meta: data });
        if (mode === 'trial') {
          const prior = report.captures.find(c => c.mode === 'before' && c.view === `landed-${view}`).meta;
          for (const key of ['time', 'position', 'controls', 'camera', 'lights'])
            assert.deepEqual(data[key], prior[key], `matched landed/${view}/${key}`);
        }
      }
    }
    if (mode === 'trial') {
      const disposal = await page.evaluate(() => {
        const { renderer } = __three;
        const before = renderer.info.memory.textures;
        __coastShadows.dispose(); __coastShadows.dispose();
        __cam([150, 54, 700], [62, 18, 582]);
        let casts = 0; __three.scene.traverse(o => { if (o.castShadow) casts++; });
        return { before, after: renderer.info.memory.textures, enabled: renderer.shadowMap.enabled, casts };
      });
      check('idempotent disposal releases map and flags', !disposal.enabled && disposal.casts === 0 &&
        disposal.after < disposal.before, disposal);
    }
    if (mode === 'fallback') {
      const data = await meta();
      check('failed scan fallback gets real shadows', data.coast.status === 'fallback' &&
        data.shadow.map && data.failedPrograms === 0, data.coast);
    }
    await page.close();
    writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2));
  }
  check('no runtime exceptions', report.errors.length === 0, report.errors);
} catch (e) {
  report.failure = e.stack;
  process.exitCode = 1;
} finally {
  writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2));
  await browser.close();
}
console.log(JSON.stringify({ checks: report.checks.length, failed: report.failure, costs: report.costs }));
