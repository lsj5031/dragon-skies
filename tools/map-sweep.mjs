/**
 * Whole-map frame sweep at DPR 2, using the camera setups from the previous
 * shots/perf/map-sweep/sweep.json. Each site is teleported, settled, and then
 * sampled from the running draw loop; every interval is retained so a hitch
 * can be tied to a site and a frame index instead of only a p95.
 *
 *   node tools/map-sweep.mjs [--frames=120] [--long=600] [--limit=N] [--no-long]
 *
 * Output: shots/perf/map-sweep-rerun/{sweep.json,summary.json}
 */
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const startedAt = Date.now();
const args = process.argv.slice(2);
const flag = (name, fallback) => Number(args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback);
const frames = Math.max(1, flag('frames', 120));
const longFrames = Math.max(frames, flag('long', 600));
const limit = Math.max(0, flag('limit', 0));
const runLong = !args.includes('--no-long');
const port = Number(process.env.PORT ?? 5398);
const source = 'shots/perf/map-sweep/sweep.json';
const out = 'shots/perf/map-sweep-rerun';
mkdirSync(out, { recursive: true });

const baseline = JSON.parse(readFileSync(source, 'utf8'));
const sites = baseline.results.slice(0, limit || baseline.results.length).map((r) => ({
  label: r.label, kind: r.kind, x: r.x, z: r.z, ground: r.ground,
  actual: r.actual, cam: r.cam, look: r.look,
}));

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
  headless: false,
  args: [
    '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal',
    '--window-size=1600,900', '--hide-scrollbars', '--mute-audio',
    '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding',
  ],
  protocolTimeout: 600000,
});

const round = (n) => Math.round(n * 100) / 100;
const pct = (list, p) => {
  const sorted = list.slice().sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)];
};
const summarize = (intervals) => {
  const sorted = intervals.slice().sort((a, b) => a - b);
  return {
    frames: intervals.length,
    meanMs: round(intervals.reduce((a, b) => a + b, 0) / intervals.length),
    medianMs: round(pct(sorted, 0.5)),
    p95Ms: round(pct(sorted, 0.95)),
    p99Ms: round(pct(sorted, 0.99)),
    maxMs: round(sorted.at(-1)),
    over25Ms: intervals.filter((ms) => ms > 25).length,
    over33Ms: intervals.filter((ms) => ms > 100 / 3).length,
    over50Ms: intervals.filter((ms) => ms > 50).length,
  };
};
const events = (intervals) => intervals
  .map((ms, frame) => ({ frame, ms: round(ms) }))
  .filter((e) => e.ms > 25);

const meta = {
  generatedAt: new Date().toISOString(),
  source,
  framesPerSite: frames,
  longFrames: runLong ? longFrames : 0,
  sites: sites.length,
  baselineFrames: baseline.results.reduce((a, r) => a + r.frames, 0),
};
const report = { meta, results: [], long: [] };
const save = () => writeFileSync(`${out}/sweep.json`, JSON.stringify(report, null, 2) + '\n');
save();

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 2 });
  page.on('pageerror', (e) => console.error('pageerror:', e.message));
  await page.goto(`http://127.0.0.1:${port}/?q=high`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction('window.__ready === true', { timeout: 120000 });
  await page.waitForFunction('!!window.__dragon?.instance?._displayState', { timeout: 120000 });
  await page.evaluate(async () => { await window.__world.map.coast?.ready; });
  await page.bringToFront();
  try {
    const client = await page.createCDPSession();
    await client.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  } catch {}
  await new Promise((r) => setTimeout(r, 1000));
  const initial = await page.evaluate(() => {
    window.__setTime(8);
    window.__pause(true);
    return { hidden: document.hidden, dpr: window.devicePixelRatio,
      buffer: [document.querySelector('canvas')?.width, document.querySelector('canvas')?.height] };
  });
  console.log(`setup ${JSON.stringify(initial)} sites=${sites.length} frames=${frames}`);

  const place = async (site) => {
    const setup = await page.evaluate(({ site, heading }) => {
      const actual = window.__teleport(site.actual[0], site.actual[1], site.actual[2], heading);
      window.__cam(site.cam, site.look);
      window.__world.map.update(1 / 120, window.__three.camera);
      window.__cam(site.cam, site.look);
      return { actual, stats: window.__stats(), hidden: document.hidden };
    }, { site, heading: 0.35 });
    await new Promise((r) => setTimeout(r, 350));
    return setup;
  };

  for (let i = 0; i < sites.length; i++) {
    const site = sites[i];
    const setup = await place(site);
    if (setup.hidden) throw new Error(`page hidden at ${site.label}`);
    const raf = await page.evaluate((n) => window.__drawRaf(n), frames);
    const stats = await page.evaluate(() => window.__stats());
    const intervals = raf.intervals.map(round);
    const row = {
      label: site.label, kind: site.kind, x: site.x, z: site.z, ground: site.ground,
      actual: setup.actual, cam: site.cam, look: site.look,
      ...summarize(intervals), calls: stats.calls, tris: stats.tris,
      intervals, over25Events: events(intervals),
    };
    report.results.push(row);
    save();
    console.log(`${String(i + 1).padStart(2)}/${sites.length} ${site.label.padEnd(24)} `
      + `p95 ${row.p95Ms.toFixed(2)} max ${row.maxMs.toFixed(2)} over25 ${row.over25Ms}/${row.frames} `
      + `${row.calls} draws ${(row.tris / 1e6).toFixed(2)}M`);
  }

  if (runLong && report.results.length) {
    const worst = report.results.slice().sort((a, b) =>
      (b.over25Ms - a.over25Ms) || (b.maxMs - a.maxMs) || (b.p95Ms - a.p95Ms)).slice(0, 3);
    for (const site of worst) {
      const setup = await place(site);
      if (setup.hidden) throw new Error(`page hidden at long ${site.label}`);
      const raf = await page.evaluate((n) => window.__drawRaf(n), longFrames);
      const stats = await page.evaluate(() => window.__stats());
      const intervals = raf.intervals.map(round);
      const row = {
        label: site.label, actual: setup.actual, cam: site.cam, look: site.look,
        ...summarize(intervals), calls: stats.calls, tris: stats.tris, over25Events: events(intervals),
      };
      report.long.push(row);
      save();
      console.log(`long ${site.label.padEnd(24)} p95 ${row.p95Ms.toFixed(2)} max ${row.maxMs.toFixed(2)} `
        + `over25 ${row.over25Ms}/${row.frames} ${row.calls} draws`);
    }
  }
} finally {
  await browser.close();
  if (server) server.kill();
}

const results = report.results;
const totalFrames = results.reduce((a, r) => a + r.frames, 0);
const totalOver25 = results.reduce((a, r) => a + r.over25Ms, 0);
const totalOver33 = results.reduce((a, r) => a + r.over33Ms, 0);
const totalOver50 = results.reduce((a, r) => a + r.over50Ms, 0);
const baselineByLabel = new Map(baseline.results.map((r) => [r.label, r]));
const deltas = results.filter((r) => baselineByLabel.has(r.label)).map((r) => {
  const old = baselineByLabel.get(r.label);
  return {
    label: r.label,
    oldP95Ms: old.p95Ms, newP95Ms: r.p95Ms, deltaP95Ms: round(r.p95Ms - old.p95Ms),
    oldOver25: old.over25Ms, oldFrames: old.frames,
    newOver25: r.over25Ms, newFrames: r.frames,
  };
});
const overEvents = results.flatMap((r) => r.over25Events.map((e) => ({ label: r.label, ...e })));
const p95s = results.map((r) => r.p95Ms).sort((a, b) => a - b);
const summary = {
  summary: {
    samples: results.length,
    totalFrames,
    totalOver25,
    over25Per1000: round((totalOver25 / totalFrames) * 1000),
    totalOver33,
    totalOver50,
    elapsedSec: round((Date.now() - startedAt) / 1000),
    medianP95: round(pct(p95s, 0.5)),
    worstP95: results.slice().sort((a, b) => b.p95Ms - a.p95Ms)[0] ?? null,
    maxCalls: results.slice().sort((a, b) => b.calls - a.calls)[0] ?? null,
  },
  over25Events: overEvents,
  baseline: {
    source,
    totalFrames: baseline.results.reduce((a, r) => a + r.frames, 0),
    totalOver25: baseline.results.reduce((a, r) => a + r.over25Ms, 0),
    over25Per1000: round((baseline.results.reduce((a, r) => a + r.over25Ms, 0)
      / baseline.results.reduce((a, r) => a + r.frames, 0)) * 1000),
    meanDeltaP95: round(deltas.reduce((a, d) => a + d.deltaP95Ms, 0) / Math.max(1, deltas.length)),
    maxDeltaP95: deltas.slice().sort((a, b) => b.deltaP95Ms - a.deltaP95Ms).slice(0, 10),
    deltas,
  },
  long: report.long,
  results,
};
writeFileSync(`${out}/summary.json`, JSON.stringify(summary, null, 2) + '\n');
console.log(`summary ${JSON.stringify({
  samples: summary.summary.samples, totalFrames,
  totalOver25, over25Per1000: summary.summary.over25Per1000,
  totalOver33, totalOver50, medianP95: summary.summary.medianP95,
  worst: summary.summary.worstP95?.label, worstP95: summary.summary.worstP95?.p95Ms,
  long: report.long.map((r) => ({ label: r.label, p95: r.p95Ms, over25: r.over25Ms, frames: r.frames })),
})}`);
