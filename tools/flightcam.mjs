/**
 * Samples the cinematic camera across a full minute of unattended flight and
 * reports where the dragon lands in frame.
 *
 *   node tools/flightcam.mjs [seconds] [step]
 *
 * Writes shots/cam-<t>.png and prints the projected body position and distance.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const total = Number(process.argv[2] ?? 60);
const step = Number(process.argv[3] ?? 5);
const port = Number(process.env.PORT ?? 5196);
const out = process.env.OUT ?? 'shots';
const coastal = process.env.COASTAL === '1';
const ping = async () => { try { return (await fetch(`http://127.0.0.1:${port}/`)).ok; } catch { return false; } };
let server = null;
if (!(await ping())) {
  server = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: 'ignore' });
  for (let i = 0; i < 80; i++) { await new Promise((r) => setTimeout(r, 250)); if (await ping()) break; }
}
mkdirSync(out, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: CHROME, headless: true,
  args: ['--enable-gpu', '--use-angle=metal', '--window-size=1000,620'],
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 960, height: 600, deviceScaleFactor: 1 });
  await page.goto(`http://127.0.0.1:${port}/?q=high${coastal ? '&slice=coastal' : ''}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready === true', { timeout: 120000 });
  await page.evaluate(() => window.__pause(true));

  const rows = [];
  const trace = [];
  for (let t = 0; t <= total; t += step) {
    if (coastal) {
      const samples = await page.evaluate(t => {
        const rows = [];
        while (window.__setTime(0) + 0.5 < t) {
          window.__setTime(window.__setTime(0) + 0.5);
          const f = window.__dragon.instance.flight, s = window.__world.tour.state;
          rows.push({ t: window.__setTime(0), pos: f.position.toArray(), speed: f.speed,
            clearance: f.position.y - window.__ground(f.position.x, f.position.z), index: s.index, elapsed: s.elapsed });
        }
        return rows;
      }, t);
      trace.push(...samples);
    }
    const info = await page.evaluate((t) => {
      window.__setTime(t);
      const { camera, dragon } = window.__three;
      const st = dragon.state;
      const p = st.position.clone().project(camera);
      const camDist = camera.position.distanceTo(st.position);
      return {
        t,
        ndc: [+p.x.toFixed(2), +p.y.toFixed(2)],
        camDist: +camDist.toFixed(1),
        y: +st.position.y.toFixed(0),
        ground: +window.__ground(st.position.x, st.position.z).toFixed(0),
        mode: st.mode,
      };
    }, t);
    rows.push(info);
    await page.screenshot({ path: `${out}/cam-${String(t).padStart(2, '0')}.png` });
    const [x, y] = info.ndc;
    console.log(
      `t=${String(t).padStart(2)}  ndc ${x >= 0 ? '+' : ''}${x} ${y >= 0 ? '+' : ''}${y}  ` +
      `dist ${info.camDist}  alt ${info.y} (ground ${info.ground})  ${info.mode}`
    );
  }
  const off = rows.filter((r) => Math.abs(r.ndc[0]) > 0.75 || Math.abs(r.ndc[1]) > 0.75);
  console.log(`\n${rows.length - off.length}/${rows.length} frames keep the dragon in the middle 75% of the frame`);
  writeFileSync(`${out}/camera.json`, JSON.stringify({ rows, trace }, null, 2));
  assert.equal(off.length, 0, 'cinematic framing');
  if (coastal) {
    let distance = 0;
    for (let i = 1; i < trace.length; i++) {
      const a = trace[i - 1], b = trace[i];
      const d = Math.hypot(...b.pos.map((v, j) => v - a.pos[j]));
      assert(d <= 34 * (b.t - a.t) + 1, 'continuous flight, no teleport');
      distance += d;
    }
    const result = { distance, maxLeg: Math.max(...trace.map(r => r.index)), minClearance: Math.min(...trace.map(r => r.clearance)),
      final: await page.evaluate(() => {
        // Tour starts after the initial boot step, measure 180s of ownership.
        const s = window.__world.tour.state;
        window.__setTime(window.__setTime(0) + Math.max(0, 180 - s.elapsed) + 1 / 120);
        return { active: window.__world.tour.active, elapsed: s.elapsed };
      }) };
    console.log(JSON.stringify(result));
    assert(result.maxLeg >= 7, 'coastal route traversed');
    assert(result.minClearance >= 5.49, 'terrain clearance');
    assert(!result.final.active && result.final.elapsed >= 180, 'three minute handoff');
  }
} finally {
  await browser.close();
  if (server) server.kill();
}
