// Deterministic four-camera look capture, run against THIS tree.
//
//   node tools/look-loop.mjs --out /tmp/look-base
//   node tools/look-loop.mjs --out /tmp/look-r2 --query "fx=grain:0.03,halation:0.5"
//   LOOK_DPR=2 node tools/look-loop.mjs --out /tmp/look-retina
//
// Same pose, camera, time and URL every run. The query string is appended to
// ?q=high, so a look rung can be captured without editing a source file.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const argv = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = argv.indexOf('--' + name);
  return i >= 0 ? argv[i + 1] : fallback;
};
const out = flag('out', '/tmp/look');
const query = flag('query', '');
const port = Number(flag('port', 5391));
const dpr = Number(process.env.LOOK_DPR ?? flag('dpr', 1));
const withCrops = argv.includes('--crops');
// The HUD's fps readout changes between captures and used to contribute a
// constant ~2.5k px > 24 to every diff. Hide the DOM overlay by default so a
// look diff measures the render only; --hud puts it back.
const hideHud = !argv.includes('--hud');
// A ladder is a list of rungs separated by ',', each rung a list of
// key:value overrides separated by ';'. All rungs run in one page, on one
// compiled program, so the only difference between them is the setting.
const ladderArg = flag('ladder', null);
const labelArg = flag('labels', null);
const rungs = ladderArg
  ? ladderArg.split(',').map((rung) => Object.fromEntries(rung.split(';').filter(Boolean)
    .map((pair) => { const [k, v] = pair.split(':'); return [k, +v]; })))
  : [{}];
const labels = labelArg ? labelArg.split(',') : rungs.map((_, i) => `r${i}`);
if (labels.length !== rungs.length) throw new Error('--labels must match --ladder rung count');
const rungDirs = rungs.map((_, i) => (rungs.length === 1 ? out : `${out}/${labels[i]}`));
if (rungs.length > 1) for (const d of rungDirs) mkdirSync(d, { recursive: true });
mkdirSync(out, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ping = async () => { try { return (await fetch(`http://127.0.0.1:${port}/`)).ok; } catch { return false; } };

let server = null;
if (!(await ping())) {
  server = spawn(process.execPath, [
    ROOT + 'node_modules/vite/bin/vite.js', '--host', '127.0.0.1',
    '--port', String(port), '--strictPort',
  ], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
  server.stderr.on('data', (d) => process.stderr.write(`[vite] ${d}`));
  let up = false;
  for (let i = 0; i < 160; i++) {
    if (await ping()) { up = true; break; }
    await sleep(250);
  }
  if (!up) { server.kill('SIGTERM'); throw new Error('look server did not start'); }
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: [
    '--enable-gpu', '--use-angle=metal', '--ignore-gpu-blocklist',
    '--enable-unsafe-swiftshader', '--hide-scrollbars', '--mute-audio',
    '--no-first-run', '--window-size=1600,900',
  ],
  protocolTimeout: 300000,
});

const report = { url: null, query, dpr, shots: [], errors: [] };
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: dpr });
  page.on('pageerror', (e) => report.errors.push(e.message));
  const url = `http://127.0.0.1:${port}/?q=high${query ? '&' + query : ''}`;
  report.url = url;
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction('window.__ready === true', { timeout: 120000 });
  // Display admission is what puts the authored mesh at the flight pose.
  await page.waitForFunction('!!window.__dragon?.instance?._displayState', { timeout: 120000 });
  await page.evaluate(async () => { await window.__world.map.coast?.ready; });
  await sleep(3500);
  if (hideHud) {
    await page.evaluate(() => {
      for (const id of ['hud', 'audio-state']) {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
      }
    });
  }

  const settle = (ms = 450) => sleep(ms);
  const onScreen = () => page.evaluate(() => {
    const d = window.__dragon;
    if (!d) return null;
    const p = d.state.position.clone().project(window.__three.camera);
    return {
      x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2),
      inFrame: Math.abs(p.x) < 0.95 && Math.abs(p.y) < 0.95 && p.z > -1 && p.z < 1,
      dragon: d.state.position.toArray().map((v) => +v.toFixed(1)),
      cam: window.__three.camera.position.toArray().map((v) => +v.toFixed(1)),
    };
  });

  await page.evaluate(() => window.__setTime(8));
  await page.evaluate(() => window.__teleport(26, 96, 700, Math.PI));
  await page.evaluate(() => { for (let i = 0; i < 4; i++) window.__advanceFrame(1 / 60); });
  await page.evaluate(() => window.__pause(true));
  // Freeze the stroke: a page load seeds a different flap phase, which used to
  // move tens of thousands of wing pixels between runs of the same build.
  await page.evaluate(() => window.__pose({
    flapPhase: 1.9, flapAmp: 0.22, flapOffset: 0,
    wingSpread: 1, wingSweep: 0.06, wingFold: 0,
  }));

  const shot = async (name, setup, dir, crop = false) => {
    if (setup) await page.evaluate(setup);
    await settle();
    const view = await onScreen();
    await page.screenshot({ path: `${dir}/${name}.png` });
    if (crop && dpr === 1) {
      // 1:1 judge crop around the animal, so a texture change can be read
      // without a full-frame resize.
      const cx = Math.round((view.x * 0.5 + 0.5) * 1600);
      const cy = Math.round((0.5 - view.y * 0.5) * 900);
      const w = 640, h = 400;
      await page.screenshot({
        path: `${dir}/${name}-crop.png`,
        clip: {
          x: Math.max(0, Math.min(1600 - w, cx - w / 2)),
          y: Math.max(0, Math.min(900 - h, cy - h / 2)),
          width: w, height: h,
        },
      });
    }
    return { name, ...view };
  };

  const captureAll = async (dir) => {
    const out = [];
    out.push(await shot('01-cinematic', () => window.__view('back', 26, undefined, true), dir));
    out.push(await shot('02-dragon-side', () => window.__view('side', 24, undefined, true), dir));
    out.push(await shot('03-dragon-hero', () => window.__view('hero', 18, undefined, true), dir, withCrops));
    out.push(await shot('04-woodland-wide', () => window.__cam([26, 150, 800], [26, 20, 620]), dir));
    return out;
  };

  report.rungs = [];
  for (let i = 0; i < rungs.length; i++) {
    const applied = Object.keys(rungs[i]).length
      ? await page.evaluate((over) => window.__lookSet(over), rungs[i])
      : null;
    report.shots.push(...await captureAll(rungDirs[i]));
    report.rungs.push({ label: labels[i], overrides: rungs[i], applied });
    console.log(`rung ${labels[i]}: ${JSON.stringify(rungs[i])}`);
  }

  report.look = await page.evaluate(() => window.__lookCfg ?? null);
  report.scene = await page.evaluate(() => {
    const scene = window.__three.scene, r = window.__three.renderer;
    let casters = 0, receivers = 0, shadowLights = 0, instanced = 0;
    scene.traverse((o) => {
      if (o.isMesh) { if (o.castShadow) casters++; if (o.receiveShadow) receivers++; }
      if (o.isLight && o.castShadow) shadowLights++;
      if (o.isInstancedMesh) instanced += o.count;
    });
    return {
      casters, receivers, shadowLights, instanced,
      shadowsEnabled: r.shadowMap.enabled, toneMapping: r.toneMapping,
      exposure: r.toneMappingExposure,
      displayState: !!window.__dragon?.instance?._displayState,
    };
  });
  report.bench = await page.evaluate(() => {
    const b = window.__bench(120);
    const c = window.__benchCpu(300);
    return {
      msPerFrame: b.msPerFrame, msPerFrameSync: b.msPerFrameSync,
      draws: b.draws, tris: b.tris, msPerStep: +c.msPerStep.toFixed(3),
    };
  });
  const stats = await page.evaluate(() => window.__stats());
  const fps = await page.evaluate(() => window.__benchRaf(120));
  report.stats = { calls: stats.calls, tris: stats.tris, programs: stats.programs };
  report.fps = {
    medianMs: +fps.medianMs.toFixed(1), p95Ms: +fps.p95Ms.toFixed(1),
    p99Ms: +fps.p99Ms.toFixed(1), maxMs: +fps.maxMs.toFixed(1),
    over25Ms: fps.over25Ms, frames: fps.frames,
  };
  writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 1));
  console.log(JSON.stringify(report, null, 1));
} finally {
  await browser.close();
  if (server) server.kill('SIGTERM');
}
