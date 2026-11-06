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
await p.evaluate(() => window.__setTime(2));
await p.evaluate(() => window.__pause(true));
const snap = () => p.evaluate(() => {
  const scene = window.__three.scene, map = window.__world.map;
  const inst = [];
  scene.traverse(o => { if (o.isInstancedMesh) {
    const chain = []; let q = o; while (q && chain.length < 5) { chain.push(q.name || q.type); q = q.parent; }
    inst.push({ name: o.name, count: o.count, cast: o.castShadow, parent: o.parent?.name, chain });
  }});
  let casters = 0; scene.traverse(o => { if (o.isMesh && o.castShadow) casters++; });
  const forest = map.group.getObjectByName('forest');
  return { ready: !!map.coast, coastKeys: map.coast ? Object.keys(map.coast) : null,
    forest: forest ? { count: forest.count, parent: forest.parent?.name, cast: forest.castShadow, visible: forest.visible } : null,
    casters, inst, groupChildren: map.group.children.map(c => c.name || c.type) };
});
console.log('T+0', JSON.stringify(await snap(), null, 1));
await new Promise(r => setTimeout(r, 9000));
console.log('T+9s', JSON.stringify(await snap(), null, 1));
await b.close(); s.kill('SIGTERM');
