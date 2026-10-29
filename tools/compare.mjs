/**
 * Multi-view dragon capture — one browser, many angles.
 *
 *   node tools/compare.mjs --time 20 [--dist 15] [--views hero,side,face]
 *                          [--pose flapAmp=0.9,flapPhase=0] [--prefix cmp]
 *
 * Writes shots/<prefix>-<view>.png and prints the list. Use a prefix per
 * iteration so earlier passes stay around for comparison.
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const args = process.argv.slice(2);
const flag = (name, def = null) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};
const time = Number(flag('time', 20));
const dist = Number(flag('dist', 15));
const W = Number(flag('w', 1200));
const H = Number(flag('h', 700));
const prefix = flag('prefix', 'cmp');
const views = flag('views', 'hero,side,front,top').split(',');
const pose = flag('pose');
const fov = flag('fov');
// --upright ignores the dragon's bank, so a shot shows the animal's shape and
// not the turn the simulation happened to be in
const upright = args.includes('--upright');
const port = Number(flag('port', 5173));
const url = `http://127.0.0.1:${port}/?q=high`;

mkdirSync('shots', { recursive: true });

const ping = async () => {
  try { return (await fetch(`http://127.0.0.1:${port}/`)).ok; } catch { return false; }
};
let server = null;
if (!(await ping())) {
  server = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: 'ignore' });
  for (let i = 0; i < 120; i++) {
    await new Promise((r) => setTimeout(r, 250));
    if (await ping()) break;
  }
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal', '--hide-scrollbars',
    '--no-first-run', `--window-size=${W},${H}`],
  protocolTimeout: 300000,
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  const logs = [];
  page.on('pageerror', (e) => logs.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') logs.push(`console: ${m.text()}`); });

  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction('window.__ready === true', { timeout: 120000 });
  await page.evaluate((t) => window.__setTime(t), time);
  // freeze before anything else: the page's own rAF loop keeps stepping the
  // simulation, so without this every capture lands on a different frame
  await page.evaluate(() => window.__pause(true));
  if (pose) {
    const over = {};
    for (const kv of pose.split(',')) {
      const [k, v] = kv.split('=');
      over[k] = Number(v);
    }
    await page.evaluate((o) => window.__pose(o), over);
  }
  const out = [];
  for (const v of views) {
    await page.evaluate((v, d, f, u) => window.__view(v, d, f, u), v, dist, fov ? Number(fov) : undefined, upright);
    await new Promise((r) => setTimeout(r, 220));
    const path = `shots/${prefix}-${v}.png`;
    await page.screenshot({ path });
    out.push(path);
  }
  console.log(out.join('\n'));
  console.log(JSON.stringify(await page.evaluate(() => ({ roll: window.__three.dragon.state.roll, pitch: window.__three.dragon.state.pitch, mode: window.__three.dragon.state.mode }))));
  if (logs.length) console.log(logs.join('\n'));
} finally {
  await browser.close();
  if (server) server.kill();
}
