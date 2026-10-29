/**
 * Evaluate an expression inside the running page.
 *   node tools/dbg.mjs "window.__three.dragon.instance.flight.mode"
 *   node tools/dbg.mjs "window.__log(6, 1)" --time 3
 */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const expr = process.argv[2] ?? '1';
const timeIdx = process.argv.indexOf('--time');
const time = timeIdx > 0 ? Number(process.argv[timeIdx + 1]) : 0;
const port = Number(process.env.PORT ?? 5189);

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
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error('pageerror:', e.message));
  await page.goto(`http://127.0.0.1:${port}/?q=low`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready === true', { timeout: 120000 });
  if (time) {
    await page.evaluate((t) => window.__setTime(t), time);
    await page.evaluate(() => window.__pause(true));
  }
  const out = await page.evaluate(new Function(`return (${expr});`));
  console.log(typeof out === 'string' ? out : JSON.stringify(out, null, 0));
} finally {
  await browser.close();
  if (server) server.kill();
}
