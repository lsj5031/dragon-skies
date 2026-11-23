/**
 * Phase 3.2 regression: 60 Hz fixed step and the four-step catch-up cap.
 *
 *   node tools/advance-budget-test.mjs
 *
 * Drives the real dev page through the same `advance()` path at 120/60/30/20 Hz
 * frame cadences and a multi-second stall. A frame may consume at most four
 * 1/60 s steps; excess time is dropped, not carried. At 20 Hz a 50 ms frame
 * needs three steps, so it keeps real-time simulation at 60 Hz.
 */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const port = Number(process.env.PORT ?? 5399);

const ping = async () => { try { return (await fetch(`http://127.0.0.1:${port}/`)).ok; } catch { return false; } };
let server = null;
if (!(await ping())) {
  server = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: 'ignore' });
  let ready = false;
  for (let i = 0; i < 80; i++) {
    await new Promise((r) => setTimeout(r, 250));
    if (await ping()) { ready = true; break; }
  }
  if (!ready) throw new Error('Vite did not start');
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal', '--window-size=1200,700'],
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 700, deviceScaleFactor: 1 });
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await page.goto(`http://127.0.0.1:${port}/?q=low`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction('window.__ready === true', { timeout: 120000 });

  const rows = await page.evaluate(() => {
    const HZ = 60;
    const read = () => window.__setTime(0);
    const run = (dt) => {
      const before = read();
      window.__advanceFrame(dt);
      return window.__setTime(0) - before;
    };
    const flush = () => run(0.2);
    const cadence = (name, hz, frames, expected) => {
      flush();
      const before = read();
      for (let i = 0; i < frames; i++) window.__advanceFrame(1 / hz);
      const delta = window.__setTime(0) - before;
      return { name, dt: 1 / hz, frames, expected, steps: Math.round(delta * HZ), delta };
    };
    flush();
    const cases = [
      cadence('120 Hz frames', 120, 120, 60),
      cadence('60 Hz frames', 60, 60, 60),
      cadence('30 Hz frames', 30, 30, 60),
      cadence('20 Hz frames', 20, 20, 60),
    ];
    flush();
    const stall = run(5);
    const stalls = Array.from({ length: 8 }, () => Math.round(run(0.2) * HZ));
    return { cases, stall: { delta: stall, steps: Math.round(stall * HZ), expected: 4 }, stalls };
  });

  const problems = [];
  for (const row of rows.cases) {
    if (row.steps !== row.expected)
      problems.push(`${row.name}: ${row.steps} steps, expected ${row.expected}`);
  }
  if (rows.stall.steps !== rows.stall.expected)
    problems.push(`5 s stall: ${rows.stall.steps} steps, expected ${rows.stall.expected}`);
  if (rows.stalls.some((n) => n !== 4))
    problems.push(`repeated stalls did not stay at four steps: ${rows.stalls.join(', ')}`);
  if (pageErrors.length) problems.push(`page errors: ${pageErrors.join('; ')}`);

  const summary = { ...rows, pageErrors, problems, pass: problems.length === 0 };
  console.log(JSON.stringify(summary, null, 2));
  if (problems.length) {
    console.error(`advance budget: FAIL — ${problems.join('; ')}`);
    process.exitCode = 1;
  } else {
    console.log('advance budget: PASS — 60 Hz cadence and the four-step cap hold at 120/60/30/20 Hz and a 5 s stall');
  }
} finally {
  await browser.close();
  if (server) server.kill();
}
