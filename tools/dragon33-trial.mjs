import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const hash = v => createHash('sha256').update(v).digest('hex');
const report = { viewport: [1600, 900], renderer: 'Headless Chrome / SwiftShader, not GPU/FPS evidence',
  checks: [], captures: [], states: {}, sources: {} };
for (const path of ['src/main.js', 'src/assettrial/dragon33.js', 'src/dragon/dragon.js', 'src/dragon/flight.js',
  'public/dragon33/PROVENANCE.json'])
  report.sources[path] = hash(readFileSync(new URL(`../${path}`, import.meta.url)));
let progress = Date.now();
const save = stage => {
  progress = Date.now();
  writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2));
  console.log(stage);
};
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
let closing;
function close() {
  return closing ??= (async () => {
    let guard;
    try {
      await Promise.race([browser.close(), new Promise(resolve => {
        guard = setTimeout(() => { browser.disconnect(); browser.process()?.kill('SIGTERM'); resolve(); }, 5000);
      })]);
    } finally { clearTimeout(guard); }
  })();
}
const stale = setInterval(() => { if (Date.now() - progress > 8 * 60e3) void close(); }, 1000);
const total = setTimeout(() => void close(), 20 * 60e3);
const check = (name, value) => { assert(value, name); report.checks.push(name); save(name); };
async function open(mode = 'candidate') {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  page.on('pageerror', e => { (report.errors ??= []).push({ mode, message: e.message }); });
  await page.setRequestInterception(true);
  page.on('request', r => {
    if (r.url().includes('/@vite/client')) return void r.respond({ status: 200, contentType: 'application/javascript',
      body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
    if (r.url().endsWith('/DragonAttenuation.glb')) {
      if (mode === 'abort') return void r.abort();
      if (mode === 'http') return void r.respond({ status: 404, body: 'not found' });
      if (mode === 'decode') return void r.respond({ status: 200, body: 'not a GLB' });
      if (['timeout', 'cancel'].includes(mode)) {
        setTimeout(() => r.continue().catch(() => {}), 17000); return;
      }
    }
    void r.continue();
  });
  await page.goto('http://127.0.0.1:5264/dragon33/PROVENANCE.json');
  // Explicit warm-cache evidence, not cold-load reliability. Existing 5s
  // release-coast gate remains untouched.
  await page.evaluate(async () => {
    const base = '/src/world/assets/namaqualand_boulder_02/';
    await Promise.all(['namaqualand_boulder_02_2k.gltf', 'namaqualand_boulder_02.bin',
      ...['diff', 'nor_gl', 'arm'].map(k => `textures/namaqualand_boulder_02_${k}_2k.jpg`)].map(async p => {
      const r = await fetch(base + p);
      if (!r.ok) throw Error(p);
      await r.arrayBuffer();
      if (p.endsWith('.jpg')) { const i = new Image(); i.src = base + p; await i.decode(); }
    }));
  });
  await page.goto(`http://127.0.0.1:5264/?q=high${mode === 'default' ? '' :
    mode === 'mosquito' ? '&creatureAsset=mosquito' : '&dragonAsset=attenuation'}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { timeout: 90000, polling: 100 });
  await page.evaluate(() => __pause(true));
  if (mode === 'cancel') await page.evaluate(() => __dragonAssetTrial.dispose());
  await page.evaluate(async () => { await __world.collision.assetsReady; await window.__dragonAssetTrial?.ready; });
  return page;
}
async function state(page) {
  const s = await page.evaluate(() => {
    const { scene, camera, renderer } = __three, original = __dragon.instance;
    const trial = window.__dragonAssetTrial;
    return { trial: trial?.state ?? { status: 'off' }, coast: __world.map.coast.state,
      originalVisible: original.group.visible, controls: original.controls,
      originalPosition: original.group.position.toArray(),
      originalGeometry: Array.from(original.bodyMesh.geometry.attributes.position.array),
      camera: [camera.position.toArray(), camera.quaternion.toArray(), camera.fov],
      lights: scene.children.filter(o => o.isLight).map(o => [o.type, o.color.toArray(), o.intensity, o.position.toArray()]),
      fog: [scene.fog.color.toArray(), scene.fog.near, scene.fog.far],
      renderer: [renderer.toneMapping, renderer.outputColorSpace], collision: __world.collision.triCount };
  });
  s.originalGeometry = hash(JSON.stringify(s.originalGeometry));
  return s;
}
async function capture(page, name) {
  const s = await state(page);
  const file = resolve(out, `${name}.png`);
  await page.screenshot({ path: file });
  const bytes = readFileSync(file);
  assert.equal(bytes.readUInt32BE(16), 1600); assert.equal(bytes.readUInt32BE(20), 900);
  report.captures.push({ name, sha256: hash(bytes), bytes: bytes.length, ...s });
  save(name); return s;
}
const invariant = s => JSON.stringify([s.camera, s.lights, s.fog, s.renderer, s.controls, s.originalGeometry,
  s.originalPosition, s.collision]);
try {
  const defaults = await open('default');
  report.states.default = await state(defaults);
  check('default keeps original and trial absent', report.states.default.trial.status === 'off' && report.states.default.originalVisible);
  await defaults.close();
  const page = await open();
  report.states.loaded = await state(page);
  check('official dragon and unchanged release coast loaded', report.states.loaded.trial.status === 'loaded' &&
    report.states.loaded.coast.status === 'loaded');
  const inventory = report.states.loaded.trial.inventory;
  check('exact 91216-triangle author dragon, static and license restricted', inventory.some(m => m.subject && m.triangles === 91216) &&
    report.states.loaded.trial.animations === 0 && report.states.loaded.trial.bones === 0 &&
    report.states.loaded.trial.license.includes('noncommercial'));
  check('authored embedded textures decoded', inventory.some(m => m.textures.some(t => t.width > 0 && t.height > 0)));
  await page.click('aside button');
  check('real button restores original animated fallback', (await state(page)).originalVisible);
  await page.click('aside button');
  await page.select('aside select', 'diagnostic');
  check('real material selector labels diagnostic separately', (await state(page)).trial.selected === 'diagnostic' &&
    await page.evaluate(() => document.querySelector('aside').textContent.includes('NOT authored skin')));
  for (const [name, view, distance] of [['whole', 'three', 22], ['head', 'fh3', 4], ['surface', 'wingTop', 11]]) {
    await page.evaluate(({ view, distance }) => {
      __dragonAssetTrial.show(false); __view(view, distance, 35, true);
    }, { view, distance });
    const a = await capture(page, `original-${name}`);
    for (const material of ['authored', 'diagnostic']) {
      await page.evaluate(material => {
        __dragonAssetTrial.select(material); __dragonAssetTrial.show(true); __cam();
      }, material);
      const b = await capture(page, `${material}-${name}`);
      check(`exact matched camera light scene geometry controls ${name}/${material}`, invariant(a) === invariant(b));
    }
  }
  for (let i = 0; i < 5; i++) {
    await page.evaluate(i => {
      __dragonAssetTrial.show(false); __view('three', 22, 35, true);
      const { camera, THREE } = __three, center = __dragon.state.position.clone();
      camera.position.sub(center).applyAxisAngle(new THREE.Vector3(0, 1, 0), i * .35).add(center);
      camera.lookAt(center); __cam();
    }, i);
    const a = await capture(page, `original-orbit-${i}`);
    await page.evaluate(() => { __dragonAssetTrial.select('diagnostic'); __dragonAssetTrial.show(true); __cam(); });
    const b = await capture(page, `diagnostic-orbit-${i}`);
    check(`ordered static orbit ${i} exact match`, invariant(a) === invariant(b));
  }
  // Supplemental asset-focused inspection. These do not replace or conceal
  // the failed original-head framing above. Keep each camera exactly matched.
  for (const name of ['head', 'surface']) {
    await page.evaluate(name => {
      const { THREE } = __three, trial = __dragonAssetTrial;
      trial.show(true); trial.select('diagnostic'); trial.update();
      const subject = trial.group.getObjectByName('Dragon');
      const box = new THREE.Box3().setFromObject(subject), size = box.getSize(new THREE.Vector3());
      const focus = box.getCenter(new THREE.Vector3());
      focus.y = box.min.y + size.y * (name === 'head' ? .82 : .5);
      const distance = size.y * (name === 'head' ? .85 : .75);
      const offset = new THREE.Vector3(-.72, .15, -.72).normalize().multiplyScalar(distance);
      __cam(focus.clone().add(offset).toArray(), focus.toArray());
      trial.show(false); __cam();
    }, name);
    const a = await capture(page, `supplement-original-${name}`);
    await page.evaluate(() => { __dragonAssetTrial.show(true); __cam(); });
    const b = await capture(page, `supplement-diagnostic-${name}`);
    check(`supplement ${name} camera remains matched`, invariant(a) === invariant(b));
  }
  const disposed = report.states.disposed = await page.evaluate(() => {
    const trial = __dragonAssetTrial, resources = new Set();
    trial.group.traverse(o => {
      if (o.geometry) resources.add(o.geometry);
      for (const m of [o.material].flat().filter(Boolean)) {
        resources.add(m);
        for (const v of Object.values(m)) if (v?.isTexture) resources.add(v);
      }
    });
    // Also collect authored materials by selecting the source presentation.
    trial.select('authored');
    trial.group.traverse(o => {
      for (const m of [o.material].flat().filter(Boolean)) {
        resources.add(m); for (const v of Object.values(m)) if (v?.isTexture) resources.add(v);
      }
    });
    const counts = new Map([...resources].map(r => [r, 0]));
    for (const r of resources) r.addEventListener('dispose', () => counts.set(r, counts.get(r) + 1));
    trial.group.removeFromParent(); trial.dispose(); trial.update(10); trial.show(true);
    return { counts: [...counts.values()], visible: __dragon.instance.group.visible,
      status: trial.state.status, attached: !!trial.group.parent, panel: !!document.querySelector('aside') };
  });
  check('remove and repeated dispose release all tracked resources exactly once', disposed.visible && !disposed.attached &&
    !disposed.panel && disposed.status === 'disposed' && disposed.counts.length > 4 && disposed.counts.every(n => n === 1));
  await page.close();
  const mosquito = await open('mosquito');
  const alt = report.states.mosquito = await state(mosquito);
  check('CC-BY alternative actual textured creature loads', alt.trial.status === 'loaded' && alt.trial.license === 'CC-BY-4.0' &&
    alt.trial.inventory.some(m => m.subject && m.textures.some(t => t.width >= 2048)));
  await mosquito.evaluate(() => { __view('three', 22, 35, true); __dragonAssetTrial.select('authored'); __cam(); });
  await capture(mosquito, 'alternative-mosquito-authored');
  await mosquito.evaluate(() => { __dragonAssetTrial.select('diagnostic'); __cam(); });
  await capture(mosquito, 'alternative-mosquito-diagnostic');
  await mosquito.close();
  for (const mode of ['abort', 'http', 'decode', 'timeout', 'cancel', 'context']) {
    const p = await open(mode);
    if (mode === 'context') await p.evaluate(async () => {
      const canvas = __three.renderer.domElement;
      const lost = new Promise(resolve => canvas.addEventListener('webglcontextlost', resolve, { once: true }));
      __three.renderer.getContext().getExtension('WEBGL_lose_context').loseContext(); await lost;
    });
    const s = report.states[mode] = await state(p);
    check(`${mode} restores original and leaves collision intact`, s.originalVisible &&
      ['fallback', 'disposed'].includes(s.trial.status) && s.collision === report.states.loaded.collision);
    await p.close();
  }
  check('no uncaught browser errors', !report.errors?.length);
  report.pass = true; save('PASS');
} catch (e) {
  report.pass = false; report.failure = e.stack; save('FAIL'); throw e;
} finally { clearInterval(stale); clearTimeout(total); await close(); }
