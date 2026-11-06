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
await p.evaluate(() => { window.__setTime(4); window.__teleport(26, 96, 700, Math.PI); for (let i=0;i<4;i++) window.__advanceFrame(1/60); window.__pause(true); });
await p.evaluate(async () => { await window.__world.map.coast?.ready; });
await new Promise(r => setTimeout(r, 800));
console.log(JSON.stringify(await p.evaluate(() => {
  const { scene, camera, renderer, THREE, dragon } = window.__three;
  const ground = window.__ground(26, 700);
  const box = new THREE.Mesh(new THREE.BoxGeometry(12, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xff00ff }));
  box.position.set(26, ground + 14, 690); box.castShadow = true; box.receiveShadow = true;
  box.name = 'probeCaster'; scene.add(box);
  camera.position.set(26, ground + 60, 760); camera.lookAt(26, ground, 690);
  renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera);
  const calls = renderer.info.render.calls;
  return { ground: +ground.toFixed(1), box: box.position.toArray(), calls,
    casters: (() => { let n=0; scene.traverse(o=>{ if(o.isMesh&&o.castShadow)n++; }); return n; })(),
    shadows: renderer.shadowMap.enabled };
}), null, 1));
await p.screenshot({ path: '/tmp/shadow-test-biased.png' });
await p.evaluate(() => {
  const { scene, camera, renderer } = window.__three;
  const sun = scene.children.find(o => o.isDirectionalLight && o.castShadow);
  sun.shadow.bias = 0; sun.shadow.normalBias = 0; sun.shadow.needsUpdate = true;
  renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera);
});
await p.screenshot({ path: '/tmp/shadow-test-zero-bias.png' });
await b.close(); s.kill('SIGTERM');
