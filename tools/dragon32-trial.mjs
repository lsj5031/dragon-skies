import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const hash = value => createHash('sha256').update(value).digest('hex');
const report = { viewport: [1600, 900], renderer: 'Headless Chrome / SwiftShader, no GPU or FPS claim',
  captures: [], checks: [], states: {}, source: {} };
for (const path of ['src/main.js', 'src/dragon/dragon.js', 'src/dragon/flight.js', 'src/assettrial/dragon32.js'])
  report.source[path] = hash(readFileSync(new URL(`../${path}`, import.meta.url)));
let lastProgress = Date.now();
const save = stage => {
  lastProgress = Date.now();
  writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2));
  console.log(stage);
};
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
let closing;
function closeBrowser() {
  if (closing) return closing;
  closing = (async () => {
    // A failed navigation to a download can stall Chrome's close protocol.
    // Bound teardown too, signaling only the exact child this launch returned.
    const child = browser.process();
    const guard = setTimeout(() => child?.kill('SIGTERM'), 5000);
    try { await browser.close(); } finally { clearTimeout(guard); }
  })();
  return closing;
}
const stale = setInterval(() => {
  if (Date.now() - lastProgress > 8 * 60e3) void closeBrowser();
}, 1000);
const total = setTimeout(() => void closeBrowser(), 20 * 60e3);
const check = (name, value) => { assert(value, name); report.checks.push(name); save(name); };
async function open(mode = 'candidate') {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  page.on('pageerror', e => { (report.errors ??= []).push({ mode, error: e.message }); });
  await page.setRequestInterception(true);
  page.on('request', request => {
    if (request.url().includes('/@vite/client')) return void request.respond({ status: 200,
      contentType: 'application/javascript', body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
    if (request.url().includes('/dragon32-cethiel/dragon_idle.dae')) {
      if (mode === 'abort') return void request.abort();
      if (mode === 'decode') return void request.respond({ status: 200, body: 'invalid XML' });
      if (['timeout', 'cancel'].includes(mode)) {
        setTimeout(() => request.continue().catch(() => {}), 17000); return;
      }
    }
    void request.continue();
  });
  await page.goto('http://127.0.0.1:5262/dragon32-cethiel/PROVENANCE.json');
  // Same explicit release-file prewarm as Scene31. Does not weaken its 5s gate.
  await page.evaluate(async () => {
    const base = '/src/world/assets/namaqualand_boulder_02/';
    await Promise.all(['namaqualand_boulder_02_2k.gltf', 'namaqualand_boulder_02.bin',
      ...['diff', 'nor_gl', 'arm'].map(k => `textures/namaqualand_boulder_02_${k}_2k.jpg`)]
      .map(async path => {
        const response = await fetch(base + path);
        if (!response.ok) throw Error(path);
        await response.arrayBuffer();
        if (path.endsWith('.jpg')) { const image = new Image(); image.src = base + path; await image.decode(); }
      }));
  });
  await page.goto(`http://127.0.0.1:5262/?q=high${mode === 'default' ? '' : '&dragonAsset=cethiel'}`,
    { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  await page.evaluate(() => __pause(true));
  if (mode === 'cancel') await page.evaluate(() => __dragonAssetTrial.dispose());
  await page.evaluate(async () => {
    await __world.collision.assetsReady;
    await window.__dragonAssetTrial?.ready;
  });
  return page;
}
async function state(page) {
  return page.evaluate(() => {
    const { camera, scene, renderer } = __three;
    const original = __dragon.instance;
    const trial = window.__dragonAssetTrial;
    let bones = [], vertices = [], meshes = 0, textures = new Set(), textureImages = [];
    trial?.group.traverse(o => {
      if (o.isMesh) {
        meshes++;
        if (o.material.map) {
          textures.add(o.material.map.uuid);
          textureImages.push([o.material.map.image?.width ?? 0, o.material.map.image?.height ?? 0]);
        }
        if (o.isSkinnedMesh && o.visible) {
          o.skeleton.update();
          bones.push(...o.skeleton.boneMatrices);
          for (let i = 0; i < o.geometry.attributes.position.count; i += 37)
            vertices.push(...o.getVertexPosition(i, new __three.THREE.Vector3()).toArray());
        }
      }
    });
    return { trial: trial?.state ?? { status: 'off' }, coast: __world.map.coast.state,
      originalVisible: original.group.visible, originalControls: original.controls,
      originalPosition: original.group.position.toArray(),
      originalGeometry: Array.from(original.bodyMesh.geometry.attributes.position.array),
      camera: { position: camera.position.toArray(), quaternion: camera.quaternion.toArray(), fov: camera.fov },
      light: scene.children.filter(o => o.isLight).map(o => [o.type, o.color.toArray(), o.intensity, o.position.toArray()]),
      fog: [scene.fog.color.toArray(), scene.fog.near, scene.fog.far],
      renderer: [renderer.toneMapping, renderer.outputColorSpace], bones, vertices, meshes, textures: textures.size,
      textureImages, collisionTriangles: __world.collision.triCount };
  }).then(s => ({ ...s, originalGeometry: hash(JSON.stringify(s.originalGeometry)),
    bones: hash(JSON.stringify(s.bones)), vertices: hash(JSON.stringify(s.vertices)) }));
}
async function capture(page, name) {
  const s = await state(page);
  await page.screenshot({ path: resolve(out, `${name}.png`) });
  report.captures.push({ name, ...s });
  save(name);
  return s;
}
try {
  const defaultPage = await open('default');
  const baseline = report.states.default = await state(defaultPage);
  check('default remains opt-out', baseline.trial.status === 'off' && baseline.originalVisible);
  await defaultPage.close();
  const page = await open();
  report.states.loaded = await state(page);
  check('candidate and release coastline loaded', report.states.loaded.trial.status === 'loaded' &&
    report.states.loaded.coast.status === 'loaded');
  check('textured actual mesh and four animated clips', report.states.loaded.textures > 0 &&
    report.states.loaded.textureImages.every(([w, h]) => w === 472 && h === 420) &&
    report.states.loaded.trial.clips.filter(c => !c.static && c.tracks > 0 && c.duration > 0).length === 4);
  await page.click('aside button');
  check('real comparison button restores original', (await state(page)).originalVisible);
  await page.click('aside button');
  await page.select('aside select', 'walk');
  check('real selector chooses authored action', (await state(page)).trial.selected === 'walk');
  await page.select('aside select', 'idle');
  for (const [name, view, distance] of [['whole', 'three', 22], ['head', 'fh3', 4], ['wing', 'wingTop', 11]]) {
    await page.evaluate(({ view, distance }) => {
      __dragonAssetTrial.show(false); __view(view, distance, 35, true);
    }, { view, distance });
    const a = await capture(page, `original-${name}`);
    await page.evaluate(() => { __dragonAssetTrial.show(true); __cam(); });
    const b = await capture(page, `candidate-${name}`);
    check(`matched camera light environment controls ${name}`, JSON.stringify([a.camera, a.light, a.fog, a.renderer, a.originalControls]) ===
      JSON.stringify([b.camera, b.light, b.fog, b.renderer, b.originalControls]) && a.originalGeometry === b.originalGeometry);
  }
  for (let i = 0; i < 5; i++) {
    const time = i * .2;
    await page.evaluate(time => {
      __dragonAssetTrial.show(false);
      __view('three', 22, 35, true);
      const { camera, THREE } = __three, center = __dragon.state.position.clone();
      camera.position.sub(center).applyAxisAngle(new THREE.Vector3(0, 1, 0), time * .8).add(center);
      camera.lookAt(center); __cam();
    }, time);
    await capture(page, `original-orbit-${i}`);
    await page.evaluate(time => { __dragonAssetTrial.show(true); __dragonAssetTrial.update(time); __three.renderer.render(__three.scene, __three.camera); }, time);
    await capture(page, `candidate-idle-orbit-${i}`);
  }
  check('authored idle deforms real skinned vertices', report.captures.find(c => c.name === 'candidate-idle-orbit-0').vertices !==
    report.captures.find(c => c.name === 'candidate-idle-orbit-4').vertices);
  report.states.clipExercise = [];
  for (const name of ['walk', 'attack', 'die', 'static']) {
    await page.evaluate(name => { __dragonAssetTrial.select(name); __dragonAssetTrial.update(.3); __three.renderer.render(__three.scene, __three.camera); }, name);
    report.states.clipExercise.push(await capture(page, `candidate-${name}`));
  }
  report.states.disposed = await page.evaluate(() => {
    const trial = __dragonAssetTrial, resources = new Set();
    trial.group.traverse(o => {
      if (o.geometry) resources.add(o.geometry);
      if (o.skeleton) {
        resources.add(o.skeleton);
        if (o.skeleton.boneTexture) resources.add(o.skeleton.boneTexture);
      }
      for (const m of [o.material].flat().filter(Boolean)) {
        resources.add(m); if (m.map) resources.add(m.map);
      }
    });
    const counts = new Map([...resources].filter(r => r.addEventListener).map(r => [r, 0]));
    for (const r of counts.keys()) r.addEventListener('dispose', () => counts.set(r, counts.get(r) + 1));
    trial.group.removeFromParent(); trial.dispose();
    return { counts: [...counts.values()], state: trial.state, visible: __dragon.instance.group.visible,
      removed: !document.body.textContent.includes('Developer asset comparison'), parent: !!trial.group.parent };
  });
  check('removal restores original and disposes each tracked resource once', report.states.disposed.visible &&
    report.states.disposed.removed && !report.states.disposed.parent && report.states.disposed.counts.every(n => n === 1));
  await page.close();
  for (const mode of ['abort', 'decode', 'timeout', 'cancel', 'context']) {
    const p = await open(mode);
    if (mode === 'context') await p.evaluate(async () => {
      const canvas = __three.renderer.domElement;
      const lost = new Promise(resolve => canvas.addEventListener('webglcontextlost', resolve, { once: true }));
      __three.renderer.getContext().getExtension('WEBGL_lose_context').loseContext();
      await lost;
    });
    const s = report.states[mode] = await state(p);
    check(`${mode} restores original without collision change`, s.originalVisible &&
      ['fallback', 'disposed'].includes(s.trial.status) && s.collisionTriangles === report.states.loaded.collisionTriangles);
    await p.close();
  }
  check('no uncaught browser errors', !report.errors?.length);
  report.pass = true; save('PASS');
} catch (error) {
  report.pass = false; report.failure = error.stack; save('FAIL'); throw error;
} finally {
  clearInterval(stale); clearTimeout(total); await closeBrowser();
}
