import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const parentSource = execFileSync('git', ['-C', resolve(new URL('..', import.meta.url).pathname),
  'show', '196fc9f96feba9319cb147f071b5ae92f84c5868:src/rendering/coast-shadows.js'], { encoding: 'utf8' });
const report = { captures: [], checks: [], errors: [], warnings: [], costs: [],
  baseline: '196fc9f96feba9319cb147f071b5ae92f84c5868',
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
    await page.goto(`http://127.0.0.1:5202/?q=high${mode === 'before' ? '' : '&shadows=trial'}`,
      { waitUntil: 'networkidle0', timeout: 90000 });
    await page.waitForFunction('window.__ready', { polling: 100 });
    await page.evaluate(async () => {
      __pause(true);
      await __world.collision.assetsReady;
      __setTime(4.5);
      __teleport(95, __ground(95, 615) + 7, 615, Math.PI);
    });
    const forest = await page.evaluate(async () => {
      const rows = [];
      const { THREE } = __three;
      const matrix = new THREE.Matrix4(), color = new THREE.Color();
      for (const name of ['forest', 'coastShadowForest']) {
        const mesh = __world.map.group.getObjectByName(name);
        if (!mesh) continue;
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, matrix); mesh.getColorAt(i, color);
          rows.push([...matrix.elements, ...color.toArray()].join(','));
        }
      }
      rows.sort();
      const bytes = new TextEncoder().encode(rows.join('\n'));
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      return { count: rows.length, sha256: Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('') };
    });
    report.forests ??= {};
    report.forests[mode] = forest;
    if (mode === 'trial') check('partition preserves every tree transform and colour',
      JSON.stringify(forest) === JSON.stringify(report.forests.before), forest);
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
          intensity: shadow.intensity, localTrees: __coastShadows.localForest?.count ?? 0,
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
      // Ordered, real W-controlled flight across the old east region boundary.
      await page.evaluate(() => {
        __teleport(125, __ground(125, 610) + 12, 610, Math.PI / 2);
        __cam([170, 85, 710], [135, 15, 610]);
      });
      await page.keyboard.down('w');
      const boundary = [];
      for (let i = 0; i < 33; i++) {
        if (i) await page.evaluate(() => __setTime(__setTime(0) + .125));
        const data = await meta();
        const path = resolve(out, `trial-boundary-${String(i).padStart(2, '0')}.png`);
        await page.screenshot({ path });
        boundary.push(data);
        report.captures.push({ mode, view: `boundary-${i}`, path, sha256: hash(path), meta: data });
      }
      await page.keyboard.up('w');
      check('ordered flight traverses smooth region transition',
        boundary.some(d => d.shadow.intensity > .99) &&
        boundary.some(d => d.shadow.intensity > 0 && d.shadow.intensity < .99) &&
        boundary.at(-1).shadow.intensity === 0, boundary.map(d => ({
          position: d.position, intensity: d.shadow.intensity, legacy: d.legacyVisible,
        })));
      await page.evaluate(() => __teleport(95, __ground(95, 615) + 7, 615, Math.PI));
      const cameraBoundary = [];
      for (const distance of [340, 350, 375, 400, 425, 449, 450, 451, 425, 400, 350]) {
        const data = await page.evaluate(distance => {
          const center = __coastShadows.region.getCenter(new __three.THREE.Vector3());
          __cam([center.x, center.y, center.z + distance], center.toArray());
          return { distance, intensity: __coastShadows.shadow.intensity,
            enabled: __three.scene.children.find(o => o.isDirectionalLight).castShadow,
            legacy: __world.map.group.getObjectByName('dragonShadow').visible };
        }, distance);
        cameraBoundary.push(data);
        const path = resolve(out, `trial-camera-${cameraBoundary.length}.png`);
        await page.screenshot({ path });
        report.captures.push({ mode, view: `camera-${cameraBoundary.length}`, path, sha256: hash(path), meta: await meta() });
      }
      check('camera cutoff fades before disabling and restores on return',
        cameraBoundary[0].intensity === 1 && cameraBoundary[3].intensity === .5 &&
        cameraBoundary[6].intensity === 0 && !cameraBoundary[6].enabled &&
        cameraBoundary[6].legacy && cameraBoundary.at(-1).intensity === 1, cameraBoundary);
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
      const lifecycles = await page.evaluate(async parentSource => {
        const { createCoastShadows } = await import('/src/rendering/coast-shadows.js');
        const { THREE, renderer, scene, camera } = __three;
        const sun = scene.children.find(o => o.isDirectionalLight);
        const blob = URL.createObjectURL(new Blob([
          parentSource.replace("import * as THREE from 'three';", 'const THREE = window.__three.THREE;'),
        ], { type: 'text/javascript' }));
        const parent = await import(blob); URL.revokeObjectURL(blob);
        const run = create => {
        const prior = sun.shadow;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFShadowMap;
        renderer.shadowMap.autoUpdate = false;
        renderer.shadowMap.needsUpdate = false;
        sun.castShadow = true;
        prior.mapSize.set(128, 64);
        prior.bias = .0017; prior.normalBias = .23; prior.radius = 2.5;
        prior.intensity = .61; prior.autoUpdate = false; prior.needsUpdate = false;
        Object.assign(prior.camera, { left: -31, right: 47, top: 29, bottom: -19, near: 3, far: 777, zoom: 1.3 });
        prior.camera.updateProjectionMatrix();
        sun.position.set(-312, 198, 241); sun.target.position.set(12, 9, 7);
        sun.updateMatrixWorld(true); sun.target.updateMatrixWorld(true); prior.updateMatrices(sun);
        prior.map = new THREE.WebGLRenderTarget(128, 64);
        prior.mapPass = new THREE.WebGLRenderTarget(32, 16);
        const gl = renderer.getContext();
        renderer.initRenderTarget(prior.map); renderer.initRenderTarget(prior.mapPass);
        const framebuffers = [prior.map, prior.mapPass].map(t => renderer.properties.get(t).__webglFramebuffer);
        const originalTargets = [prior.map, prior.mapPass];
        let originalDisposes = 0, ownedDisposes = 0, forestDisposes = 0;
        originalTargets.forEach(t => t.addEventListener('dispose', () => originalDisposes++));
        const legacy = __world.map.group.getObjectByName('dragonShadow');
        legacy.visible = false; legacy.material.uniforms.uOpacity.value = .173;
        const snapshot = () => ({
          renderer: ['enabled', 'type', 'autoUpdate', 'needsUpdate'].map(k => renderer.shadowMap[k]),
          size: sun.shadow.mapSize.toArray(),
          settings: ['bias', 'normalBias', 'radius', 'intensity', 'autoUpdate', 'needsUpdate'].map(k => sun.shadow[k]),
          camera: sun.shadow.camera.toJSON(),
          cameraWorld: sun.shadow.camera.matrixWorld.toArray(),
          cameraInverse: sun.shadow.camera.matrixWorldInverse.toArray(),
          projection: sun.shadow.camera.projectionMatrix.toArray(),
          shadowMatrix: sun.shadow.matrix.toArray(),
          transforms: [sun, sun.target].map(o => ({
            position: o.position.toArray(), matrix: o.matrix.toArray(), world: o.matrixWorld.toArray(),
            dirty: o.matrixWorldNeedsUpdate,
          })),
          flags: (() => { const a = []; scene.traverse(o => { if (o.isMesh) a.push([o.uuid, o.castShadow, o.receiveShadow]); }); return a; })(),
          cast: sun.castShadow, legacy: [legacy.visible, legacy.material.uniforms.uOpacity.value],
          forest: (() => {
            const f = __world.map.group.getObjectByName('forest');
            return { count: f.count, matrixId: f.instanceMatrix.uuid,
              matrices: Array.from(f.instanceMatrix.array), colors: Array.from(f.instanceColor.array) };
          })(),
        });
        const before = snapshot();
        const trial = create({ renderer, sun,
          sunDir: sun.position.clone().sub(sun.target.position).normalize(),
          map: __world.map, dragon: __dragon });
        trial.update(camera); renderer.render(scene, camera);
        const owned = trial.shadow.map;
        owned.addEventListener('dispose', () => ownedDisposes++);
        trial.localForest?.addEventListener('dispose', () => forestDisposes++);
        const ownedFramebuffer = renderer.properties.get(owned).__webglFramebuffer;
        const active = { isolated: sun.shadow !== prior, map: !!owned,
          localTrees: trial.localForest?.count ?? 0,
          originalFramebuffersLive: framebuffers.every(f => gl.isFramebuffer(f)) };
        trial.dispose();
        const after = snapshot();
        trial.dispose(); trial.update(camera);
        const double = snapshot();
        const result = { before, active, after, double, originalDisposes, ownedDisposes, forestDisposes,
          originalIdentity: sun.shadow === prior && prior.map === originalTargets[0] && prior.mapPass === originalTargets[1],
          originalFramebuffersLive: framebuffers.every(f => gl.isFramebuffer(f)),
          ownedFramebufferDeleted: !gl.isFramebuffer(ownedFramebuffer) };
        // The test owns these two synthetic pre-existing targets, not the trial.
        originalTargets.forEach(t => t.dispose());
        return result;
        };
        return { parent: run(parent.createCoastShadows), current: run(createCoastShadows) };
      }, parentSource);
      report.parentLifecycle = lifecycles.parent;
      const lifecycle = lifecycles.current;
      check('exact parent lifecycle regression reproduced',
        JSON.stringify(lifecycles.parent.before) !== JSON.stringify(lifecycles.parent.after) &&
        (!lifecycles.parent.originalFramebuffersLive || lifecycles.parent.originalDisposes > 0));
      check('nondefault lifecycle restores exact state and double dispose',
        JSON.stringify(lifecycle.before) === JSON.stringify(lifecycle.after) &&
        JSON.stringify(lifecycle.before) === JSON.stringify(lifecycle.double), lifecycle);
      check('prior map and mapPass identity and GPU resources survive',
        lifecycle.originalIdentity && lifecycle.originalDisposes === 0 &&
        lifecycle.active.originalFramebuffersLive && lifecycle.originalFramebuffersLive);
      check('only owned target and bounded instance buffer disposed once',
        lifecycle.active.isolated && lifecycle.active.map && lifecycle.active.localTrees > 0 &&
        lifecycle.active.localTrees <= 96 && lifecycle.ownedDisposes === 1 &&
        lifecycle.forestDisposes === 1 && lifecycle.ownedFramebufferDeleted);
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
