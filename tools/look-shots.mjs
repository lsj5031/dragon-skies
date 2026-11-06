// Deterministic look captures: same pose, same camera, same time every run.
//   node tools/look-shots.mjs /tmp/look-before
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
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => report.errors.push(e.message));
  await page.goto(`http://127.0.0.1:${PORT}/?q=high`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction('window.__ready === true', { timeout: 120000 });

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
  await page.evaluate(() => window.__pause(true));

  const shot = async (name, setup, arg) => {
    if (setup) await page.evaluate(setup, arg);
    await settle();
    const view = await onScreen();
    await page.screenshot({ path: `${out}/${name}.png` });
    report.shots.push({ name, ...view });
  };

  // Explicit dragon-relative lenses: __view/snapCamera depend on a committed
  // display state, which is not present in every look-build.
  const offsetShot = (name, off) => shot(name, (o) => {
    const p = window.__dragon.state.position;
    window.__cam([p.x + o[0], p.y + o[1], p.z + o[2]], [p.x, p.y + 0.5, p.z]);
  }, off);
  await offsetShot('01-cinematic', [-4, 2, -18]);
  await offsetShot('02-dragon-side', [24, 2, 0]);
  await offsetShot('03-dragon-hero', [9, 5, 14]);
  await shot('04-woodland-wide', () => window.__cam([26, 150, 800], [26, 20, 620]));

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
