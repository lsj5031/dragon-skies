/**
 * Headless capture harness.
 *
 *   node tools/shot.mjs out.png [--time 4] [--w 1600] [--h 900] [--url ...] [--cam x,y,z --look x,y,z]
 *   node tools/shot.mjs out.png --at x,y,z[,heading]      # move the dragon there first
 *
 * Boots the vite dev server if it is not already up, opens the page in Chrome,
 * steps the simulation to a deterministic time, and screenshots.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import puppeteer from 'puppeteer-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const args = process.argv.slice(2);
const out = args[0] ?? 'shots/shot.png';
const flag = (name, def = null) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};
const time = Number(flag('time', 3));
const W = Number(flag('w', 1600));
const H = Number(flag('h', 900));
const quality = flag('q', 'high');
const port = Number(flag('port', 5173));
const url = flag('url', `http://127.0.0.1:${port}/?q=${quality}`);
const camPos = flag('cam');
const camLook = flag('look');

mkdirSync(dirname(resolve(out)), { recursive: true });

async function ensureServer() {
  const ping = async () => {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/`, { method: 'GET' });
      return r.ok;
    } catch { return false; }
  };
  if (await ping()) return null;
  const child = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: false,
  });
  child.stdout.on('data', () => {});
  child.stderr.on('data', (d) => process.stderr.write(`[vite] ${d}`));
  for (let i = 0; i < 120; i++) {
    await new Promise((r) => setTimeout(r, 250));
    if (await ping()) return child;
  }
  throw new Error('vite did not come up');
}

const server = await ensureServer();

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: [
    '--enable-gpu',
    '--ignore-gpu-blocklist',
    '--enable-unsafe-swiftshader',
    '--use-angle=metal',
    '--hide-scrollbars',
    '--mute-audio',
    '--no-first-run',
    '--disable-features=DialMediaRouteProvider',
    `--window-size=${W},${H}`,
  ],
  protocolTimeout: 300000,
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  const logs = [];
  page.on('console', (m) => logs.push(`${m.type()}: ${m.text()}`));
  page.on('pageerror', (e) => logs.push(`pageerror: ${e.message}\n${e.stack ?? ''}`));

  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
  try {
    await page.waitForFunction('window.__ready === true', { timeout: Number(flag('wait', 90)) * 1000 });
  } catch (err) {
    console.error('page never became ready. console output:');
    console.error(logs.join('\n') || '(none)');
    await page.screenshot({ path: out.replace(/\.png$/, '-failed.png') });
    throw err;
  }
  await page.evaluate((t) => window.__setTime(t), time);
  // freeze before anything else: the page's own rAF loop keeps stepping the
  // simulation, so without this every capture lands on a different frame
  await page.evaluate(() => window.__pause(true));
  const pose = flag('pose');
  if (pose) {
    const over = {};
    for (const kv of pose.split(',')) {
      const [k, v] = kv.split('=');
      over[k] = Number(v);
    }
    await page.evaluate((o) => window.__pose(o), over);
  }
  const at = flag('at');
  if (at) {
    const a = at.split(',').map(Number);
    await page.evaluate((a) => window.__teleport(a[0], a[1], a[2], a[3]), a);
  }
  const view = flag('view');
  if (view) {
    await page.evaluate((v, d) => window.__view(v, d), view, Number(flag('dist', 16)));
  }
  if (camPos && camLook) {
    const p = camPos.split(',').map(Number);
    const l = camLook.split(',').map(Number);
    await page.evaluate((p, l) => window.__cam(p, l), p, l);
  }
  const stats = await page.evaluate(() => window.__stats());
  await new Promise((r) => setTimeout(r, 900));   // let the loading veil fade
  await page.screenshot({ path: out });

  console.log(`saved ${out}  t=${time}`);
  console.log(`gl: ${stats.gl} | ${stats.renderer}`);
  console.log(`draws: ${stats.calls}  tris: ${stats.tris}`);
  if (logs.length) console.log(logs.slice(-25).join('\n'));
} finally {
  await browser.close();
  if (server) server.kill('SIGTERM');
}
