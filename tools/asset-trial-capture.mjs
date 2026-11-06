import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';
import { createServer as createNetServer } from 'node:net';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
const root = resolve(import.meta.dirname, '..');
const out = process.argv[2] ?? '/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/B/asset-dragon1/verified-trial-final';
mkdirSync(`${out}/frames`, { recursive: true });
const probe = createNetServer();
await new Promise((ok, fail) => { probe.once('error', fail); probe.listen(5196, '127.0.0.1', ok); });
await new Promise(ok => probe.close(ok));
const server = await createServer({ root, server: { host: '127.0.0.1', port: 5196, strictPort: true }, configFile: false });
await server.listen();
writeFileSync(`${out}/port-ownership.json`, JSON.stringify({ port: 5196, host: '127.0.0.1', pid: process.pid, worktree: root, strictPort: true, owned: true, started: new Date().toISOString() }, null, 2));
let browser;
try {
  browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal', '--no-first-run', '--window-size=1200,700'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 700, deviceScaleFactor: 1 });
  const errors = [], warnings = [], requests = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); if (m.type() === 'warn') warnings.push(m.text()); });
  page.on('request', r => requests.push(r.url()));
  page.on('response', r => { if (r.status() >= 400) errors.push(`HTTP ${r.status()} ${r.url()}`); });
  await page.goto('http://127.0.0.1:5196/?q=high', { waitUntil: 'networkidle0', timeout: 120000 });
  await page.waitForFunction('window.__ready === true');
  const canonical = await page.evaluate(() => {
    window.__pause(true); window.__setTime(7);
    window.__teleport(60, 145, 620, Math.PI);
    window.__pose({ flapAmp: 0.85, flapPhase: 0.45, bank: 0, pitch: 0.04, jaw: 0.55 });
    for (const el of document.querySelectorAll('#hud,#mapwrap,#audio-state,#toast,#atlas')) el.style.display = 'none';
    const view = window.__view('paint', 14.5, 36, false);
    const { camera, scene, renderer } = window.__three;
    return { time: 7, view, camera: { position: camera.position.toArray(), quaternion: camera.quaternion.toArray(), fov: camera.fov }, lights: scene.children.filter(o => o.isLight).map(o => ({ type: o.type, color: o.color.getHexString(), intensity: o.intensity, position: o.position.toArray(), groundColor: o.groundColor?.getHexString() })), toneMapping: renderer.toneMapping };
  });
  await page.screenshot({ path: `${out}/frames/baseline-canonical-game.png` });
  writeFileSync(`${out}/canonical-game.json`, JSON.stringify(canonical, null, 2));
  await page.goto('http://127.0.0.1:5196/tools/asset-trial.html', { waitUntil: 'networkidle0' });
  await page.waitForFunction('window.trialReady === true');
  const convertedPath = `${root}/public/asset-trial/cethiel/dragon-converted.glb`;
  const bytes = Buffer.from(await page.evaluate(() => window.convert()));
  writeFileSync(convertedPath, bytes);
  console.log('Converted actual Cethiel Collada with embedded texture and clips:', bytes.length);
  const inventory = {}, frames = [];
  const views = [
    { name: 'hero', angle: 0.65, elevation: 0.3 },
    { name: 'side', angle: Math.PI / 2, elevation: 0.08 },
    { name: 'front', angle: 0, elevation: 0.05 },
    { name: 'rear', angle: Math.PI, elevation: 0.2 },
    { name: 'top', angle: 0.65, elevation: 1.1 },
  ];
  for (const name of ['baseline', 'cethiel', 'mattbas']) {
    inventory[name] = await page.evaluate(n => window.loadTrial(n), name);
    console.log(name, inventory[name].meshes.length, 'meshes', inventory[name].bones.length, 'bones', inventory[name].clips.length, 'clips');
    for (const view of views) {
      const metadata = await page.evaluate(v => window.captureTrial(v), view);
      const file = `${out}/frames/${name}-${view.name}.png`;
      await page.screenshot({ path: file });
      frames.push({ name, view: view.name, file, ...metadata });
    }
    for (let clip = 0; clip < inventory[name].clips.length; clip++) {
      const duration = inventory[name].clips[clip].duration;
      for (let i = 0; i < 4; i++) {
        const metadata = await page.evaluate(v => window.captureTrial(v), { ...views[0], clip, time: duration * i / 4 });
        const file = `${out}/frames/${name}-clip${clip}-${i}.png`;
        await page.screenshot({ path: file });
        frames.push({ name, view: `clip${clip}-${i}`, file, ...metadata });
      }
    }
  }
  writeFileSync(`${out}/trial-inventory.json`, JSON.stringify(inventory, null, 2));
  writeFileSync(`${out}/frame-metadata.json`, JSON.stringify({ frames, errors, warnings, externalRequests: requests.filter(u => !u.startsWith('http://127.0.0.1:5196/') && !u.startsWith('data:') && !u.startsWith('blob:')) }, null, 2));
  await page.goto('http://127.0.0.1:5196/?q=high', { waitUntil: 'networkidle0' });
  await page.waitForFunction('window.__ready === true');
  const matchedGame = await page.evaluate(async () => {
    window.__pause(true); window.__setTime(7);
    window.__teleport(60, 145, 620, Math.PI);
    window.__pose({ flapAmp: 0.85, flapPhase: 0.45, bank: 0, pitch: 0.04, jaw: 0.55 });
    for (const el of document.querySelectorAll('#hud,#mapwrap,#audio-state,#toast,#atlas')) el.style.display = 'none';
    window.__view('paint', 14.5, 36, false);
    const { camera, scene, renderer, THREE: T } = window.__three;
    const original = window.__dragon.instance.group;
    original.updateMatrixWorld(true);
    const { GLTFLoader } = await import('/tools/asset-trial-game-loader.js');
    const gltf = await new GLTFLoader().loadAsync('/asset-trial/cethiel/dragon-converted.glb');
    const asset = gltf.scene;
    asset.updateMatrixWorld(true);
    const assetBox = new T.Box3().setFromObject(asset);
    const originalBox = new T.Box3().setFromObject(original);
    const originalSize = originalBox.getSize(new T.Vector3());
    const assetSize = assetBox.getSize(new T.Vector3());
    const scale = Math.max(...originalSize.toArray()) / Math.max(...assetSize.toArray());
    const wrapper = new T.Group();
    wrapper.add(asset);
    asset.position.sub(assetBox.getCenter(new T.Vector3()));
    wrapper.scale.setScalar(scale);
    wrapper.quaternion.copy(original.quaternion);
    wrapper.position.copy(originalBox.getCenter(new T.Vector3()));
    scene.add(wrapper);
    original.visible = false;
    renderer.render(scene, camera);
    window.__trialGameWrapper = wrapper;
    return { camera: { position: camera.position.toArray(), quaternion: camera.quaternion.toArray(), fov: camera.fov }, lights: scene.children.filter(o => o.isLight).map(o => ({ type: o.type, color: o.color.getHexString(), intensity: o.intensity, position: o.position.toArray(), groundColor: o.groundColor?.getHexString() })), scale, position: wrapper.position.toArray(), quaternion: wrapper.quaternion.toArray(), policy: 'Same game camera/light/time/environment. Asset centered on baseline world bounds, equal longest extent, original root quaternion. Idle asset versus flight baseline, not a flight replacement.' };
  });
  await page.screenshot({ path: `${out}/frames/cethiel-canonical-game.png` });
  writeFileSync(`${out}/matched-game.json`, JSON.stringify({ baseline: canonical, trial: matchedGame, errors, warnings }, null, 2));
  console.log(JSON.stringify({ frames: frames.length, errors, warnings }));
  if (errors.length) throw new Error('Capture has browser errors');
} finally {
  await browser?.close();
  await server.close();
  writeFileSync(`${out}/port-closed.json`, JSON.stringify({ port: 5196, pid: process.pid, closed: true, at: new Date().toISOString() }));
}
