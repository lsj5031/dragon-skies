import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const root = resolve(new URL('..', import.meta.url).pathname);
const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const base = 'a6ec0fadddf8aa9b13335a275b0309fb411b3461';
const fixedBase = '6dabe051f8ccfe622d453d370e1685ced5782de9';
const fixedSource = execFileSync('git', ['-C', root, 'show', `${fixedBase}:src/rendering/coast-shadows.js`], { encoding: 'utf8' });
const oldSource = execFileSync('git', ['-C', root, 'show', `${base}:src/rendering/coast-shadows.js`], { encoding: 'utf8' });
const candidateIndex = process.argv.indexOf('--candidate');
const candidateSource = candidateIndex < 0 ? null : readFileSync(resolve(process.argv[candidateIndex + 1]), 'utf8');
const report = { base, candidateSha256: candidateSource && createHash('sha256').update(candidateSource).digest('hex'), checks: [], captures: [], errors: [], warnings: [],
  measurement: 'Headless Chrome ANGLE Metal. CPU + GL submission, not GPU time or display FPS.',
  sources: Object.fromEntries(['src/main.js', 'src/rendering/coast-shadows.js', 'tools/csm-cost.mjs'].map(p =>
    [p, createHash('sha256').update(readFileSync(resolve(root, p))).digest('hex')])) };
const save = () => writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2));
const check = (name, ok, data) => {
  report.checks.push({ name, passed: !!ok, data }); save(); assert.ok(ok, name);
};
const browser = process.argv.includes('--production') ? null : await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'], protocolTimeout: 90000,
});
try {
  if (process.argv.includes('--production')) {
    const { build } = await import('vite');
    const { readdirSync } = await import('node:fs');
    await build({ root, logLevel: 'warn', plugins: [{
      name: 'trusted-local-base-adapter', enforce: 'pre',
      load(id) { if (id === resolve(root, 'src/rendering/coast-shadows.js')) return oldSource; },
    }], build: { outDir: resolve(out, 'production-base'), copyPublicDir: false, emptyOutDir: false } });
    const inventory = dir => Object.fromEntries(readdirSync(dir).filter(p => p.endsWith('.js')).sort().map(p =>
      [p, createHash('sha256').update(readFileSync(resolve(dir, p))).digest('hex')]));
    const baseline = inventory(resolve(out, 'production-base/assets'));
    const current = inventory(resolve(root, 'dist/assets'));
    assert.deepEqual(current, baseline);
    let candidate;
    if (candidateSource) {
      await build({ root, logLevel: 'warn', plugins: [{
        name: 'measured-dev-only-alternative', enforce: 'pre',
        load(id) { if (id === resolve(root, 'src/rendering/coast-shadows.js')) return candidateSource; },
      }], build: { outDir: resolve(out, 'production-candidate'), copyPublicDir: false, emptyOutDir: false } });
      candidate = inventory(resolve(out, 'production-candidate/assets'));
      assert.deepEqual(candidate, baseline);
    }
    const tag1 = execFileSync('git', ['-C', root, 'rev-parse', '1.0'], {encoding:'utf8'}).trim();
    assert.equal(tag1, '24039b57e67cf7d2cb592a51236e09bbe862c430');
    report.production = { baseline, current, candidate, tag1, byteIdentical: true }; save();
    check('production byte parity with trusted local base and unchanged 1.0', true);
  }
  for (const mode of (process.argv.includes('--production') ? [] : process.argv.includes('--profile') ? ['before'] : ['old', 'before', 'csm', 'fallback'])) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
    await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
    page.on('pageerror', e => report.errors.push({ mode, message: e.message }));
    page.on('console', m => { if (['warn', 'error'].includes(m.type())) report.warnings.push({ mode, message: m.text() }); });
    if (mode === 'fallback') {
      await page.setRequestInterception(true);
      page.on('request', r => r.url().includes('namaqualand_boulder_02.bin') ? r.abort() : r.continue());
    }
    await page.goto(`http://127.0.0.1:5207/?q=high${(['old', 'before'].includes(mode) || candidateSource) ? '' : '&shadows=trial'}`, { waitUntil: 'networkidle0' });
    await page.waitForFunction('window.__ready');
    await page.evaluate(async ({ mode, oldSource, fixedSource, candidateSource }) => {
      __pause(true); await __world.collision.assetsReady; __setTime(4.5);
      if (mode === 'old' || mode === 'before' || candidateSource) {
        const source = mode === 'old' ? fixedSource : mode === 'before' ? oldSource : candidateSource;
        const blob = URL.createObjectURL(new Blob([source.replace(
          "import * as THREE from 'three';", 'const THREE = window.__three.THREE;')
          .replace("from 'three/addons/csm/CSM.js'", "from 'http://127.0.0.1:5207/node_modules/.vite/deps/three_addons_csm_CSM__js.js'")
          .replace("from 'three/addons/csm/CSMShader.js'", "from 'http://127.0.0.1:5207/node_modules/.vite/deps/three_addons_csm_CSMShader__js.js'")], { type: 'text/javascript' }));
        const { createCoastShadows } = await import(blob); URL.revokeObjectURL(blob);
        window.__trialFactory = createCoastShadows;
        const { renderer, scene, THREE } = __three;
        const sun = scene.children.find(o => o.isDirectionalLight);
        window.__coastShadows = createCoastShadows({ renderer, scene, camera: __three.camera, sun,
          sunDir: sun.position.clone().normalize(), map: __world.map, dragon: __dragon });
        const raw = renderer.render.bind(renderer);
        renderer.render = (scene, camera) => { __coastShadows.update(camera); raw(scene, camera); };
        window.__rawRender = raw;
      } else window.__rawRender = __three.renderer.render.bind(__three.renderer);
      __teleport(95, __ground(95, 615) + 7, 615, Math.PI);
    }, { mode, oldSource, fixedSource, candidateSource });
    const state = () => page.evaluate(() => ({
      time: __setTime(0), position: __dragon.state.position.toArray(),
      camera: [__three.camera.position.toArray(), __three.camera.quaternion.toArray(), __three.camera.fov],
      intensity: __coastShadows.csm?.lights.map(l => l.shadow.intensity) ?? __coastShadows.shadow.intensity,
      trees: __coastShadows.batches?.filter(b => b.castShadow).reduce((n, b) => n + (b.isBatchedMesh ? (() => {
        const {THREE}=__three, m=new THREE.Matrix4(), s=new THREE.Sphere();
        const fs=__coastShadows.csm.lights.map(l=>new THREE.Frustum().setFromProjectionMatrix(
          new THREE.Matrix4().multiplyMatrices(l.shadow.camera.projectionMatrix,l.shadow.camera.matrixWorldInverse)));
        let count=0;
        for(let i=0;i<b.instanceCount;i++) { b.getMatrixAt(i,m); m.premultiply(b.matrixWorld);
          s.copy(__world.map.group.getObjectByName('forest').geometry.boundingSphere).applyMatrix4(m);
          if(fs.some(f=>f.intersectsSphere(s))) count++;
        } return count;
      })() : b.count), 0) ?? __coastShadows.localForest.count,
      batches: __coastShadows.batches?.filter(b => b.castShadow).length,
      shaders: __three.renderer.info.programs.filter(p => p.diagnostics?.runnable === false).length,
      memory: { ...__three.renderer.info.memory }, coast: __world.map.coast.state,
    }));
    const shot = async name => {
      const path = resolve(out, `${mode}-${name}.png`);
      await page.screenshot({ path });
      const row = { mode, name, path, sha256: createHash('sha256').update(readFileSync(path)).digest('hex'), state: await state() };
      report.captures.push(row); save(); return path;
    };

    const profile = async name => {
      const data = await page.evaluate(() => {
        const { renderer, scene, camera } = __three;
        const draw = () => { __coastShadows.update(camera); __rawRender(scene, camera); };
        for (let i = 0; i < 12; i++) draw();
        const distribution = values => {
          const sorted = [...values].sort((a,b) => a-b);
          return { samples: values, min: sorted[0], median: sorted[Math.floor(sorted.length/2)],
            p95: sorted[Math.min(sorted.length-1, Math.floor(sorted.length*.95))], max: sorted.at(-1) };
        };
        const cpu = [], update = [], shadow = [], receiverOff = [];
        const shadowRender = renderer.shadowMap.render;
        let shadowMs = 0;
        renderer.shadowMap.render = function (...args) {
          const start = performance.now(); const result = shadowRender.apply(this, args);
          shadowMs += performance.now() - start; return result;
        };
        for (let b = 0; b < 9; b++) {
          let u = 0; shadowMs = 0; const start = performance.now();
          for (let i = 0; i < 12; i++) {
            const t = performance.now(); __coastShadows.update(camera); u += performance.now()-t;
            __rawRender(scene, camera);
          }
          cpu.push((performance.now()-start)/12); update.push(u/12); shadow.push(shadowMs/12);
        }
        renderer.shadowMap.render = shadowRender;
        const direct = renderer.renderBufferDirect, passes = {}, objects = new Map(), culling = [];
        renderer.renderBufferDirect = function (cam, s, geometry, material, object, group) {
          const key = cam === camera ? 'main' : 'shadow-' + (__coastShadows.csm?.lights.findIndex(l => l.shadow.camera === cam) ?? 0);
          if (object.isBatchedMesh) {
            const { THREE } = __three;
            const source = __world.map.group.getObjectByName('forest').geometry;
            source.computeBoundingSphere();
            const frustum = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4()
              .multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(object.matrixWorld));
            const matrix = new THREE.Matrix4(), sphere = new THREE.Sphere(), expected = [];
            for(let i=0;i<object.instanceCount;i++) {
              object.getMatrixAt(i,matrix); sphere.copy(source.boundingSphere).applyMatrix4(matrix);
              if(frustum.intersectsSphere(sphere)) expected.push(i);
            }
            const actual = Array.from(object._indirectTexture.image.data.slice(0,object._multiDrawCount));
            culling.push({ pass:key, sourceTrees:object.instanceCount, expected:expected.length, actual:actual.length,
              exactFullSphereSelection: JSON.stringify(expected) === JSON.stringify(actual),
              boundsMatch: object.getBoundingSphereAt(0,new THREE.Sphere()).equals(source.boundingSphere) });
          }
          const before = { ...renderer.info.render }; const start = performance.now();
          const result = direct.call(this, cam, s, geometry, material, object, group);
          const delta = { calls: renderer.info.render.calls-before.calls,
            triangles: renderer.info.render.triangles-before.triangles, cpuMs: performance.now()-start };
          passes[key] ??= { calls: 0, triangles: 0, cpuMs: 0 };
          for (const k of Object.keys(delta)) passes[key][k] += delta[k];
          const owner = key + ':' + (object.name || object.type + '/' + material.type);
          const row = objects.get(owner) ?? { owner, calls: 0, triangles: 0, cpuMs: 0 };
          for (const k of Object.keys(delta)) row[k] += delta[k];
          objects.set(owner, row); return result;
        };
        renderer.info.autoReset = false; renderer.info.reset(); draw();
        const allPasses = { ...renderer.info.render };
        renderer.info.autoReset = true; renderer.renderBufferDirect = direct;
        // Receiver-only CPU diagnostic. Shadow draws remain enabled and unchanged.
        const flags = []; scene.traverse(o => { if (o.isMesh) { flags.push([o,o.receiveShadow]); o.receiveShadow=false; } });
        const drawReceiverOff = () => { __coastShadows.update(camera);
          flags.forEach(([o])=>o.receiveShadow=false); __rawRender(scene,camera); };
        for (let i=0;i<4;i++) drawReceiverOff();
        for (let b=0;b<5;b++) { const t=performance.now(); for(let i=0;i<12;i++) drawReceiverOff(); receiverOff.push((performance.now()-t)/12); }
        flags.forEach(([o,flag])=>o.receiveShadow=flag); draw();
        const gl=renderer.getContext();
        return { cpuSubmissionMs: distribution(cpu), adapterUpdateMs: distribution(update),
          shadowSubmissionMs: distribution(shadow), receiverOffCpuMs: distribution(receiverOff),
          allPasses, passes, culling, multiDrawAvailable: renderer.extensions.has('WEBGL_multi_draw'), owners: [...objects.values()].sort((a,b)=>b.triangles-a.triangles),
          gpuTimerAvailable: !!gl.getExtension('EXT_disjoint_timer_query_webgl2'),
          gpuTime: null, fps: null, memory: {...renderer.info.memory} };
      });
      report.profiles ??= {}; report.profiles[mode] ??= {}; report.profiles[mode][name] = data; save();
      if (data.culling.length) check(`${mode} ${name} uses exact original full-tree sphere selection in every pass`,
        data.culling.every(c=>c.exactFullSphereSelection && c.boundsMatch));
    };

    for (const [name, pos, target] of [
      ['normal', [150, 54, 700], [62, 18, 582]],
      ['backlit', [-65, 38, 688], [65, 12, 605]],
    ]) {
      await page.evaluate(({ pos, target }) => __cam(pos, target), { pos, target });
      await shot(name);
      await profile(name);
    }
    if (process.argv.includes('--profile')) { await page.close(); continue; }
    check(`${mode} compiled actual game shaders`, (await state()).shaders === 0);
    if (mode === 'fallback') {
      check('failed scan procedural fallback renders under CSM', (await state()).coast.status === 'fallback');
      await page.close(); continue;
    }
    await page.evaluate(() => {
      __teleport(125, __ground(125, 610) + 12, 610, Math.PI / 2);
      __cam([170, 85, 710], [135, 15, 610]);
    });
    await page.keyboard.down('w');
    for (let i = 0; i <= 32; i++) {
      if (i) await page.evaluate(() => __setTime(__setTime(0) + .125));
      if (![0, 10, 20, 32].includes(i)) continue;
      await shot(`boundary-${i}`);
      if (i === 32) await profile('boundary-32');
      // Identical frozen frame, only shadow intensity changes, no blob.
      for (const probe of ['full', 'off']) {
        await page.evaluate(probe => {
          const trial = __coastShadows, { scene, camera } = __three;
          const legacy = __world.map.group.getObjectByName('dragonShadow');
          legacy.visible = false;
          if (trial.csm) trial.csm.lights.forEach(l => { l.shadow.intensity = probe === 'full' ? 1 : 0; });
          else {
            const sun = scene.children.find(o => o.isDirectionalLight);
            sun.castShadow = true; trial.shadow.intensity = probe === 'full' ? 1 : 0;
          }
          __rawRender(scene, camera);
        }, probe);
        await shot(`boundary-${i}-${probe}`);
      }
      await page.evaluate(() => {
        __coastShadows.csm?.lights.forEach(l => { l.shadow.intensity = 1; });
        __cam([170, 85, 710], [135, 15, 610]);
      });
    }
    await page.keyboard.up('w');
    const boundary = report.captures.filter(c => c.mode === mode && /^boundary-\d+$/.test(c.name));
    if (mode === 'old') check('RED old static environment shadow switches off', boundary.at(-1).state.intensity === 0, boundary.map(c => c.state));
    else {
      const old = report.captures.filter(c => c.mode === 'old' && /^boundary-\d+$/.test(c.name));
      check('ordered flight identical time position camera', boundary.every((c, i) =>
        ['time', 'position', 'camera'].every(k => JSON.stringify(c.state[k]) === JSON.stringify(old[i].state[k]))));
      check('GREEN static shadow intensity independent of dragon crossing', boundary.every(c =>
        c.state.intensity.every(n => n === 1)), boundary.map(c => c.state));
      check('spatial forest casters bounded below all map', boundary.every(c => c.state.trees > 58 && c.state.trees < 1665));
    }
    await page.evaluate(() => __teleport(95, __ground(95, 615) + 7, 615, Math.PI));
    for (const distance of [350, 400, 450, 350]) {
      await page.evaluate(d => __cam([65, 33, 587.5 + d], [65, 33, 587.5]), distance);
      await shot(`camera-${distance}-${report.captures.length}`);
    }
    const camera = report.captures.filter(c => c.mode === mode && c.name.startsWith('camera-'));
    check(`${mode} exact camera return pixels`, camera[0].sha256 === camera.at(-1).sha256);
    for (const x of [0, 100, 200, 0]) {
      await page.evaluate(x => __cam([150 + x, 54, 700], [62 + x, 18, 582]), x);
      await shot(`coverage-${x}-${report.captures.length}`);
      if (x === 200) await profile('coverage-200');
    }
    const cost = await page.evaluate(() => {
      const { renderer, scene, camera } = __three;
      for (let i = 0; i < 4; i++) { __coastShadows.update(camera); __rawRender(scene, camera); }
      const batchesMs = [];
      for (let batch = 0; batch < 5; batch++) {
        const start = performance.now();
        for (let i = 0; i < 8; i++) { __coastShadows.update(camera); __rawRender(scene, camera); }
        batchesMs.push((performance.now() - start) / 8);
      }
      renderer.info.autoReset = false; renderer.info.reset();
      __rawRender(scene, camera);
      const allPasses = { ...renderer.info.render };
      renderer.info.autoReset = true;
      return { batchesMs, allPasses, memory: { ...renderer.info.memory }, programs: renderer.info.programs.length };
    });
    report.costs ??= {}; report.costs[mode] = cost; save();
    if (mode === 'csm') {
      const lifecycle = await page.evaluate(async () => {
        __coastShadows.dispose(); __coastShadows.dispose();
        const createCoastShadows = window.__trialFactory ?? (await import('/src/rendering/coast-shadows.js')).createCoastShadows;
        const { THREE, renderer, scene, camera } = __three;
        const sun = scene.children.find(o => o.isDirectionalLight);
        const chunks = { ...THREE.ShaderChunk };
        const prior = sun.shadow;
        Object.assign(renderer.shadowMap, { enabled: true, type: THREE.PCFShadowMap, autoUpdate: false, needsUpdate: false });
        sun.castShadow = true; sun.visible = true;
        prior.map = new THREE.WebGLRenderTarget(128, 64); prior.mapPass = new THREE.WebGLRenderTarget(32, 16);
        const targets = [prior.map, prior.mapPass], gl = renderer.getContext();
        targets.forEach(t => renderer.initRenderTarget(t));
        const fbs = targets.map(t => renderer.properties.get(t).__webglFramebuffer);
        let priorDisposes = 0; targets.forEach(t => t.addEventListener('dispose', () => priorDisposes++));
        const material = __world.map.terrain.material;
        const hook = material.onBeforeCompile, key = material.customProgramCacheKey, defines = material.defines;
        const snapshot = () => ({
          renderer: ['enabled', 'type', 'autoUpdate', 'needsUpdate'].map(k => renderer.shadowMap[k]),
          sun: [sun.visible, sun.castShadow, sun.intensity, sun.color.getHexString(), sun.position.toArray(), sun.target.position.toArray()],
          shadow: [prior.bias, prior.normalBias, prior.mapSize.toArray(), prior.camera.toJSON()],
          forest: (() => { const f = __world.map.group.getObjectByName('forest'); return [f.visible, f.count, Array.from(f.instanceMatrix.array)]; })(),
        });
        const before = snapshot();
        const trial = createCoastShadows({ renderer, scene, camera, sun,
          sunDir: sun.position.clone().sub(sun.target.position).normalize(), map: __world.map });
        // Late material with an observable pre-existing compile hook.
        let originalCompiles = 0;
        const lateMat = new THREE.MeshStandardMaterial({ color: 0xff8844 });
        lateMat.defines = { KEEP_ME: 7 };
        const lateDefines = lateMat.defines;
        lateMat.onBeforeCompile = shader => { originalCompiles++; shader.uniforms.originalMarker = { value: 17 }; };
        const lateHook = lateMat.onBeforeCompile;
        const late = new THREE.Mesh(new THREE.SphereGeometry(2), lateMat);
        late.position.copy(__dragon.state.position); scene.add(late);
        trial.update(); renderer.render(scene, camera);
        const lateComposed = originalCompiles > 0 && trial.csm.shaders.get(lateMat)?.uniforms.originalMarker.value === 17 &&
          !!trial.csm.shaders.get(lateMat)?.uniforms.CSM_cascades;
        const owned = trial.csm.lights.map(l => l.shadow.map);
        const ownedFbs = owned.map(t => renderer.properties.get(t).__webglFramebuffer);
        const disposes = owned.map(() => 0), batchDisposes = trial.batches.map(() => 0);
        owned.forEach((t, i) => t.addEventListener('dispose', () => disposes[i]++));
        trial.batches.forEach((b, i) => (b.isBatchedMesh ? b.geometry : b).addEventListener('dispose', () => batchDisposes[i]++));
        let duplicateRejected = false;
        try { createCoastShadows({ renderer, scene, camera, sun, sunDir: new THREE.Vector3(0, 1, 0), map: __world.map }); }
        catch { duplicateRejected = true; }
        const active = { chunksUnchanged: Object.keys(chunks).every(k => chunks[k] === THREE.ShaderChunk[k]),
          colors: trial.csm.lights.map(l => [l.intensity, l.color.getHexString()]),
          sunHidden: !sun.visible, lateComposed, duplicateRejected,
          priorLive: fbs.every(f => gl.isFramebuffer(f)),
          materialCount: trial.materials.size, batches: trial.batches.length,
          distinctOriginalShaderKeys: material.customProgramCacheKey() !== lateMat.customProgramCacheKey(),
          terrainBankUniformPreserved: !!renderer.properties.get(material).uniforms.uBankTexture };
        trial.dispose(); const after = snapshot(); trial.dispose();
        const result = { before, after, double: snapshot(), active, disposes, batchDisposes, priorDisposes,
          identity: sun.shadow === prior && prior.map === targets[0] && prior.mapPass === targets[1],
          priorLive: fbs.every(f => gl.isFramebuffer(f)), ownedDeleted: ownedFbs.every(f => !gl.isFramebuffer(f)),
          restoredHooks: material.onBeforeCompile === hook && material.customProgramCacheKey === key && material.defines === defines &&
            lateMat.onBeforeCompile === lateHook && lateMat.defines === lateDefines,
          chunksRestored: Object.keys(chunks).every(k => chunks[k] === THREE.ShaderChunk[k]) };
        const cycles = [];
        for (let i = 0; i < 3; i++) {
          const again = createCoastShadows({ renderer, scene, camera, sun,
            sunDir: sun.position.clone().sub(sun.target.position).normalize(), map: __world.map });
          again.update(); renderer.render(scene, camera);
          const width = again.csm.lights[0].shadow.camera.right;
          const fov = camera.fov; camera.fov += 5; camera.updateProjectionMatrix();
          again.update(); renderer.render(scene, camera);
          const projectionUpdated = again.csm.lights[0].shadow.camera.right !== width;
          camera.fov = fov; camera.updateProjectionMatrix();
          again.update();
          const forest = __world.map.group.getObjectByName('forest');
          const rows = mesh => Array.from({ length: mesh.isBatchedMesh ? mesh.instanceCount : mesh.count }, (_, i) => {
            const matrix = new THREE.Matrix4(), color = new THREE.Color();
            mesh.getMatrixAt(i, matrix); mesh.getColorAt(i, color);
            return [...matrix.elements, ...color.toArray()].join(',');
          });
          const forestParity = JSON.stringify(rows(forest).sort()) ===
            JSON.stringify(again.batches.flatMap(rows).sort());
          again.dispose(); renderer.render(scene, camera);
          cycles.push({ projectionUpdated, forestParity, memory: { ...renderer.info.memory },
            programs: renderer.info.programs.length });
        }
        result.cycles = cycles;
        targets.forEach(t => t.dispose()); prior.map = null; prior.mapPass = null;
        late.removeFromParent(); late.geometry.dispose(); lateMat.dispose();
        return result;
      });
      report.lifecycle = lifecycle; save();
      check('late loaded original and CSM shader hooks both execute', lifecycle.active.lateComposed);
      check('original shader variants keep distinct cache keys and terrain textures',
        lifecycle.active.distinctOriginalShaderKeys && lifecycle.active.terrainBankUniformPreserved);
      check('solar replacement preserves intensity color without original sun', lifecycle.active.sunHidden &&
        lifecycle.active.colors.every(c => JSON.stringify(c) === JSON.stringify([2.85, 'ffe2b4'])));
      check('global shader chunks never change, duplicate owner rejected', lifecycle.active.chunksUnchanged &&
        lifecycle.chunksRestored && lifecycle.active.duplicateRejected);
      check('exact nondefault restore and double dispose', JSON.stringify(lifecycle.before) === JSON.stringify(lifecycle.after) &&
        JSON.stringify(lifecycle.before) === JSON.stringify(lifecycle.double) && lifecycle.restoredHooks);
      check('prior GPU targets survive, owned targets and batches released once', lifecycle.identity &&
        lifecycle.priorLive && lifecycle.active.priorLive && lifecycle.priorDisposes === 0 &&
        lifecycle.ownedDeleted && lifecycle.disposes.every(n => n === 1) && lifecycle.batchDisposes.every(n => n === 1));
      check('reentry renders, FOV updates, every tree matrix and color preserved', lifecycle.cycles.every(c =>
        c.projectionUpdated && c.forestParity));
      check('three reentry cycles have bounded GPU memory and program count',
        JSON.stringify(lifecycle.cycles[1]) === JSON.stringify(lifecycle.cycles[2]), lifecycle.cycles);
    }
    await page.close();
  }
  if (!process.argv.includes('--production')) check('no runtime or shader errors', !report.errors.length && !report.warnings.some(w => /THREE.WebGLProgram|VALIDATE_STATUS|Shader Error/.test(w.message)));
} catch (e) { report.failure = e.stack; process.exitCode = 1; }
finally { save(); await browser?.close(); }
console.log(JSON.stringify({ checks: report.checks.length, failure: report.failure, costs: report.costs }));
