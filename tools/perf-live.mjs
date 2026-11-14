/**
 * Live-loop frame test in a real (headed) window, at DPR 1 and DPR 2.
 *
 * This is the number that matters for "60 fps": requestAnimationFrame in a
 * visible window, with the simulation running, on the shipped quality path.
 * The forced-sync audit is CPU-bound on this driver, so it cannot answer it.
 *
 *   node tools/perf-live.mjs [frames] [--check] [--throttle=4] [--url=URL]
 *
 * --check fails the run when the shipped path regresses past the 60 fps budget
 * (DPR 1 median 12 ms, DPR 2 p95 25 ms, no frame over 25 ms). --throttle slows
 * the CPU via CDP to estimate older hardware; --check is skipped while throttled.
 * --url runs that budget against an already-deployed build instead of starting
 * Vite. Production strips the __bench* globals, so this mode samples
 * requestAnimationFrame and the HUD's fps: the shipped path's frame pacing,
 * without the dev-only submit/sim breakdown.
 */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import { mkdirSync, writeFileSync } from 'node:fs';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const args = process.argv.slice(2);
const frames = Number(args.find((a) => /^\d+$/.test(a)) ?? 180);
const check = args.includes('--check');
const throttle = Number(args.find((a) => a.startsWith('--throttle='))?.slice(11) ?? 0);
const url = args.find((a) => a.startsWith('--url='))?.slice(6);
const port = Number(process.env.PORT ?? 5191);
const out = process.env.OUT;
if (out) mkdirSync(out, { recursive: true });

const ping = async () => { try { return (await fetch(`http://127.0.0.1:${port}/`)).ok; } catch { return false; } };
let server = null;
if (!url && !(await ping())) {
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
    const target = url ?? `http://127.0.0.1:${port}/?q=high`;
    await page.goto(target, { waitUntil: 'domcontentloaded' });
    if (url) {
      await page.waitForFunction(() => document.getElementById('loading')?.classList.contains('gone'),
        { timeout: 120000 });
      await page.bringToFront();
      // Let the scan's textures finish decoding and uploading. Sampling during
      // load counts that one-off upload as a frame stall; the dev branch gets
      // the same warm-up from its forced 8 s of simulation before measuring.
      await new Promise((r) => setTimeout(r, 8000));
    } else {
      await page.waitForFunction('window.__ready === true', { timeout: 120000 });
      await page.bringToFront();
      await new Promise((r) => setTimeout(r, 800));
      await page.evaluate(() => { window.__setTime(8); window.__resume(); });
      await new Promise((r) => setTimeout(r, 2500));
    }

    const info = await page.evaluate(() => ({
      dpr: window.devicePixelRatio,
      buffer: [document.querySelector('canvas')?.width, document.querySelector('canvas')?.height],
      hidden: document.hidden,
      hudFps: document.getElementById('fps')?.textContent ?? null,
    }));
    // The deployed bundle has no __benchRaf; measure the same presented frames
    // from the outside, so a stalled main thread still shows up as a gap.
    const raf = url ? await page.evaluate((n) => new Promise((resolve) => {
      const intervals = [];
      let prev = null, background = document.hidden;
      const visibility = () => { background ||= document.hidden; };
      document.addEventListener('visibilitychange', visibility);
      function sample(now) {
        if (prev !== null) intervals.push(now - prev);
        prev = now;
        if (intervals.length < n) { requestAnimationFrame(sample); return; }
        document.removeEventListener('visibilitychange', visibility);
        const sorted = intervals.slice().sort((a, b) => a - b);
        const percentile = (p) => sorted[Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)];
        resolve({ frames: n, background, intervals, meanMs: intervals.reduce((a, b) => a + b, 0) / n,
          medianMs: percentile(0.5), p95Ms: percentile(0.95), p99Ms: percentile(0.99),
          maxMs: sorted.at(-1), over25Ms: intervals.filter((ms) => ms > 25).length });
      }
      requestAnimationFrame(sample);
    }), frames) : await page.evaluate((n) => (window.__drawRaf ?? window.__benchRaf)(n), frames);
    const row = { dpr, ...info, raf: { medianMs: raf.medianMs, meanMs: raf.meanMs, p95Ms: raf.p95Ms,
      p99Ms: raf.p99Ms, over25Ms: raf.over25Ms, frames: raf.frames } };
    let extra = '| live production bundle';
    if (!url) {
      const submit = await page.evaluate(() => window.__bench(90));
      const cpu = await page.evaluate(() => window.__benchCpu(480));
      const stats = await page.evaluate(() => window.__stats());
      Object.assign(row, { submit, cpu, stats });
      extra = `| submit ${submit.msPerFrame} ms (sync ${submit.msPerFrameSync}) `
        + `| sim ${cpu.msPerStep.toFixed(3)} ms | ${stats.calls} draws ${(stats.tris / 1e6).toFixed(2)}M tris`;
    }
    rows.push(row);
    console.log(`${url ? 'deployed ' : ''}dpr ${dpr}: buffer ${info.buffer.join('x')} hidden=${info.hidden} `
      + `hud ${info.hudFps ?? 'n/a'} | median ${raf.medianMs.toFixed(2)} mean ${raf.meanMs.toFixed(2)} `
      + `p95 ${raf.p95Ms.toFixed(2)} over25 ${raf.over25Ms}/${raf.frames} ` + extra);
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
    const where = url ? ` (deployed ${new URL(url).origin})` : '';
    if (fail.length) {
      console.log(`perf check${where}: FAIL — ` + fail.join('; '));
      process.exitCode = 1;
    } else {
      console.log(`perf check${where}: PASS`);
    }
  } else if (check) {
    console.log(`perf check: skipped (CPU throttled ${throttle}x)`);
  }
} finally {
  await browser.close();
  if (server) server.kill();
}
