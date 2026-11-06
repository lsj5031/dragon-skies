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
console.log(JSON.stringify(await p.evaluate(() => {
  const { renderer, scene, camera } = window.__three;
  const lights = [];
  scene.traverse(o => { if (o.isLight) lights.push({ type: o.type, cast: !!o.castShadow, visible: o.visible,
    intensity: +o.intensity.toFixed(2), mapSize: o.shadow?.mapSize?.toArray?.() }); });
  const sun = scene.children.find(o => o.isDirectionalLight && o.castShadow);
  let casters = 0, inst = 0;
  scene.traverse(o => { if (o.isMesh && o.castShadow) casters++; if (o.isInstancedMesh && o.castShadow) inst++; });
  const render = (on) => { renderer.shadowMap.enabled = on; renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera); return renderer.info.render.calls; };
  const off = render(false), on = render(true);
  const cam = sun.shadow.camera;
  return { lights, casters, instCasters: inst,
    shadowMapExists: !!sun.shadow.map, shadowMapSize: sun.shadow.map ? [sun.shadow.map.width, sun.shadow.map.height] : null,
    camera: { left: cam.left, right: cam.right, top: cam.top, bottom: cam.bottom, near: cam.near, far: cam.far,
      proj: Array.from(cam.projectionMatrix.elements).map(v => +v.toFixed(4)).slice(0, 6),
      pos: cam.position.toArray().map(v => +v.toFixed(1)) },
    sunPos: sun.position.toArray().map(v => +v.toFixed(1)),
    targetPos: sun.target.position.toArray().map(v => +v.toFixed(1)),
    callsShadowOff: off, callsShadowOn: on,
    autoUpdate: renderer.shadowMap.autoUpdate, enabled: renderer.shadowMap.enabled };
}), null, 1));
await b.close(); s.kill('SIGTERM');
