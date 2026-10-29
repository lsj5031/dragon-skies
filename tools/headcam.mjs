/**
 * Head-camera capture: press H and grab close-ups of the skull while flying.
 *   node tools/headcam.mjs [--times 3,7,11] [--prefix headcam]
 * Writes shots/<prefix>-<t>.png and prints the rig's distance to the head.
 */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const port = Number(process.env.PORT ?? 5197);
const out = process.env.OUT ?? 'shots';
mkdirSync(out, { recursive: true });
const ping = async () => { try { return (await fetch(`http://127.0.0.1:${port}/`)).ok; } catch { return false; } };
let server = null;
if (!(await ping())) {
  server = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: 'ignore' });
  for (let i = 0; i < 120; i++) { await new Promise(r => setTimeout(r, 250)); if (await ping()) break; }
}
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--enable-gpu', '--use-angle=metal', '--hide-scrollbars'] });
try {
  const page = await browser.newPage();
  await page.setCacheEnabled(false);
  await page.setViewport({ width: 1200, height: 700 });
  page.on('pageerror', e => console.log('pageerror:', e.message));
  await page.goto(`http://127.0.0.1:${port}/?q=high&v=${Date.now()}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready === true', { timeout: 120000 });
  await page.evaluate(() => window.__pause(true));
  await page.keyboard.press('h');
  for (const t of [3, 7, 11]) {
    await page.evaluate(tt => window.__setTime(tt), t);
    await page.screenshot({ path: `${out}/headcam-${t}.png` });
    const m = await page.evaluate(() => {
      const T = window.__three, i = T.dragon.instance;
      const hp = i.headGroup.position.clone().applyQuaternion(i.group.quaternion).add(i.group.position);
      return { mode: T.camRig.mode, cam: T.camera.position.toArray().map(v => +v.toFixed(2)),
               hp: hp.toArray().map(v => +v.toFixed(2)),
               d: +T.camera.position.distanceTo(hp).toFixed(2) };
    });
    console.log('t', t, JSON.stringify(m));
  }
} finally { await browser.close(); if (server) server.kill(); }
