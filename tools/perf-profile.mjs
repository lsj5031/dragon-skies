/** CPU profile of the live fixed step, to find what the 60 fps target is spending. */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import { mkdirSync, writeFileSync } from 'node:fs';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const steps = Number(process.argv[2] ?? 600);
const port = Number(process.env.PORT ?? 5191);
const out = process.env.OUT; if (out) mkdirSync(out, { recursive: true });
const ping = async () => { try { return (await fetch(`http://127.0.0.1:${port}/`)).ok; } catch { return false; } };
let server = null;
if (!(await ping())) { server = spawn('npx', ['vite','--host','127.0.0.1','--port',String(port),'--strictPort'], { stdio:'ignore' });
  for (let i=0;i<80;i++){ await new Promise(r=>setTimeout(r,250)); if (await ping()) break; } }
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true,
  args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=metal','--window-size=1600,900'] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width:1600, height:900, deviceScaleFactor:1 });
  await page.goto(`http://127.0.0.1:${port}/?q=high`, { waitUntil:'domcontentloaded' });
  await page.waitForFunction('window.__ready === true', { timeout:120000 });
  await page.evaluate(() => { window.__setTime(8); window.__resume(); });
  await new Promise(r => setTimeout(r, 2000));
  const session = await page.createCDPSession();
  await session.send('Profiler.enable');
  await session.send('Profiler.setSamplingInterval', { interval: 100 });
  await session.send('Profiler.start');
  const cpu = await page.evaluate((n) => window.__benchCpu(n), steps);
  const { profile } = await session.send('Profiler.stop');
  const nodes = new Map(profile.nodes.map(n => [n.id, n]));
  const self = new Map(); const byUrl = new Map();
  const dt = profile.timeDeltas ?? [];
  for (let i = 0; i < (profile.samples ?? []).length; i++) {
    const n = nodes.get(profile.samples[i]); if (!n) continue;
    const f = n.callFrame; const ms = (dt[i] ?? 0) / 1000;
    const key = `${f.functionName || '(anonymous)'}  ${f.url.split('/').slice(-2).join('/')}:${f.lineNumber + 1}`;
    self.set(key, (self.get(key) ?? 0) + ms);
    const u = f.url.includes('/src/') ? f.url.split('/src/')[1].split('?')[0] : (f.url ? 'other' : 'native');
    byUrl.set(u, (byUrl.get(u) ?? 0) + ms);
  }
  const top = [...self].sort((a,b) => b[1]-a[1]).slice(0, 24).map(([k,ms]) => [k, +ms.toFixed(0)]);
  const urls = [...byUrl].sort((a,b) => b[1]-a[1]).slice(0, 16).map(([k,ms]) => [k, +ms.toFixed(0)]);
  console.log('cpu:', JSON.stringify(cpu));
  console.log('self ms:'); for (const [k,ms] of top) console.log(`  ${String(ms).padStart(5)}  ${k}`);
  console.log('by file:'); for (const [k,ms] of urls) console.log(`  ${String(ms).padStart(5)}  ${k}`);
  if (out) writeFileSync(`${out}/profile.json`, JSON.stringify(profile));
} finally { await browser.close(); if (server) server.kill(); }
