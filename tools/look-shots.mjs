// Deterministic look captures: same pose, same camera, same time every run.
//   node tools/look-shots.mjs /tmp/look-before
//   LOOK_DPR=2 node tools/look-shots.mjs /tmp/look-retina
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const A = '/Users/liu/Code/wingsoffire-cg-cglook-20261106';
const PORT = 5390;
const out = process.argv[2] ?? '/tmp/look';
mkdirSync(out, { recursive: true });

const server = spawn('node', [A + '/tools/look-server.mjs'], {
  stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, LOOK_PORT: String(PORT) },
});
server.stderr.on('data', (d) => process.stderr.write(`[vite] ${d}`));
await new Promise((res, rej) => {
  const timer = setTimeout(() => rej(new Error('look server did not start')), 120000);
  server.stdout.on('data', (d) => {
    if (String(d).includes('"port"')) { clearTimeout(timer); res(); }
  });
  server.once('exit', (c) => { clearTimeout(timer); rej(new Error('look server exited ' + c)); });
});

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: [
    '--enable-gpu', '--use-angle=metal', '--ignore-gpu-blocklist',
    '--enable-unsafe-swiftshader', '--hide-scrollbars', '--mute-audio',
    '--no-first-run', '--window-size=1600,900',
  ],
  protocolTimeout: 300000,
});

const report = { shots: [], errors: [] };
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: Number(process.env.LOOK_DPR ?? 1) });
  page.on('pageerror', (e) => report.errors.push(e.message));
  await page.goto(`http://127.0.0.1:${PORT}/?q=high`,
    { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction('window.__ready === true', { timeout: 120000 });
  // Display admission is what puts the authored mesh at the flight pose; without
  // it the group stays at the origin and every dragon shot frames empty sea.
  await page.waitForFunction('!!window.__dragon?.instance?._displayState', { timeout: 120000 });

  // Shadow flags now belong to the product, on the settled buffer; only wait
  // for the coast owner so the capture sees the same world a player would.
  await page.evaluate(async () => { await window.__world.map.coast?.ready; });
  await new Promise((r) => setTimeout(r, 3500));

  const settle = (ms = 450) => new Promise((r) => setTimeout(r, ms));
  // Project the animal into NDC so a shot cannot silently frame empty sea.
  const onScreen = () => page.evaluate(() => {
    const d = window.__dragon;
    if (!d) return null;
    const p = d.state.position.clone().project(window.__three.camera);
    return { x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2),
      inFrame: Math.abs(p.x) < 0.95 && Math.abs(p.y) < 0.95 && p.z > -1 && p.z < 1,
      dragon: d.state.position.toArray().map((v) => +v.toFixed(1)),
      cam: window.__three.camera.position.toArray().map((v) => +v.toFixed(1)) };
  });

  // Advance first, then place the animal and freeze: capturing during flight
  // moves it out of the old framing.
  await page.evaluate(() => window.__setTime(8));
  await page.evaluate(() => window.__teleport(26, 96, 700, Math.PI));
  // Two commits at the arrival pose, so displayState and the rendered group agree.
  await page.evaluate(() => { for (let i = 0; i < 4; i++) window.__advanceFrame(1 / 60); });
  await page.evaluate(() => window.__pause(true));
  // The flight seed gives every page load a different flap phase, which used to
  // move tens of thousands of wing pixels between runs of the same build.
  // Freeze the stroke so a diff measures the look change, not the beat.
  await page.evaluate(() => window.__pose({
    flapPhase: 1.9, flapAmp: 0.22, flapOffset: 0,
    wingSpread: 1, wingSweep: 0.06, wingFold: 0,
  }));

  const shot = async (name, setup, arg) => {
    if (setup) await page.evaluate(setup, arg);
    await settle();
    const view = await onScreen();
    await page.screenshot({ path: `${out}/${name}.png` });
    report.shots.push({ name, ...view });
  };

  await shot('01-cinematic', () => window.__view('back', 26, undefined, true));
  await shot('02-dragon-side', () => window.__view('side', 24, undefined, true));
  await shot('03-dragon-hero', () => window.__view('hero', 18, undefined, true));
  await shot('04-woodland-wide', () => window.__cam([26, 150, 800], [26, 20, 620]));

  report.scene = await page.evaluate(() => {
    const scene = window.__three.scene, r = window.__three.renderer;
    let casters = 0, receivers = 0, shadowLights = 0, forest = 0;
    scene.traverse((o) => {
      if (o.isMesh) { if (o.castShadow) casters++; if (o.receiveShadow) receivers++; }
      if (o.isLight && o.castShadow) shadowLights++;
      if (o.isInstancedMesh) forest += o.count;
    });
    // Record which membrane shader this capture actually ran: a dev server can
    // serve the previous module, and a stale capture is indistinguishable from a
    // dead lever by pixels alone (pass 94).
    let membrane = null;
    scene.traverse((o) => {
      if (membrane || !o.isMesh || !/^membrane/i.test(o.name || '')) return;
      const m = o.material;
      const cache = m.customProgramCacheKey?.() ?? null;
      let shaderHash = null;
      const THREE = window.__three.THREE;
      if (THREE?.ShaderLib?.physical) {
        const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.physical.vertexShader,
          fragmentShader: THREE.ShaderLib.physical.fragmentShader };
        try {
          m.onBeforeCompile(sh);
          let h = 2166136261;
          for (let i = 0; i < sh.fragmentShader.length; i++) {
            h ^= sh.fragmentShader.charCodeAt(i); h = Math.imul(h, 16777619);
          }
          shaderHash = (h >>> 0).toString(16);
        } catch (e) { shaderHash = 'err:' + String(e).slice(0, 40); }
      }
      membrane = { name: o.name, cache, shaderHash };
    });
    return { casters, receivers, shadowLights, instanced: forest, membrane,
      csm: !!window.__coastShadows, displayState: !!window.__dragon?.instance?._displayState,
      shadowsEnabled: r.shadowMap.enabled, toneMapping: r.toneMapping, exposure: r.toneMappingExposure };
  });
  // Headless rAF is v-synced at 60 Hz; measure submission and CPU per step too.
  report.bench = await page.evaluate(() => {
    const b = window.__bench(120);
    const c = window.__benchCpu(300);
    return { msPerFrame: b.msPerFrame, msPerFrameSync: b.msPerFrameSync,
      draws: b.draws, tris: b.tris, msPerStep: +c.msPerStep.toFixed(3) };
  });
  const stats = await page.evaluate(() => window.__stats());
  const fps = await page.evaluate(() => window.__benchRaf(120));
  report.stats = { calls: stats.calls, tris: stats.tris, programs: stats.programs };
  report.fps = {
    medianMs: +fps.medianMs.toFixed(1), p95Ms: +fps.p95Ms.toFixed(1),
    p99Ms: +fps.p99Ms.toFixed(1), maxMs: +fps.maxMs.toFixed(1),
    over25Ms: fps.over25Ms, frames: fps.frames,
  };
  console.log(JSON.stringify(report, null, 1));
} finally {
  await browser.close();
  server.kill('SIGTERM');
}
