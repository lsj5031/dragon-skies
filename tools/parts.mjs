/**
 * Render the dragon with only some of its meshes visible, to identify which
 * piece a suspicious shape belongs to.
 *
 *   node tools/parts.mjs --time 34 --view back --dist 12 --only wing
 *   node tools/parts.mjs --time 34 --view back --dist 12 --hide wing
 *
 * `--only` / `--hide` take a comma list matched against the mesh's name.
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const args = process.argv.slice(2);
const flag = (n, d = null) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : d;
};
const time = Number(flag('time', 20));
const dist = Number(flag('dist', 12));
const view = flag('view', 'back');
const out = flag('out', 'shots/_parts.png');
const only = flag('only');
const hide = flag('hide');
const port = Number(flag('port', 5173));

mkdirSync('shots', { recursive: true });
const ping = async () => { try { return (await fetch(`http://127.0.0.1:${port}/`)).ok; } catch { return false; } };
let server = null;
if (!(await ping())) {
  server = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: 'ignore' });
  for (let i = 0; i < 120; i++) { await new Promise((r) => setTimeout(r, 250)); if (await ping()) break; }
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--enable-gpu', '--use-angle=metal', '--hide-scrollbars', '--window-size=1200,700'],
  protocolTimeout: 300000,
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 700 });
  page.on('pageerror', (e) => console.error('pageerror:', e.message));
  await page.goto(`http://127.0.0.1:${port}/?q=high`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction('window.__ready === true', { timeout: 120000 });
  await page.evaluate((t) => window.__setTime(t), time);
  await page.evaluate(() => window.__pause(true));
  const kept = await page.evaluate((only, hide) => {
    const g = window.__three.dragon.instance.group;
    const names = [];
    const norm = (m) => { m.visible = true; if (only) m.visible = only.split(',').some((k) => m.name.includes(k.trim()));
      if (hide) for (const k of hide.split(',')) if (m.name.includes(k.trim())) m.visible = false; };
    g.traverse((o) => { if (o.isMesh) { norm(o); if (o.visible) names.push(o.name || '(unnamed)'); } });
    return names;
  }, only, hide);
  await page.evaluate((v, d) => window.__view(v, d), view, dist);
  await new Promise((r) => setTimeout(r, 300));
  await page.screenshot({ path: out });
  console.log('visible:', kept.join(', '));
  console.log('saved', out);
} finally {
  await browser.close();
  if (server) server.kill();
}
