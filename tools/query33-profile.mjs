import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

// Run the existing, unchanged routes sequentially in one Chrome process and
// context. Only transport, output names and collision revision are adapted.
const root = resolve(new URL('..', import.meta.url).pathname);
const out = resolve(process.argv[2]);
const labels = process.argv[3] === 'pair' ? ['baseline', 'candidate'] : [process.argv[3] ?? 'baseline'];
const timingOnly = process.argv.includes('--timing');
const origin = process.env.QUERY_ORIGIN ?? 'http://127.0.0.1:5265';
const suites = process.argv.includes('--natural-only') ? ['natural'] : ['natural', 'overhead'];
const base = process.env.QUERY_BASE ?? '95231f0aee5e61f6b2e01738ea885822e4884736';
const driverHash = createHash('sha256').update(readFileSync(new URL(import.meta.url))).digest('hex');
mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
  protocolTimeout: 120000,
});
let touched = Date.now();
const started = touched;
const watchdog = setInterval(() => {
  if (Date.now() - touched > 480000 || Date.now() - started > 960000) void browser.close();
}, 1000);
try {
if (process.argv.includes('--warm-fixture')) {
  let fixture;
  for (let attempt = 0; attempt < 3; attempt++) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  await page.setRequestInterception(true);
  page.on('request', r => {
    if (r.url().includes('/@vite/client')) return void r.respond({ status: 200,
      contentType: 'application/javascript',
      body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
    if (!(r.url().startsWith(origin + '/') || /^(blob:|data:)/.test(r.url())))
      return void r.abort();
    void r.continue();
  });
  await page.goto(origin + '/?q=high&sceneAsset=natural-vignette',
    { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  fixture = await page.evaluate(async () => {
    await __world.map.group.userData.naturalVignetteReady;
    await __world.collision.assetsReady; await __renderingReadyPromise;
    const root = __world.map.group.getObjectByName('natural-vignette');
    return { ...root.userData.state, children: root.children.filter(o => o.userData.state)
      .map(o => ({ name: o.name, ...o.userData.state })) };
  });
  writeFileSync(resolve(out, `warm-attempt-${attempt}.json`), JSON.stringify(fixture, null, 2));
  touched = Date.now();
  await page.close();
  if (fixture.status === 'loaded') break;
  }
  writeFileSync(resolve(out, 'warm-fixture.json'), JSON.stringify(fixture, null, 2));
  assert.equal(fixture.status, 'loaded', 'unchanged full fixture must load before timing pair');
}
for (const label of labels) {
let collision = label === 'baseline' ? execFileSync('git', ['-C', root, 'show',
  `${base}:src/world/collision.js`], { encoding: 'utf8' }) :
  readFileSync(resolve(root, 'src/world/collision.js'), 'utf8');
const sourceHash = createHash('sha256').update(collision).digest('hex');
// Counters are measurement-only; --timing measures the uninstrumented source.
if (!timingOnly) {
collision = collision.replace("import * as THREE from 'three';",
  "import * as THREE from 'three';\nconst counts = { movementCalls:0, movementTriangles:0, closest:0, nearest:0, inside:0 }; (globalThis.__query33Counters ??= []).push(counts);");
collision = collision.replace('const closestOnTri = (t, px, py, pz, out) => {',
  'const closestOnTri = (t, px, py, pz, out) => { counts.closest++;');
collision = collision.replace('const nearest = (p, maxDist) => {',
  'const nearest = (p, maxDist) => { counts.nearest++;');
collision = collision.replace('const insideAbove = (p) => {',
  'const insideAbove = (p) => { counts.inside++;');
collision = collision.replace("const movementPlanes = (p, r, planes, mesh = 'body-radius') => {",
  "const movementPlanes = (p, r, planes, mesh = 'body-radius') => { counts.movementCalls++;");
collision = collision.replace('if (p.y + reach < t[13] || p.y - reach > t[14]) continue;',
  'counts.movementTriangles++; if (p.y + reach < t[13] || p.y - reach > t[14]) continue;');
}
writeFileSync(resolve(out, `${label}-transport.js`), collision);
const summary = { base, label, timingOnly, browserPID: browser.process().pid, sourceHash, driverHash,
  transportHash: createHash('sha256').update(collision).digest('hex'),
  renderer: 'headless SwiftShader; synchronous CPU, not GPU/FPS', suites: [] };
  for (const suite of suites) {
    const dir = resolve(out, label, suite); mkdirSync(dir, { recursive: true });
    let page, session;
    const adapter = { launch: async () => ({
      newPage: async () => {
        page = await browser.newPage();
        await page.evaluateOnNewDocument(() => {
          window.__q33DrawStates = [];
          window.__q33Snapshot = () => {
            const { THREE, renderer, scene } = __three;
            const materials = [], lights = [];
            scene.traverseVisible(o => {
              if (o.isLight) lights.push({ name: o.name, type: o.type, color: o.color.toArray(),
                intensity: o.intensity, matrix: o.matrixWorld.toArray(), castShadow: o.castShadow });
              if (!o.isMesh) return;
              for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
                const textures = {};
                for (const key of ['map', 'alphaMap', 'normalMap', 'aoMap', 'roughnessMap', 'metalnessMap', 'envMap']) {
                  const t = m[key];
                  if (t) textures[key] = { name: t.name, version: t.version, colorSpace: t.colorSpace,
                    width: t.image?.width, height: t.image?.height, complete: t.image?.complete,
                    format: t.format, type: t.type, flipY: t.flipY, channel: t.channel };
                }
                materials.push({ mesh: o.name, name: m.name, type: m.type, color: m.color?.toArray(),
                  emissive: m.emissive?.toArray(), roughness: m.roughness, metalness: m.metalness,
                  opacity: m.opacity, transparent: m.transparent, alphaTest: m.alphaTest,
                  alphaHash: m.alphaHash, alphaToCoverage: m.alphaToCoverage,
                  side: m.side, vertexColors: m.vertexColors, toneMapped: m.toneMapped, textures });
              }
            });
            const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
            return { outputColorSpace: renderer.outputColorSpace, toneMapping: renderer.toneMapping,
              exposure: renderer.toneMappingExposure, shadowType: renderer.shadowMap.type,
              context: renderer.getContext().getContextAttributes(), materials,
              lights, pixelRatio: renderer.getPixelRatio(), viewport: [innerWidth, innerHeight, devicePixelRatio],
              colorManagement: { enabled: THREE.ColorManagement.enabled,
                workingColorSpace: THREE.ColorManagement.workingColorSpace },
              gl: { version: gl.getParameter(gl.VERSION), vendor: gl.getParameter(gl.VENDOR),
                renderer: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) },
              environment: scene.environment?.name, background: scene.background?.toArray?.(),
              environmentIntensity: scene.environmentIntensity,
              environmentRotation: scene.environmentRotation?.toArray(),
              fog: scene.fog && { type: scene.fog.isFogExp2 ? 'exp2' : 'linear',
                color: scene.fog.color.toArray(), density: scene.fog.density,
                near: scene.fog.near, far: scene.fog.far },
              fonts: { status: document.fonts.status, faces: [...document.fonts].map(f => ({
                family: f.family, status: f.status, weight: f.weight, style: f.style })),
                elements: [...document.querySelectorAll('body, button, #fps, #mode')].map(e => {
                  const s = getComputedStyle(e), r = e.getBoundingClientRect();
                  return { tag: e.tagName, id: e.id, font: s.font, color: s.color,
                    fontSmoothing: s.webkitFontSmoothing, textRendering: s.textRendering,
                    bounds: [r.x, r.y, r.width, r.height] };
                }) },
              rendering: window.__cc0EnvStatus };
          };
        });
        session = await page.createCDPSession();
        if (!timingOnly) {
          await session.send('Profiler.enable');
          await session.send('Profiler.start');
        }
        return page;
      },
      close: async () => {},
    }) };
    const file = suite === 'natural' ? 'natural-contact27.mjs' : 'overhead31-runtime.mjs';
    let source = readFileSync(resolve(root, 'tools', file), 'utf8');
    source = source.replace(/^import[\s\S]*?;\n/gm, '');
    source = source.replaceAll('import.meta.url', JSON.stringify(new URL(file, import.meta.url).href));
    source = source.replace(/const collisionRevision = process.env.NATURAL_COLLISION_REVISION;/,
      `const collisionRevision = ${JSON.stringify(label === 'baseline' ? base : `working-tree:${sourceHash}`)};`);
    source = source.replace(/const collisionSource = collisionRevision \?[\s\S]*?: null;/,
      'const collisionSource = injectedCollision;');
    source = source.replace(/const old = process.argv.includes\('--baseline'\) \?[\s\S]*?: null;/,
      'const old = injectedCollision;');
    source = source.replace(/const base = '[0-9a-f]{40}';/, `const base = '${base}';`);
    source = source.replaceAll('http://127.0.0.1:5261', origin);
    // Collector owns its progress filename, so route harness-local heartbeats.
    source = source.replaceAll("'progress.jsonl'", "'harness-progress.jsonl'");
    source = source.replaceAll('__ncDraw();', '__q33DrawStates.push(__q33Snapshot()); __ncDraw();')
      .replaceAll('__oDraw();', '__q33DrawStates.push(__q33Snapshot()); __oDraw();');
    const localProcess = { argv: ['node', file, dir, 'baseline'], env: {
      ...process.env, NATURAL_CONTACT_ORIGIN: origin,
    }, exitCode: 0, exit() {} };
    const names = ['puppeteer', 'assert', 'mkdirSync', 'readFileSync', 'writeFileSync',
      'appendFileSync', 'createHash', 'execFileSync', 'resolve', 'process', 'injectedCollision'];
    const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
    await new AsyncFunction(...names, source)(adapter, assert, mkdirSync, readFileSync,
      writeFileSync, appendFileSync, createHash, execFileSync, resolve, localProcess, collision);
    writeFileSync(resolve(dir, 'draw-states.json'), JSON.stringify(
      await page.evaluate(() => __q33DrawStates), null, 2));
    const profile = timingOnly ? { nodes: [] } : (await session.send('Profiler.stop')).profile;
    if (!timingOnly) writeFileSync(resolve(out, `${label}-${suite}.cpuprofile`), JSON.stringify(profile));
    const counts = timingOnly ? null : await page.evaluate(() =>
      __query33Counters.reduce((sum, counts) => {
        for (const key in counts) sum[key] = (sum[key] ?? 0) + counts[key];
        return sum;
      }, {}));
    const totals = new Map(), nodes = new Map(profile.nodes.map(n => [n.id, n]));
    for (let i = 0; i < (profile.samples ?? []).length; i++) {
      const n = nodes.get(profile.samples[i]), key = `${n.callFrame.functionName}:${n.callFrame.lineNumber + 1}`;
      totals.set(key, (totals.get(key) ?? 0) + (profile.timeDeltas[i] ?? 0));
    }
    const top = [...totals].sort((a, b) => b[1] - a[1]).slice(0, 30);
    summary.suites.push({ suite, exitCode: localProcess.exitCode, counts, top });
    writeFileSync(resolve(out, `${label}-profile.json`), JSON.stringify(summary, null, 2));
    touched = Date.now();
    await page.close();
  }
console.log(JSON.stringify(summary));
}
} finally { clearInterval(watchdog); await browser.close(); }
