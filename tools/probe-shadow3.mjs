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
await p.evaluate(() => { window.__setTime(3); window.__pause(true); });
console.log(JSON.stringify(await p.evaluate(() => {
  const { scene, camera, renderer } = window.__three;
  const sun = scene.children.find(o => o.isDirectionalLight);
  const sm = renderer.shadowMap, orig = sm.render.bind(sm);
  const seen = [];
  sm.render = (lights, sc, cam) => { seen.push(lights.length); return orig(lights, sc, cam); };
  sm.needsUpdate = true;
  renderer.render(scene, camera);
  sm.render = orig;
  const lightsInfo = [];
  scene.traverse(o => { if (o.isLight) lightsInfo.push({ type: o.type, visible: o.visible,
    cast: !!o.castShadow, intensity: o.intensity, layers: o.layers.mask }); });
  let instCasters = 0;
  scene.traverse(o => { if (o.isInstancedMesh && o.castShadow) instCasters++; });
  return { shadowRenderCalls: seen, sun: { visible: sun.visible, cast: sun.castShadow,
    intensity: sun.intensity, layers: sun.layers.mask, parent: sun.parent?.type,
    pos: sun.position.toArray().map(v => +v.toFixed(1)) },
    cameraLayers: camera.layers.mask, enabled: sm.enabled, auto: sm.autoUpdate,
    lightsInfo, instCasters };
}), null, 1));
await b.close(); s.kill('SIGTERM');
