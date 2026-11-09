/**
 * Live-loop frame test in a real (headed) window, at DPR 1 and DPR 2.
 *
 * This is the number that matters for "60 fps": requestAnimationFrame in a
 * visible window, with the simulation running, on the shipped quality path.
 * The forced-sync audit is CPU-bound on this driver, so it cannot answer it.
 *
 *   node tools/perf-live.mjs [frames] [--check] [--throttle=4]
 *
 * --check fails the run when the shipped path regresses past the 60 fps budget
 * (DPR 1 median 12 ms, DPR 2 p95 25 ms, no frame over 25 ms). --throttle slows
 * the CPU via CDP to estimate older hardware; --check is skipped while throttled.
 */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import { mkdirSync, writeFileSync } from 'node:fs';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const args = process.argv.slice(2);
const frames = Number(args.find((a) => /^\d+$/.test(a)) ?? 180);
const check = args.includes('--check');
const throttle = Number(args.find((a) => a.startsWith('--throttle='))?.slice(11) ?? 0);
const port = Number(process.env.PORT ?? 5191);
const out = process.env.OUT;
if (out) mkdirSync(out, { recursive: true });

const ping = async () => { try { return (await fetch(`http://127.0.0.1:${port}/`)).ok; } catch { return false; } };
let server = null;
if (!(await ping())) {
  server = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: 'ignore' });
  for (let i = 0; i < 80; i++) { await new Promise((r) => setTimeout(r, 250)); if (await ping()) break; }
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: false,
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal', '--window-size=1600,900'],
});
const rows = [];
try {
  for (const dpr of [1, 2]) {
    const page = await browser.newPage();
    if (throttle > 0) {
      const client = await page.createCDPSession();
      await client.send('Emulation.setCPUThrottlingRate', { rate: throttle });
    }
    await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: dpr });
    page.on('pageerror', (e) => console.error('pageerror:', e.message));
    await page.goto(`http://127.0.0.1:${port}/?q=high`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction('window.__ready === true', { timeout: 120000 });
    await page.bringToFront();
    await new Promise((r) => setTimeout(r, 800));
    await page.evaluate(() => { window.__setTime(8); window.__resume(); });
    await new Promise((r) => setTimeout(r, 2500));

    const info = await page.evaluate(() => ({
      dpr: window.devicePixelRatio,
      buffer: [window.__three.renderer.domElement.width, window.__three.renderer.domElement.height],
      hidden: document.hidden,
    }));
    const raf = await page.evaluate((n) => window.__benchRaf(n), frames);
    const submit = await page.evaluate(() => window.__bench(90));
    const cpu = await page.evaluate(() => window.__benchCpu(480));
    const stats = await page.evaluate(() => window.__stats());
    const row = { dpr, ...info, raf: { medianMs: raf.medianMs, meanMs: raf.meanMs, p95Ms: raf.p95Ms,
      p99Ms: raf.p99Ms, over25Ms: raf.over25Ms, frames: raf.frames }, submit, cpu, stats };
    rows.push(row);
    console.log(`dpr ${dpr}: buffer ${info.buffer.join('x')} hidden=${info.hidden} `
      + `median ${raf.medianMs.toFixed(2)} mean ${raf.meanMs.toFixed(2)} p95 ${raf.p95Ms.toFixed(2)} `
      + `over25 ${raf.over25Ms}/${raf.frames} | submit ${submit.msPerFrame} ms (sync ${submit.msPerFrameSync}) `
      + `| sim ${cpu.msPerStep.toFixed(3)} ms | ${stats.calls} draws ${(stats.tris / 1e6).toFixed(2)}M tris`);
    if (out) writeFileSync(`${out}/live.json`, JSON.stringify(rows, null, 2));
    await page.close();
    await new Promise((r) => setTimeout(r, 1000));
  }

  if (check && throttle === 0) {
    const fail = [];
    const byDpr = (d) => rows.find((r) => r.dpr === d);
    const d1 = byDpr(1), d2 = byDpr(2);
    if (!d1 || d1.raf.medianMs > 12) fail.push(`dpr 1 median ${d1?.raf.medianMs ?? 'missing'} > 12 ms`);
    if (!d2 || d2.raf.medianMs > 20) fail.push(`dpr 2 median ${d2?.raf.medianMs ?? 'missing'} > 20 ms`);
    if (!d2 || d2.raf.p95Ms > 25) fail.push(`dpr 2 p95 ${d2?.raf.p95Ms ?? 'missing'} > 25 ms`);
    if ((d1?.raf.over25Ms ?? 1) > 0) fail.push(`dpr 1 frames over 25 ms: ${d1?.raf.over25Ms}`);
    if ((d2?.raf.over25Ms ?? 1) > 0) fail.push(`dpr 2 frames over 25 ms: ${d2?.raf.over25Ms}`);
    if (fail.length) {
      console.log('perf check: FAIL — ' + fail.join('; '));
      process.exitCode = 1;
    } else {
      console.log('perf check: PASS');
    }
  } else if (check) {
    console.log(`perf check: skipped (CPU throttled ${throttle}x)`);
  }
} finally {
  await browser.close();
  if (server) server.kill();
}
