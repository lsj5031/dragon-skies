// Real window, real vsync: the only frame-time number that describes play.
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
const A = '/Users/liu/Code/wingsoffire-cg-cglook-20261106';
const s = spawn('node', [A + '/tools/look-server.mjs'], { stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, LOOK_PORT: '5390' } });
await new Promise((res, rej) => { const t = setTimeout(() => rej(Error('server timeout')), 90000);
  s.stdout.on('data', d => { if (String(d).includes('"port"')) { clearTimeout(t); res(); } }); });
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: false,
  defaultViewport: { width: 1600, height: 900 },
  args: ['--window-size=1680,1000', '--window-position=40,40',
    '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding',
    '--disable-background-timer-throttling', '--enable-gpu', '--use-angle=metal',
    '--ignore-gpu-blocklist', '--mute-audio', '--no-first-run'],
  protocolTimeout: 300000,
});
try {
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:5390/?q=high', { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction('window.__ready === true', { timeout: 120000 });
  await page.waitForFunction('!!window.__dragon?.instance?._displayState', { timeout: 120000 });
  await page.evaluate(async () => { await window.__world.map.coast?.ready; });
  await new Promise(r => setTimeout(r, 2000));
  await page.evaluate(() => { window.__setTime(8); window.__teleport(26, 96, 700, Math.PI);
    for (let i = 0; i < 4; i++) window.__advanceFrame(1 / 60); window.__pause(false); });
  await new Promise(r => setTimeout(r, 1500));
  const fps = await page.evaluate(() => window.__benchRaf(240));
  const stats = await page.evaluate(() => window.__stats());
  const hidden = await page.evaluate(() => document.hidden);
  console.log(JSON.stringify({ hidden, medianMs: +fps.medianMs.toFixed(1), p95Ms: +fps.p95Ms.toFixed(1),
    p99Ms: +fps.p99Ms.toFixed(1), maxMs: +fps.maxMs.toFixed(1), over25Ms: fps.over25Ms, frames: fps.frames,
    fps: +(1000 / fps.medianMs).toFixed(1), calls: stats.calls, tris: stats.tris, renderer: stats.renderer }, null, 1));
} finally { await browser.close(); s.kill('SIGTERM'); }
