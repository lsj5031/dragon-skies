/**
 * Frame-time benchmark: renders N frames on the GPU and reports the cost of
 * the CPU-side rig update vs the draw.
 *   node tools/bench.mjs [frames] [quality]
 */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const frames = Number(process.argv[2] ?? 240);
const q = process.argv[3] ?? 'high';
const port = 5191;
const ping = async () => { try { return (await fetch(`http://127.0.0.1:${port}/`)).ok; } catch { return false; } };
let server = null;
if (!(await ping())) {
  server = spawn('npx', ['vite','--host','127.0.0.1','--port',String(port),'--strictPort'], { stdio:'ignore' });
  for (let i=0;i<80;i++){ await new Promise(r=>setTimeout(r,250)); if (await ping()) break; }
}
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true,
  args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=metal', `--window-size=1600,900`] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('pageerror:', e.message));
  await page.goto(`http://127.0.0.1:${port}/?q=${q}`, { waitUntil:'domcontentloaded' });
  await page.waitForFunction('window.__ready === true', { timeout: 120000 });
  await page.evaluate(() => window.__setTime(6));
  console.log(JSON.stringify(await page.evaluate((n) => window.__bench(n), frames)));
  // 10 s of simulation, timed in-page so the round trip is not counted; the ten
  // renders it does are amortised over 1200 fixed steps
  const stepMs = await page.evaluate(() => {
    let t = window.__setTime(20);
    const a = performance.now();
    for (let i = 0; i < 10; i++) t = window.__setTime(t + 1);
    return (performance.now() - a) / (10 * 120);
  });
  console.log(`CPU only: ${stepMs.toFixed(2)} ms per simulation step`);
  console.log('gpu:', (await page.evaluate(() => window.__stats())).renderer);
} finally { await browser.close(); if (server) server.kill(); }
