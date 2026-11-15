/**
 * Actual landmark tour, flown through the normal game loop at DPR 2.
 *
 * This is deliberately not a camera sweep and not a teleport route. It presses
 * T in the real page, verifies the tour owns the flight input, then samples the
 * rendered frames in segments while the autopilot flies. Position and tour state
 * are captured at each segment so a long frame can be separated from a leg that
 * is simply long, and a stationary animal is reported as stuck.
 *
 *   node tools/tour-flight.mjs [--max-seconds=540] [--segment-frames=600]
 *                              [--legs=10] [--dpr=2] [--max-leg-seconds=180]
 *
 * Output: shots/perf/tour-flight/summary.json
 */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const args = process.argv.slice(2);
const flag = (name, fallback) => Number(args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback);
const maxSeconds = Math.max(5, flag('max-seconds', 540));
const segmentFrames = Math.max(60, flag('segment-frames', 600));
const targetLegs = Math.max(1, flag('legs', 10));
const dpr = Math.max(1, flag('dpr', 2));
const maxLegSeconds = Math.max(30, flag('max-leg-seconds', 180));
const startTime = flag('time', 8);
const fromArg = args.find((a) => a.startsWith('--from='))?.slice('--from='.length);
const from = fromArg ? fromArg.split(',').map(Number) : null;
const heading = flag('heading', NaN);
const port = Number(process.env.PORT ?? 5399);
const out = process.env.OUT ?? 'shots/perf/tour-flight';
mkdirSync(out, { recursive: true });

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

const round = (n) => Math.round(n * 100) / 100;
const percentile = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)];
const summarize = (intervals) => {
  const sorted = intervals.slice().sort((a, b) => a - b);
  return {
    frames: intervals.length,
    meanMs: round(intervals.reduce((a, b) => a + b, 0) / intervals.length),
    medianMs: round(percentile(sorted, 0.5)),
    p95Ms: round(percentile(sorted, 0.95)),
    p99Ms: round(percentile(sorted, 0.99)),
    maxMs: round(sorted.at(-1)),
    over25Ms: intervals.filter((ms) => ms > 25).length,
    over33Ms: intervals.filter((ms) => ms > 100 / 3).length,
    over50Ms: intervals.filter((ms) => ms > 50).length,
  };
};

const report = {
  meta: {
    generatedAt: new Date().toISOString(),
    mode: 'actual landmark tour',
    start: 'trusted page keyboard T',
    dpr,
    segmentFrames,
    maxSeconds,
    targetLegs,
    maxLegSeconds,
    startTime,
    from,
    viewport: [1600, 900],
  },
  start: null,
  segments: [],
  legs: [],
  stalls: [],
  faults: [],
  errors: [],
};

const save = () => writeFileSync(`${out}/summary.json`, JSON.stringify(report, null, 2) + '\n');

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: false,
  args: [
    '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal',
    '--window-size=1600,900', '--hide-scrollbars', '--mute-audio',
    '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding',
    '--disable-features=CalculateNativeWinOcclusion,IntensiveWakeUpThrottling',
  ],
  protocolTimeout: 600000,
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: dpr });
  page.on('pageerror', (e) => report.errors.push({ type: 'pageerror', message: e.message }));
  page.on('console', (m) => { if (m.type() === 'error') report.errors.push({ type: 'console', text: m.text() }); });
  await page.goto(`http://127.0.0.1:${port}/?q=high`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction('window.__ready === true', { timeout: 120000 });
  await page.waitForFunction('!!window.__dragon?.instance?._displayState', { timeout: 120000 });
  await page.evaluate(async () => { await window.__world.map.coast?.ready; });
  await page.bringToFront();
  await page.evaluate(() => window.focus());
  try {
    const client = await page.createCDPSession();
    await client.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  } catch {}
  await new Promise((r) => setTimeout(r, 1200));

  const setup = await page.evaluate((time) => {
    window.__setTime(time);
    window.__pause(false);
    return {
      hidden: document.hidden,
      dpr: window.devicePixelRatio,
      buffer: [document.querySelector('canvas')?.width, document.querySelector('canvas')?.height],
      fps: document.getElementById('fps')?.textContent ?? null,
    };
  }, startTime);
  report.meta.setup = setup;
  if (from?.length === 3 && from.every(Number.isFinite)) {
    await page.evaluate(({ p, h }) => window.__teleport(p[0], p[1], p[2], Number.isFinite(h) ? h : undefined),
      { p: from, h: heading });
  }
  await page.evaluate(() => { window.__frameLog = []; });
  save();

  // Use the actual T key path, then verify the tour owns the flight input.
  await page.keyboard.press('t');
  await new Promise((r) => setTimeout(r, 700));
  let start = await page.evaluate(() => {
    const f = window.__dragon.instance.flight, t = window.__world.tour;
    return {
      active: t.active,
      index: t.state.index,
      order: t.state.order.map((p) => ({ id: p.id, name: p.name, area: p.area ?? null, x: p.x, z: p.z, r: p.r })),
      target: t.target ? t.target.name : null,
      inputOwned: f.input === t.input,
      camera: window.__three.camRig.mode,
      hidden: document.hidden,
      position: f.position.toArray(),
      heading: f.heading,
      speed: f.speed,
      ground: window.__world.map.heightAt(f.position.x, f.position.z),
      hudMode: document.getElementById('mode')?.textContent ?? null,
      fps: document.getElementById('fps')?.textContent ?? null,
      hasFocus: document.hasFocus(),
      visibility: document.visibilityState,
    };
  });
  let startMethod = 'page.keyboard.press(t)';
  if (!start.active) {
    // A page that never received the synthetic key press can still exercise
    // the same handler through the exposed key hook; keep the distinction.
    await page.evaluate(() => window.__key('t'));
    await new Promise((r) => setTimeout(r, 500));
    start = await page.evaluate(() => {
      const f = window.__dragon.instance.flight, t = window.__world.tour;
      return {
        active: t.active, index: t.state.index,
        order: t.state.order.map((p) => ({ id: p.id, name: p.name, area: p.area ?? null, x: p.x, z: p.z, r: p.r })),
        target: t.target ? t.target.name : null, inputOwned: f.input === t.input,
        camera: window.__three.camRig.mode, hidden: document.hidden,
        position: f.position.toArray(), heading: f.heading, speed: f.speed,
        ground: window.__world.map.heightAt(f.position.x, f.position.z),
        hudMode: document.getElementById('mode')?.textContent ?? null,
        fps: document.getElementById('fps')?.textContent ?? null,
        hasFocus: document.hasFocus(),
        visibility: document.visibilityState,
      };
    });
    startMethod = 'window.__key(t) fallback';
  }
  report.start = { ...start, startMethod };
  if (!start.active) throw new Error('landmark tour did not start');
  if (!start.inputOwned) throw new Error('tour did not own flight input');
  if (start.hidden) throw new Error('page hidden at tour start');
  console.log(`start ${startMethod} order=${start.order.length} camera=${start.camera} focus=${start.hasFocus} at ${start.order[start.index]?.name ?? '?'}`);
  const watchInit = await page.evaluate(() => {
    window.__tourWatch = { events: [], raf: 0, last: null };
    const push = (type) => window.__tourWatch.events.push({
      type, at: performance.now(), hidden: document.hidden,
      focus: document.hasFocus(), visibility: document.visibilityState,
    });
    for (const type of ['visibilitychange', 'blur', 'focus', 'pagehide', 'pageshow', 'freeze', 'resume']) {
      addEventListener(type, () => push(type));
    }
    const gl = window.__three.renderer.getContext();
    gl.canvas.addEventListener('webglcontextlost', () => push('webglcontextlost'));
    gl.canvas.addEventListener('webglcontextrestored', () => push('webglcontextrestored'));
    const tick = (now) => {
      window.__tourWatch.raf++;
      window.__tourWatch.last = now;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    return { focus: document.hasFocus(), hidden: document.hidden, visibility: document.visibilityState };
  });
  report.start.watch = watchInit;
  save();

  let lastIndex = start.index;
  let advances = 0;
  let lastLegAt = 0;
  let lastState = start;
  let totalFrames = 0;
  let totalOver25 = 0;
  let totalOver33 = 0;
  let totalOver50 = 0;
  let totalDistance = 0;
  let minClearance = Infinity;
  let incomplete = false;
  const t0 = Date.now();

  for (let segment = 0; ; segment++) {
    const elapsed = (Date.now() - t0) / 1000;
    if (elapsed >= maxSeconds) { incomplete = true; break; }
    let raf;
    try {
      raf = await Promise.race([
        page.evaluate((n) => window.__drawRaf(n), segmentFrames),
        new Promise((_, reject) => setTimeout(() => reject(new Error('segment timeout: no rendered frames')), 45000)),
      ]);
    } catch (e) {
      // A frozen renderer may still leave the last completed frames readable.
      // Never let this diagnostic replace the original timeout.
      let frames = [];
      try {
        frames = await Promise.race([
          page.evaluate(() => window.__frameLog ?? []),
          new Promise((resolve) => setTimeout(() => resolve(null), 5000)),
        ]) ?? [];
      } catch {}
      report.frameLog = frames.length;
      writeFileSync(`${out}/frames.json`, JSON.stringify(frames) + '\n');
      report.faults.push({ type: 'segmentTimeout', segment, at: round(elapsed), message: e.message });
      save();
      throw e;
    }
    const state = await page.evaluate(() => {
      const f = window.__dragon.instance.flight, t = window.__world.tour;
      const pos = f.position.toArray();
      return {
        active: t.active, index: t.state.index,
        target: t.target ? t.target.name : null,
        inputOwned: f.input === t.input,
        camera: window.__three.camRig.mode,
        hidden: document.hidden,
        position: pos, heading: f.heading, speed: f.speed,
        ground: window.__world.map.heightAt(pos[0], pos[2]),
        hudMode: document.getElementById('mode')?.textContent ?? null,
        fps: document.getElementById('fps')?.textContent ?? null,
        stats: window.__stats(),
        hasFocus: document.hasFocus(),
        visibility: document.visibilityState,
        watchEvents: window.__tourWatch ? window.__tourWatch.events.splice(0) : [],
        rafCount: window.__tourWatch?.raf ?? null,
      };
    });
    const at = round((Date.now() - t0) / 1000);
    const intervals = raf.intervals.map(round);
    const summary = summarize(intervals);
    const orderLength = start.order.length || 1;
    const delta = (state.index - lastIndex + orderLength) % orderLength;
    if (delta) {
      advances += delta;
      const visited = [];
      for (let d = 1; d <= delta; d++) visited.push(start.order[(lastIndex + d) % orderLength]?.name ?? '?');
      report.legs.push({
        at, from: lastIndex, to: state.index, advances: delta,
        names: visited, target: state.target,
        position: state.position, speed: state.speed,
        clearance: round(state.position[1] - state.ground),
      });
      lastLegAt = at;
    }
    lastIndex = state.index;
    const dx = state.position[0] - lastState.position[0];
    const dz = state.position[2] - lastState.position[2];
    const distance = Math.hypot(dx, dz);
    totalDistance += distance;
    const clearance = state.position[1] - state.ground;
    minClearance = Math.min(minClearance, clearance);
    totalFrames += intervals.length;
    totalOver25 += summary.over25Ms;
    totalOver33 += summary.over33Ms;
    totalOver50 += summary.over50Ms;

    const seg = {
      segment, at, ...summary,
      intervals,
      position: state.position.map(round),
      heading: round(state.heading), speed: round(state.speed),
      clearance: round(clearance), distanceFlown: round(distance),
      active: state.active, index: state.index, target: state.target,
      inputOwned: state.inputOwned, camera: state.camera, hidden: state.hidden,
      hasFocus: state.hasFocus, visibility: state.visibility,
      hudMode: state.hudMode, fps: state.fps,
      calls: state.stats.calls, tris: state.stats.tris, programs: state.stats.programs,
      watchEvents: state.watchEvents, rafCount: state.rafCount,
    };
    report.segments.push(seg);

    const where = start.order[state.index]?.name ?? '?';
    if (state.active && distance < 0.5) {
      report.stalls.push({ type: 'stationary', segment, at, distance: round(distance), speed: round(state.speed), position: seg.position });
    }
    if (state.active && state.speed < 0.5) {
      report.stalls.push({ type: 'lowSpeed', segment, at, speed: round(state.speed), position: seg.position });
    }
    if (clearance < -0.5) {
      report.stalls.push({ type: 'belowGround', segment, at, clearance: round(clearance), position: seg.position });
    }
    if (state.camera !== 'cinematic') {
      report.faults.push({ type: 'cameraMode', segment, at, camera: state.camera });
    }
    if (state.hidden) {
      report.faults.push({ type: 'pageHidden', segment, at });
    }
    if (state.watchEvents?.length) {
      console.log(`   page events ${JSON.stringify(state.watchEvents.map((e) => `${e.type}@${Math.round(e.at)}`))}`);
    }
    if (!state.active && advances < targetLegs) {
      report.faults.push({ type: 'tourStopped', segment, at, advances });
      incomplete = true;
    }
    if (state.active && at - lastLegAt > maxLegSeconds) {
      report.stalls.push({
        type: 'legTooLong', segment, at, secondsOnLeg: round(at - lastLegAt),
        index: state.index, target: state.target,
      });
      lastLegAt = at;
    }
    save();
    console.log(`${String(segment + 1).padStart(2)} ${String(at).padStart(3)}s `
      + `p95 ${summary.p95Ms.toFixed(2)} max ${summary.maxMs.toFixed(2)} `
      + `over25 ${summary.over25Ms}/${summary.frames} | leg ${state.index + 1}/${orderLength} ${where} `
      + `spd ${state.speed.toFixed(1)} dst ${distance.toFixed(1)} clr ${clearance.toFixed(1)} ${state.stats.calls} draws`);

    lastState = state;
    if (advances >= targetLegs) break;
  }

  const end = await page.evaluate(() => {
    const t = window.__world.tour, f = window.__dragon.instance.flight;
    if (t.active) t.stop('Test complete');
    window.__pause(true);
    return {
      activeAfter: t.active,
      index: t.state.index,
      inputOwnedAfter: f.input === t.input,
      position: f.position.toArray(),
      hudMode: document.getElementById('mode')?.textContent ?? null,
      fps: document.getElementById('fps')?.textContent ?? null,
      hasFocus: document.hasFocus(),
      visibility: document.visibilityState,
    };
  });
  report.end = end;
  const frames = await page.evaluate(() => window.__frameLog ?? []);
  writeFileSync(`${out}/frames.json`, JSON.stringify(frames) + '\n');
  report.frameLog = frames.length;
  report.summary = {
    completed: advances >= targetLegs,
    advances,
    targetLegs,
    elapsedSec: round((Date.now() - t0) / 1000),
    totalFrames,
    totalOver25,
    totalOver33,
    totalOver50,
    p95OfSegments: round(percentile(
      report.segments.map((s) => s.p95Ms).sort((a, b) => a - b), 0.95)),
    maxFrameMs: round(Math.max(...report.segments.map((s) => s.maxMs))),
    totalDistance: round(totalDistance),
    minClearance: round(minClearance),
    maxCalls: Math.max(...report.segments.map((s) => s.calls)),
    maxTris: Math.max(...report.segments.map((s) => s.tris)),
    stalls: report.stalls.length,
    faults: report.faults.length,
    incomplete,
  };
  save();
  console.log(`summary ${JSON.stringify(report.summary)}`);
  console.log(`frames ${out}/frames.json`);
  console.log(`legs ${report.legs.map((l) => `${l.at}s ${l.names.join('+')}`).join(' -> ')}`);
} finally {
  await browser.close();
  if (server) server.kill();
}
