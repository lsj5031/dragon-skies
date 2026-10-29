/** One real 180s foreground flight. No stepping, pause, sync draw or power override. */
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const registry = execFileSync('/usr/sbin/ioreg', ['-n', 'Root', '-d', '1'], { encoding: 'utf8' });
const lock = { reported: registry.includes('CGSSessionScreenIsLocked'),
  locked: /"CGSSessionScreenIsLocked"\s*=\s*Yes/.test(registry),
  onConsole: /"kCGSSessionOnConsoleKey"\s*=\s*Yes/.test(registry) };
const result = { lock, snapshots: [], errors: [], mode: 'normal RAF, headed, high1600x900' };
let browser, profile;
try {
  if (lock.locked || !lock.onConsole) throw new Error('BLOCKED: console is locked or not on console; no bypass attempted');
  profile = mkdtempSync(`${out}/chrome-`);
  browser = await puppeteer.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: false, userDataDir: profile,
    ignoreDefaultArgs: ['--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'],
    args: ['--enable-gpu', '--use-angle=metal', '--window-size=1600,900'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  page.on('pageerror', e => result.errors.push(e.message));
  await page.goto('http://127.0.0.1:5175/?q=high&slice=coastal', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { timeout: 120000 });
  await page.bringToFront();
  await page.waitForFunction('!document.hidden && document.hasFocus()', { timeout: 5000 });
  await page.evaluate(() => {
    const start = performance.now();
    const run = window.__liveCoast = { start, intervals: [], hidden: 0, unfocused: 0, ownershipErrors: 0, done: false };
    let previous = start;
    const frame = now => {
      run.intervals.push(now - previous); previous = now;
      if (document.hidden) run.hidden++;
      if (!document.hasFocus()) run.unfocused++;
      const tour = window.__world.tour, flight = window.__dragon.instance.flight;
      if (tour.active && flight.input !== tour.input) run.ownershipErrors++;
      run.wallMs = now - start;
      if (run.hidden || run.unfocused) { run.blocked = 'Foreground lost; not a valid sustained foreground gate'; run.done = true; return; }
      if ((run.wallMs >= 180000 && !tour.active && tour.state.elapsed >= 180 - 1e-6) || run.wallMs >= 190000) run.done = true;
      else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  const snapshot = async phase => {
    const state = await page.evaluate(() => {
      const f = window.__dragon.instance.flight, tour = window.__world.tour, r = window.__three.renderer;
      const p = f.position.clone().project(window.__three.camera);
      return { wallMs: performance.now() - window.__liveCoast.start, samples: window.__liveCoast.intervals.length,
        hidden: document.hidden, focused: document.hasFocus(), flightTime: f.t, position: f.position.toArray(),
        speed: f.speed, tour: { active: tour.active, elapsed: tour.state.elapsed, index: tour.state.index,
          coastal: tour.state.coastal, owns: f.input === tour.input }, ndc: p.toArray(),
        resources: { geometries: r.info.memory.geometries, textures: r.info.memory.textures, programs: r.info.programs.length },
        drawingBuffer: [r.domElement.width, r.domElement.height], audio: window.__audio };
    });
    const metrics = await page.metrics();
    state.heapBytes = metrics.JSHeapUsedSize;
    state.domNodes = metrics.Nodes;
    result.snapshots.push({ phase, ...state });
    writeFileSync(`${out}/progress.json`, JSON.stringify(result, null, 2));
    console.log(JSON.stringify({ phase, wallMs: state.wallMs, samples: state.samples, tour: state.tour, hidden: state.hidden, resources: state.resources }));
    await page.screenshot({ path: `${out}/coast-${phase}.png` });
  };
  const began = Date.now();
  await snapshot('000');
  for (const seconds of [30, 60, 90, 120, 150, 180]) {
    await new Promise(r => setTimeout(r, Math.max(0, began + seconds * 1000 - Date.now())));
    if (await page.evaluate(() => !!window.__liveCoast.blocked)) break;
    await snapshot(String(seconds).padStart(3, '0'));
  }
  await page.waitForFunction('window.__liveCoast.done', { timeout: 12000 });
  result.raf = await page.evaluate(() => window.__liveCoast);
  if (result.raf.blocked) throw new Error(`BLOCKED: ${result.raf.blocked}`);
  await snapshot('end');
  const a = [...result.raf.intervals].sort((x, y) => x - y), n = a.length;
  result.timing = { samples: n, wallMs: result.raf.wallMs, meanMs: a.reduce((x, y) => x + y, 0) / n,
    p95Ms: a[Math.floor(n * .95)], p99Ms: a[Math.floor(n * .99)], maxMs: a.at(-1),
    over16_67: a.filter(x => x > 16.67).length, over25: a.filter(x => x > 25).length };
  const first = result.snapshots[0], last = result.snapshots.at(-1);
  result.drift = { heapBytes: last.heapBytes - first.heapBytes, domNodes: last.domNodes - first.domNodes,
    resources: Object.fromEntries(Object.keys(first.resources).map(k => [k, last.resources[k] - first.resources[k]])) };
  assert(n > 10000 && result.raf.wallMs >= 180000 && !result.raf.hidden && !result.raf.unfocused);
  assert(first.tour.active && first.tour.owns && first.tour.elapsed < 5);
  assert(!last.tour.active && last.tour.elapsed >= 180 - 1e-6 && last.flightTime - first.flightTime >= 179);
  assert.equal(result.raf.ownershipErrors, 0);
  assert(result.snapshots.every(s => s.drawingBuffer[0] === 1600 && s.drawingBuffer[1] === 900));
  assert.deepEqual(result.errors, []);
  assert(result.timing.p95Ms <= 16.67, 'original sustained RAF p95 gate');
  result.passed = true;
  console.log(JSON.stringify({ passed: true, timing: result.timing, drift: result.drift }));
} catch (e) {
  result.failure = e.stack; process.exitCode = 1; console.error(e);
} finally {
  writeFileSync(`${out}/results.json`, JSON.stringify(result, null, 2));
  if (browser) await browser.close();
  if (profile) rmSync(profile, { recursive: true, force: true });
}
