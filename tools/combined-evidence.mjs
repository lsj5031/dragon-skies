import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const root = resolve(new URL('..', import.meta.url).pathname);
const out = resolve(process.argv[2]);
const origin = 'http://127.0.0.1:5210';
mkdirSync(out, { recursive: true });
const report = { checks: [], captures: [], runs: [], errors: [], warnings: [],
  base: 'ae862f7a5b24b59913da38e3a0faebe79baa37d1',
  sources: Object.fromEntries(['src/main.js', 'src/rendering/coast-shadows.js',
    'src/world/map.js', 'src/world/collision.js', 'src/world/coastal-vegetation.js',
    'tools/combined-evidence.mjs'].map(p =>
    [p, createHash('sha256').update(readFileSync(resolve(root, p))).digest('hex')])) };
const save = () => writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2));
const progress = stage => {
  appendFileSync(resolve(out, 'progress.jsonl'), JSON.stringify({ utc: new Date().toISOString(), stage }) + '\n');
  save();
};
const check = (name, ok, data) => {
  report.checks.push({ name, passed: !!ok, data }); save(); assert.ok(ok, name);
};
const distribution = raw => {
  const a = [...raw].sort((a, b) => a - b), n = a.length;
  return { raw, n, mean: a.reduce((s, x) => s + x, 0) / n,
    p50: a[Math.floor(n * .5)], p95: a[Math.floor(n * .95)],
    p99: a[Math.floor(n * .99)], max: a.at(-1),
    over16_67: a.filter(x => x > 16.67).length,
    over25: a.filter(x => x > 25).length, over50: a.filter(x => x > 50).length };
};

if (process.argv.includes('--retention')) {
  // Existing display-luminance mask, not irradiance. Hero/HUD excluded.
  const result = execFileSync('python3', ['-c', String.raw`
import json, sys
from pathlib import Path
from PIL import Image
p = Path(sys.argv[1])
r = json.loads((p / 'report.json').read_text())
roi = (30, 120, 1030, 550)
def pixels(mode, name):
    c = next(c for c in r['captures'] if c['mode'] == mode and c['name'] == name)
    return list(Image.open(c['path']).convert('RGB').crop(roi).getdata())
def luma(p):
    return .2126*p[0] + .7152*p[1] + .0722*p[2]
rows = []
for mode in ['old', 'csm']:
    for frame in [0, 10, 20, 32]:
        name = f'boundary-{frame}'
        actual, full, off = [pixels(mode, name+s) for s in ['', '-full', '-off']]
        mask = [i for i, (f, o) in enumerate(zip(full, off)) if luma(o)-luma(f) > 3]
        kept = sum(luma(off[i])-luma(actual[i]) > 3 for i in mask)
        rows.append(dict(mode=mode, frame=frame, fullPixels=len(mask), retained=kept,
                         fraction=kept/len(mask) if mask else None))
result = dict(roi=roi, threshold=3, space='display weighted RGB luminance, not irradiance', rows=rows)
(p / 'retention.json').write_text(json.dumps(result, indent=2))
assert all(x['fullPixels'] > 0 and x['fraction'] == 1 for x in rows if x['mode'] == 'csm')
assert next(x for x in rows if x['mode'] == 'old' and x['frame'] == 32)['retained'] == 0
print(json.dumps(result))
`, out], { encoding: 'utf8' });
  console.log(result); process.exit(0);
}

// Execute the existing gates, changing only the assigned origin, combined URL,
// output and module-root plumbing. Their assertions and thresholds stay intact.
if (process.argv.includes('--reuse') || process.argv.includes('--flight') || process.argv.includes('--asset-lifecycle')) {
  const flight = process.argv.includes('--flight');
  const lifecycle = process.argv.includes('--asset-lifecycle');
  const file = flight ? 'trunk-collision-flight.mjs' : lifecycle ? 'vegetation-mature-checks.mjs' : 'csm-trial.mjs';
  let source = readFileSync(resolve(root, 'tools', file), 'utf8');
  const originalSha256 = createHash('sha256').update(source).digest('hex');
  source = source.replace("const root = resolve(new URL('..', import.meta.url).pathname);", `const root = ${JSON.stringify(root)};`)
    .replace("const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');", `const root = ${JSON.stringify(root)};`)
    .replace('const out = resolve(process.argv[2])', `const out = ${JSON.stringify(out)}`)
    .replaceAll('http://127.0.0.1:5205/', `${origin}/`)
    .replace('http://127.0.0.1:${port}', origin);
  if (lifecycle) source = `const root = ${JSON.stringify(root)};\n` +
    source.replace('/?q=high${mode ===', '/?q=high&shadows=trial${mode ===')
      .replace('hash(new URL(`../${p}`, import.meta.url))', 'hash(resolve(root, p))');
  else if (flight) source = source.replace('/?q=high&vegetation=mature`', '/?q=high&vegetation=mature&shadows=trial`');
  else source = source.replace('/?q=high${', '/?q=high&vegetation=mature${');
  source = source.replace("body: ''", "body: 'export const createHotContext = () => ({ on(){}, accept(){}, dispose(){} });'");
  source = source.replace("waitForFunction('window.__ready');", "waitForFunction('window.__ready', { polling: 100, timeout: 90000 });");
  // The stdin replay can retain Node/CDP handles after its own browser.close.
  // Exit only after the original finally/cleanup and preserve assertion status.
  source += '\nprocess.exit(process.exitCode || 0);\n';
  writeFileSync(resolve(out, 'adaptation.json'), JSON.stringify({ file, originalSha256,
    adaptedSha256: createHash('sha256').update(source).digest('hex'),
    navigation: source.split('\n').filter(l => l.includes('page.goto(')),
    changes: 'Origin, combined query, output/module root, readiness polling, HMR stub and exit after original cleanup; existing assertions unchanged',
  }, null, 2));
  const run = spawnSync(process.execPath, ['--input-type=module', '-'], {
    cwd: root, input: source, encoding: 'utf8', timeout: 240000,
    env: { ...process.env, PORT: '5210' }, maxBuffer: 8 * 1024 * 1024,
  });
  writeFileSync(resolve(out, 'reused.log'), run.stdout + run.stderr);
  writeFileSync(resolve(out, 'execution.json'), JSON.stringify({
    status: run.status, signal: run.signal, error: run.error?.message,
  }, null, 2));
  console.log(run.stdout, run.stderr);
  process.exit(run.status ?? 1);
}

let browser;
try {
  const headed = process.argv.includes('--raf');
  if (headed) {
    const registry = execFileSync('/usr/sbin/ioreg', ['-n', 'Root', '-d', '1'], { encoding: 'utf8' });
    report.lock = { reported: registry.includes('CGSSessionScreenIsLocked'),
      locked: /"CGSSessionScreenIsLocked"\s*=\s*Yes/.test(registry),
      onConsole: /"kCGSSessionOnConsoleKey"\s*=\s*Yes/.test(registry) };
    check('headed launch requires unlocked on-console session, no bypass', !report.lock.locked && report.lock.onConsole);
  }
  browser = await puppeteer.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: !headed, protocolTimeout: 90000,
    ignoreDefaultArgs: headed ? ['--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'] : [],
    args: ['--enable-gpu', '--use-angle=metal', '--mute-audio', '--window-size=1600,900'],
  });
  for (const asset of [false, true]) for (const csm of [false, true]) {
    const mode = `asset-${+asset}-csm-${+csm}`;
    progress(mode);
    if (headed) {
      const registry = execFileSync('/usr/sbin/ioreg', ['-n', 'Root', '-d', '1'], { encoding: 'utf8' });
      assert(!/"CGSSessionScreenIsLocked"\s*=\s*Yes/.test(registry) &&
        /"kCGSSessionOnConsoleKey"\s*=\s*Yes/.test(registry), 'lock changed, stop headed work');
    }
    const page = await browser.newPage();
    await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
    if (!headed) await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
    else await page.evaluateOnNewDocument(() => {
      // Freeze only initialization. Measurement below resumes the unmodified
      // application RAF loop after an identical deterministic pre-roll.
      let ready;
      Object.defineProperty(window, '__ready', { configurable: true,
        get: () => ready, set: value => {
          ready = value;
          if (value) queueMicrotask(() => __pause(true));
        } });
    });
    page.on('pageerror', e => { report.errors.push({ mode, message: e.message }); save(); });
    page.on('console', m => {
      if (['warn', 'error'].includes(m.type())) report.warnings.push({ mode, message: m.text() });
    });
    await page.setRequestInterception(true);
    page.on('request', async r => {
      if (r.url().includes('/@vite/client')) return r.respond({ status: 200, contentType: 'application/javascript',
        body: 'export const createHotContext = () => ({ on(){}, accept(){}, dispose(){} });' });
      // Exercise actual loader attachment after initial CSM creation.
      if (!headed && r.url().includes('fir_tree_01_c_lod.bin'))
        await new Promise(resolve => setTimeout(resolve, 1800));
      await r.continue();
    });
    const url = `${origin}/?q=high${asset ? '&vegetation=mature' : ''}${csm ? '&shadows=trial' : ''}`;
    const loadStart = Date.now();
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
    const initial = await page.evaluate(() => ({
      csm: !!__coastShadows, tree: __world.map.group.getObjectByName('coastal-vegetation-trial')?.userData.state.status,
    }));
    const loaded = await page.evaluate(async () => {
      await __world.collision.assetsReady;
      await __world.map.group.userData.vegetationReady;
      await __renderingReadyPromise;
      return { tree: __world.map.group.getObjectByName('coastal-vegetation-trial')?.userData.state,
        collisionTriangles: __world.collision.triCount,
        resources: performance.getEntriesByType('resource').map(r => ({
          name: r.name, duration: r.duration, transferSize: r.transferSize, decodedBodySize: r.decodedBodySize })),
        navigation: performance.getEntriesByType('navigation').map(r => r.toJSON()) };
    });
    const row = { mode, url, initial, loaded, loadWallMs: Date.now() - loadStart };
    report.runs.push(row); save();
    if (asset) check(`${mode} actual mature asset registered`, loaded.tree?.status === 'loaded' && loaded.tree.collision.triangles === 12000, loaded.tree);
    if (!headed && asset && csm) check('actual mature attachment occurs after CSM initialization', initial.csm && initial.tree === 'loading', initial);
    if (headed) {
      await page.bringToFront();
      await page.waitForFunction('!document.hidden && document.hasFocus()');
      row.initialization = await page.evaluate(async () => {
        const start = performance.now();
        __setTime(4.5); __pause(true);
        __teleport(95, __ground(95, 615) + 12, 615, Math.PI);
        // Keep initialization outside the sample and let the normal app RAF
        // refresh its wall-clock timestamp while simulation remains paused.
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        return { wallMs: performance.now() - start, time: __setTime(0) };
      });
      // No screenshots, timer queries, stepping or resource probes in this run.
      row.raf = await page.evaluate(() => new Promise(resolve => {
        const run = { intervals: [], focusVisibility: [], startTime: __setTime(0),
          startState: { position: __dragon.state.position.toArray(),
            camera: [__three.camera.position.toArray(), __three.camera.quaternion.toArray()] } };
        __resume();
        let start, previous;
        const sample = now => {
          start ??= now;
          if (previous !== undefined) run.intervals.push(now - previous);
          previous = now;
          run.focusVisibility.push([now - start, document.hidden, document.hasFocus()]);
          if (document.hidden || !document.hasFocus() || now - start >= 30000) {
            run.wallMs = now - start; run.endTime = __setTime(0);
            run.drawingBuffer = [__three.renderer.domElement.width, __three.renderer.domElement.height];
            resolve(run);
          } else requestAnimationFrame(sample);
        };
        requestAnimationFrame(sample);
      }));
      row.timing = distribution(row.raf.intervals); save();
      check(`${mode} normal foreground 30s RAF`, row.raf.wallMs >= 30000 &&
        row.timing.n > 1500 &&
        row.raf.focusVisibility.every(([, hidden, focus]) => !hidden && focus) &&
        row.raf.endTime - row.raf.startTime > 29 &&
        JSON.stringify(row.raf.drawingBuffer) === '[1600,900]', row.timing);
      // Preserve the existing 16.67 ms pacing gate; never hide a slow result.
      row.pacingGate = row.timing.p95 <= 16.67; save();
      await page.close(); continue;
    }
    await page.evaluate(() => {
      __pause(true); __setTime(4.5);
      __teleport(95, __ground(95, 615) + 7, 615, Math.PI);
    });
    const shot = async name => {
      const path = resolve(out, `${mode}-${name}.png`);
      await page.screenshot({ path });
      const state = await page.evaluate(() => ({
        time: __setTime(0), position: __dragon.state.position.toArray(),
        camera: [__three.camera.position.toArray(), __three.camera.quaternion.toArray(), __three.camera.fov],
        intensity: __coastShadows?.csm.lights.map(l => l.shadow.intensity),
        shaders: __three.renderer.info.programs.filter(p => p.diagnostics?.runnable === false).length,
        memory: { ...__three.renderer.info.memory }, programs: __three.renderer.info.programs.length,
      }));
      report.captures.push({ mode, name, path, state,
        sha256: createHash('sha256').update(readFileSync(path)).digest('hex') }); save();
    };
    for (const [name, position, target] of [
      ['fulltree', [46, 25, 617], [26, 16, 588]],
      ['coast', [150, 54, 700], [62, 18, 582]],
      ['dragon', [108, 32, 635], [95, 22, 615]],
      ['backlit', [-65, 38, 688], [65, 12, 605]],
    ]) {
      if (process.argv.includes('--portraits') && name !== 'dragon') continue;
      await page.evaluate(({ name, position, target }) => {
        if (name === 'dragon') {
          __teleport(95, __ground(95, 615) + 42, 615, Math.PI);
          __view('hero', 18, 35, true);
        } else __cam(position, target);
      }, { name, position, target });
      await shot(name);
      if (name === 'dragon') await page.evaluate(() => {
        __teleport(95, __ground(95, 615) + 7, 615, Math.PI);
      });
    }
    if (process.argv.includes('--portraits')) { await page.close(); continue; }
    row.late = await page.evaluate(() => {
      const trial = __world.map.group.getObjectByName('coastal-vegetation-trial'), meshes = [];
      trial?.traverse(o => { if (o.isMesh) meshes.push({ name: o.material.name, cast: o.castShadow,
        receive: o.receiveShadow, registered: !!__coastShadows?.materials.has(o.material),
        cascades: !!__three.renderer.properties.get(o.material).uniforms?.CSM_cascades }); });
      return meshes;
    });
    if (asset && csm) check('all actual late tree materials cast receive and compile CSM', row.late.length > 0 &&
      row.late.every(m => m.cast && m.receive && m.registered && m.cascades), row.late);
    // Actual elapsed GPU queries, never gl.finish/CPU-to-GPU inference.
    row.gpu = await page.evaluate(async () => {
      const { renderer, scene, camera } = __three, gl = renderer.getContext();
      const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
      if (!ext) return { supported: false };
      const raw = [];
      for (let i = 0; i < 16; i++) {
        const q = gl.createQuery(), before = gl.getParameter(ext.GPU_DISJOINT_EXT);
        gl.beginQuery(ext.TIME_ELAPSED_EXT, q); renderer.render(scene, camera);
        gl.endQuery(ext.TIME_ELAPSED_EXT); gl.flush();
        const start = performance.now();
        while (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE) && performance.now() - start < 10000)
          await new Promise(resolve => setTimeout(resolve, 5));
        const available = gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE);
        const disjoint = gl.getParameter(ext.GPU_DISJOINT_EXT);
        raw.push({ beforeDisjoint: before, disjoint, available,
          nanoseconds: available ? gl.getQueryParameter(q, gl.QUERY_RESULT) : null });
        gl.deleteQuery(q);
      }
      return { supported: true, raw, vendor: gl.getParameter(gl.VENDOR), renderer: gl.getParameter(gl.RENDERER) };
    });
    if (row.gpu.supported) row.gpu.validMs = distribution(row.gpu.raw.filter(r =>
      r.available && !r.disjoint && !r.beforeDisjoint).map(r => r.nanoseconds / 1e6));
    save();
    await page.evaluate(() => {
      __teleport(125, __ground(125, 610) + 12, 610, Math.PI / 2);
      __cam([170, 85, 710], [135, 15, 610]); __key('w', true);
    });
    for (let i = 0; i < 32; i++) {
      if (i) await page.evaluate(() => __setTime(__setTime(0) + .125));
      await shot(`flight-${String(i).padStart(2, '0')}`);
    }
    await page.evaluate(() => __key('w', false));
    check(`${mode} actual shaders compile`, report.captures.filter(c => c.mode === mode).every(c => c.state.shaders === 0));
    if (csm) check(`${mode} retains solar shadow intensity through 32 frames`,
      report.captures.filter(c => c.mode === mode).every(c => c.state.intensity.every(v => v === 1)));
    await page.close();
  }
  if (process.argv.includes('--raf')) {
    check('foreground runs start from matched simulation and camera',
      report.runs.every(r => r.raf.startTime === report.runs[0].raf.startTime &&
        JSON.stringify(r.raf.startState) === JSON.stringify(report.runs[0].raf.startState)));
    check('existing foreground p95 <= 16.67ms pacing gate', report.runs.every(r => r.pacingGate));
  }
  if (!process.argv.includes('--raf')) {
    for (const asset of [0, 1]) {
      const off = report.captures.filter(c => c.mode === `asset-${asset}-csm-0`);
      const on = report.captures.filter(c => c.mode === `asset-${asset}-csm-1`);
      check(`asset-${asset} off/on CSM matched simulation and camera`, off.length === on.length && off.every((c, i) =>
        ['time', 'position', 'camera'].every(k => JSON.stringify(c.state[k]) === JSON.stringify(on[i].state[k]))));
    }
    for (const csm of [0, 1]) {
      const off = report.captures.filter(c => c.mode === `asset-0-csm-${csm}`);
      const on = report.captures.filter(c => c.mode === `asset-1-csm-${csm}`);
      check(`csm-${csm} off/on asset matched simulation and camera`, off.length === on.length && off.every((c, i) =>
        ['time', 'position', 'camera'].every(k => JSON.stringify(c.state[k]) === JSON.stringify(on[i].state[k]))));
    }
  }
  check('no runtime or shader errors', !report.errors.length &&
    !report.warnings.some(w => /THREE.WebGLProgram|VALIDATE_STATUS|Shader Error/.test(w.message)));
} catch (e) {
  report.failure = e.stack; process.exitCode = 1;
} finally {
  save(); await browser?.close();
}
console.log(JSON.stringify({ checks: report.checks.length, captures: report.captures.length,
  failure: report.failure, runs: report.runs.map(r => ({ mode: r.mode, timing: r.timing && { ...r.timing, raw: undefined },
    pacingGate: r.pacingGate, gpu: r.gpu && { ...r.gpu, raw: undefined, validMs: { ...r.gpu.validMs, raw: undefined } } })) }));
