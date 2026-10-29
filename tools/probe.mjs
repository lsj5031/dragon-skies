/**
 * Behaviour probe: boots the page, steps the simulation, and prints a table of
 * the flight state so the motion can be judged as numbers, not just pictures.
 *
 *   node tools/probe.mjs [seconds] [step] [port]
 */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const seconds = Number(process.argv[2] ?? 26);
const step = Number(process.argv[3] ?? 0.5);
const port = Number(process.argv[4] ?? 5188);

const ping = async () => {
  try { return (await fetch(`http://127.0.0.1:${port}/`)).ok; } catch { return false; }
};

let server = null;
if (!(await ping())) {
  server = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: 'ignore' });
  for (let i = 0; i < 80; i++) {
    await new Promise((r) => setTimeout(r, 250));
    if (await ping()) break;
  }
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--enable-gpu', '--use-angle=metal'],
});
const page = await browser.newPage();
page.on('pageerror', (e) => console.error('pageerror:', e.message));
await page.goto(`http://127.0.0.1:${port}/?q=low`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction('window.__ready === true', { timeout: 120000 });

const log = await page.evaluate((s, st) => window.__log(s, st), seconds, step);
console.log('t     alt   spd   mode    roll    pitch   amp   phase  jaw   spr   sweep');
for (const r of log) {
  console.log(
    String(r.t).padEnd(6), String(r.alt).padEnd(6), String(r.spd).padEnd(6), r.mode.padEnd(8),
    String(r.roll).padEnd(8), String(r.pitch).padEnd(8), String(r.amp).padEnd(6),
    String(r.phase).padEnd(7), String(r.jaw).padEnd(6), String(r.spread).padEnd(6), r.sweep
  );
}

await browser.close();
if (server) server.kill();
