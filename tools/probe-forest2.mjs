import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
const A = '/Users/liu/Code/wingsoffire-cg-cglook-20261106';
const s = spawn('node', [A + '/tools/look-server.mjs'], { stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, LOOK_PORT: '5390' } });
await new Promise((res, rej) => { const t = setTimeout(() => rej(Error('server timeout')), 90000);
  s.stdout.on('data', d => { if (String(d).includes('"port"')) { clearTimeout(t); res(); } }); });
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true,
  args: ['--enable-gpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--window-size=1600,900'], protocolTimeout: 180000 });
const p = await b.newPage(); await p.setViewport({ width: 1600, height: 900 });
await p.goto('http://127.0.0.1:5390/?q=high', { waitUntil: 'domcontentloaded', timeout: 120000 });
await p.waitForFunction('window.__ready === true', { timeout: 120000 });
console.log(JSON.stringify(await p.evaluate(async () => {
  const w = window.__world, m = w.map;
  const started = performance.now();
  let settled = false;
  try { await m.coast?.ready; settled = true; } catch (e) { settled = 'rejected:' + e.message; }
  await new Promise(r => setTimeout(r, 1200));
  const f = m.group.getObjectByName('forest');
  const o = m.group.getObjectByName('outcrops');
  const t = m.terrain;
  const pick = (x) => x ? { isMesh: !!x.isMesh, isInstanced: !!x.isInstancedMesh, cast: !!x.castShadow,
    receive: !!x.receiveShadow, count: x.count, visible: x.visible, parent: x.parent?.name, type: x.type } : null;
  return { settled, coastStatus: m.coast?.state?.status, waitedMs: Math.round(performance.now() - started),
    forest: pick(f), outcrops: pick(o), terrain: pick(t),
    coastGroupChildren: m.coast?.group?.children?.map(c => c.name || c.type) };
}), null, 1));
await b.close(); s.kill('SIGTERM');
