/** Verifies the WASD intent layer actually steers the dragon. */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const port = Number(process.env.PORT ?? 5193);
const ping = async () => { try { return (await fetch(`http://127.0.0.1:${port}/`)).ok; } catch { return false; } };
let server = null;
if (!(await ping())) {
  server = spawn('npx', ['vite','--host','127.0.0.1','--port',String(port),'--strictPort'], { stdio:'ignore' });
  for (let i=0;i<80;i++){ await new Promise(r=>setTimeout(r,250)); if (await ping()) break; }
}
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args:['--enable-gpu','--use-angle=metal'] });
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error('pageerror:', e.message));
  await page.goto(`http://127.0.0.1:${port}/?q=low`, { waitUntil:'domcontentloaded' });
  await page.waitForFunction('window.__ready === true', { timeout: 120000 });
  const snap = () => page.evaluate(() => {
    const s = window.__three.dragon.state;
    const c = window.__three.dragon.instance.controls;
    return { head: +s.heading.toFixed(3), roll: +s.roll.toFixed(3), alt: +s.position.y.toFixed(1),
             mode: s.mode, amp: +c.flapAmp.toFixed(2), spd: +s.speed.toFixed(1) };
  });
  await page.evaluate(() => window.__setTime(6));
  console.log('idle        ', JSON.stringify(await snap()));

  const press = (k) => page.evaluate((k) => window.__key(k, true), k);
  const release = (k) => page.evaluate((k) => window.__key(k, false), k);

  await press('a'); await page.evaluate(() => window.__setTime(9));   // 3 s of left bank
  console.log('A  (left)   ', JSON.stringify(await snap()));
  await release('a');

  await press('d'); await page.evaluate(() => window.__setTime(12));
  console.log('D  (right)  ', JSON.stringify(await snap()));
  await release('d');

  await press('w'); await page.evaluate(() => window.__setTime(16));
  console.log('W  (dive)   ', JSON.stringify(await snap()));
  await release('w');

  await press('s'); await page.evaluate(() => window.__setTime(21));
  console.log('S  (climb)  ', JSON.stringify(await snap()));

  await press('Shift'); await page.evaluate(() => window.__setTime(25));
  console.log('S+Shift     ', JSON.stringify(await snap()));
  await release('s'); await release('Shift');

  // tucking the wings on a level course is the sprint control: it must gain
  // speed rather than starve the thrust that produces it
  await press('Shift'); await page.evaluate(() => window.__setTime(30));
  console.log('Shift       ', JSON.stringify(await snap()));
  await release('Shift');

  await page.evaluate(() => window.__setTime(38));                    // hand back to autopilot
  console.log('released    ', JSON.stringify(await snap()));
} finally { await browser.close(); if (server) server.kill(); }
