/** Bounded real foreground RAF comparison, never a synchronous benchmark. */
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const registry = execFileSync('/usr/sbin/ioreg', ['-n', 'Root', '-d', '1'], { encoding: 'utf8' });
const result = { lock: { reported: registry.includes('CGSSessionScreenIsLocked'),
  locked: /"CGSSessionScreenIsLocked"\s*=\s*Yes/.test(registry),
  onConsole: /"kCGSSessionOnConsoleKey"\s*=\s*Yes/.test(registry) }, errors: [] };
let browser, profile;
try {
  assert(!result.lock.locked && result.lock.onConsole, 'BLOCKED locked/off-console; no bypass');
  profile = mkdtempSync(`${out}/chrome-`);
  browser = await puppeteer.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: false, userDataDir: profile,
    ignoreDefaultArgs: ['--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'],
    args: ['--enable-gpu', '--use-angle=metal', '--window-size=1600,900'],
  });
  const p = await browser.newPage();
  await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  p.on('pageerror', e => result.errors.push(e.message));
  await p.goto('http://127.0.0.1:5175/?q=high');
  await p.waitForFunction('window.__ready');
  await p.bringToFront();
  await p.waitForFunction('!document.hidden && document.hasFocus()');
  result.raf = await p.evaluate(() => new Promise(resolve => {
    window.__teleport(120, 70, 400, Math.PI); window.__key('e');
    const run = { intervals: [], hidden: 0, unfocused: 0, phases: [], startTime: window.__dragon.instance.flight.t };
    let start, previous, stage = 0;
    function sample(now) {
      start ??= now;
      if (previous !== undefined) run.intervals.push(now - previous);
      previous = now;
      run.hidden += +document.hidden; run.unfocused += +!document.hasFocus();
      const wall = now - start;
      if (stage === 0 && wall >= 22000) { run.phases.push({ wall, perched: window.__dragon.instance.flight.perched }); window.__key('e'); stage++; }
      if (stage === 1 && wall >= 24000) { window.__key('a'); stage++; }
      if (stage === 2 && wall >= 26000) { window.__key('a', false); window.__key('f'); window.__key('r'); stage++; }
      if (stage === 3 && wall >= 28000) { window.__key('f', false); stage++; }
      if (run.hidden || run.unfocused || wall >= 30000) {
        run.wallMs = wall; run.endTime = window.__dragon.instance.flight.t;
        run.drawingBuffer = [window.__three.renderer.domElement.width, window.__three.renderer.domElement.height];
        resolve(run);
      } else requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  }));
  const r = result.raf, a = [...r.intervals].sort((a, b) => a - b), n = a.length;
  result.timing = { samples: n, meanMs: a.reduce((a, b) => a + b, 0) / n, p95Ms: a[Math.floor(n * .95)],
    p99Ms: a[Math.floor(n * .99)], maxMs: a.at(-1), over16_67: a.filter(x => x > 16.67).length };
  assert(!r.hidden && !r.unfocused && r.wallMs >= 30000 && n > 1500);
  assert(r.endTime - r.startTime > 29 && r.phases[0].perched, 'normal app time and actual perch/takeoff exercised');
  assert.deepEqual(r.drawingBuffer, [1600, 900]);
  assert.deepEqual(result.errors, []);
  assert(result.timing.p95Ms <= 16.67);
  result.passed = true;
  console.log(JSON.stringify({ lock: result.lock, timing: result.timing, wallMs: r.wallMs,
    hidden: r.hidden, unfocused: r.unfocused, flightSeconds: r.endTime - r.startTime }));
} catch (e) { result.failure = e.stack; process.exitCode = 1; console.error(e); }
finally {
  writeFileSync(`${out}/results.json`, JSON.stringify(result, null, 2));
  if (browser) await browser.close();
  if (profile) rmSync(profile, { recursive: true, force: true });
}
