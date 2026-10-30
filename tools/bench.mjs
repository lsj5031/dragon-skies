/**
 * Frame-time benchmark: renders N frames on the GPU and reports the cost of
 * the CPU-side rig update vs the draw.
 *   node tools/bench.mjs [frames] [quality]
 */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import { mkdirSync, writeFileSync } from 'node:fs';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const rawArgs = process.argv.slice(2);
const numArg = rawArgs.find(a => /^\d+$/.test(a));
const qualArg = rawArgs.find(a => /^(high|medium|low)$/.test(a));
const urlArg = rawArgs.find(a => /^https?:\/\//.test(a));
const frames = Number(numArg ?? 240);
const q = qualArg ?? (urlArg?.includes('q=medium') ? 'medium' : urlArg?.includes('q=low') ? 'low' : 'high');
const port = Number(process.env.PORT ?? (urlArg ? new URL(urlArg).port || 5191 : 5191));
const out = process.env.OUT;
if (out) mkdirSync(out, { recursive: true });
const ping = async () => { try { return (await fetch(`http://127.0.0.1:${port}/`)).ok; } catch { return false; } };
let server = null;
if (!(await ping())) {
  server = spawn('npx', ['vite','--host','127.0.0.1','--port',String(port),'--strictPort'], { stdio:'ignore' });
  for (let i=0;i<80;i++){ await new Promise(r=>setTimeout(r,250)); if (await ping()) break; }
}
const browser = await puppeteer.launch({ executablePath: CHROME, headless: process.env.HEADED !== '1',
  args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=metal', `--window-size=1600,900`] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('pageerror:', e.message));
  await page.goto(`http://127.0.0.1:${port}/?q=${q}`, { waitUntil:'domcontentloaded' });
  await page.waitForFunction('window.__ready === true', { timeout: 120000 });
  await page.bringToFront();
  await page.evaluate(() => { window.__pause(true); window.__setTime(6); window.__benchCpu(240); });
  const submission = await page.evaluate((n) => window.__bench(n), frames);
  console.log('submission:', JSON.stringify(submission));
  const forcedSync = await page.evaluate((n) => window.__bench(n, true), frames);
  console.log('forced sync (not display FPS):', JSON.stringify(forcedSync));
  // 10 s of simulation, timed in-page so the round trip is not counted; the ten
  // renders it does are amortised over 1200 fixed steps
  const session = await page.createCDPSession();
  await session.send('Profiler.enable');
  await session.send('Profiler.start');
  const cpu = await page.evaluate(() => window.__benchCpu(1200));
  const { profile } = await session.send('Profiler.stop');
  const counts = new Map(), nodes = new Map(profile.nodes.map(n => [n.id, n]));
  for (const id of profile.samples ?? []) {
    const f = nodes.get(id)?.callFrame;
    if (!f) continue;
    const key = `${f.functionName || '(anonymous)'} ${f.url}:${f.lineNumber + 1}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  console.log('CPU only:', JSON.stringify(cpu));
  console.log('profile top self samples:', JSON.stringify([...counts].sort((a, b) => b[1] - a[1]).slice(0, 20)));
  await page.evaluate(() => window.__resume());
  await new Promise(r => setTimeout(r, 1500));
  const raf = await page.evaluate(n => window.__benchRaf(n), Math.max(180, frames));
  console.log('actual RAF:', JSON.stringify({ ...raf, intervals: undefined, headed: process.env.HEADED === '1',
    jitterBudgetMs: raf.medianMs * 1.5 + 2, stablePacing: raf.p95Ms <= raf.medianMs * 1.5 + 2 }));
  if (out) {
    writeFileSync(`${out}/profile.json`, JSON.stringify(profile));
    writeFileSync(`${out}/timing.json`, JSON.stringify({
      submission,
      forcedSync,
      msPerFrameSync: forcedSync.msPerFrameSync,
      cpu,
      msPerStep: cpu.msPerStep,
      raf,
      rafP95Ms: raf.p95Ms,
      headed: process.env.HEADED === '1',
    }, null, 2));
    await page.screenshot({ path: `${out}/foreground.png` });
  }
  console.log('gpu:', (await page.evaluate(() => window.__stats())).renderer);
} finally { await browser.close(); if (server) server.kill(); }
