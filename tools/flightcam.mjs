/**
 * Samples the cinematic camera across a full minute of unattended flight and
 * reports where the dragon lands in frame.
 *
 *   node tools/flightcam.mjs [seconds] [step]
 *
 * Writes shots/cam-<t>.png and prints the projected body position and distance.
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const total = Number(process.argv[2] ?? 60);
const step = Number(process.argv[3] ?? 5);
const port = 5196;
const ping = async () => { try { return (await fetch(`http://127.0.0.1:${port}/`)).ok; } catch { return false; } };
let server = null;
if (!(await ping())) {
  server = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: 'ignore' });
  for (let i = 0; i < 80; i++) { await new Promise((r) => setTimeout(r, 250)); if (await ping()) break; }
}
mkdirSync('shots', { recursive: true });

const browser = await puppeteer.launch({
  executablePath: CHROME, headless: true,
  args: ['--enable-gpu', '--use-angle=metal', '--window-size=1000,620'],
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 960, height: 600, deviceScaleFactor: 1 });
  await page.goto(`http://127.0.0.1:${port}/?q=high`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready === true', { timeout: 120000 });
  await page.evaluate(() => window.__pause(true));

  const rows = [];
  for (let t = 0; t <= total; t += step) {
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
    await page.screenshot({ path: `shots/cam-${String(t).padStart(2, '0')}.png` });
    const [x, y] = info.ndc;
    console.log(
      `t=${String(t).padStart(2)}  ndc ${x >= 0 ? '+' : ''}${x} ${y >= 0 ? '+' : ''}${y}  ` +
      `dist ${info.camDist}  alt ${info.y} (ground ${info.ground})  ${info.mode}`
    );
  }
  const off = rows.filter((r) => Math.abs(r.ndc[0]) > 0.75 || Math.abs(r.ndc[1]) > 0.75);
  console.log(`\n${rows.length - off.length}/${rows.length} frames keep the dragon in the middle 75% of the frame`);
} finally {
  await browser.close();
  if (server) server.kill();
}
