import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { launch, open } from './atrium36-browser.mjs';

process.env.ORIGIN = 'http://127.0.0.1:5305';
const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const hash = b => createHash('sha256').update(b).digest('hex');
const report = { viewport: [1600, 900], renderer: 'Headless Chrome / SwiftShader, no GPU/FPS evidence',
  checks: [], captures: [], sources: {} };
for (const p of ['src/main.js', 'src/assettrial/assetreplacement52.js', 'src/dragon/dragon.js', 'src/dragon/flight.js'])
  report.sources[p] = hash(readFileSync(new URL('../' + p, import.meta.url)));
let progress = Date.now();
function save(stage) {
  progress = Date.now();
  writeFileSync(resolve(out, 'sample-report.json'), JSON.stringify(report, null, 2));
  console.log(stage);
}
function check(name, condition) { assert(condition, name); report.checks.push(name); save(name); }
const browser = await launch();
let closing;
function close() {
  return closing ??= (async () => {
    const guard = setTimeout(() => browser.process()?.kill('SIGTERM'), 5000);
    try { await browser.close(); } finally { clearTimeout(guard); }
  })();
}
const stale = setInterval(() => { if (Date.now() - progress > 480000) void close(); }, 1000);
const total = setTimeout(() => void close(), 1200000);
async function state(page) {
  return page.evaluate(() => {
    const { camera, scene } = __three, original = __dragon.instance, t = window.__wholeDragon52;
    const vertices = [];
    t?.group.traverse(o => {
      if (!o.isSkinnedMesh) return;
      o.skeleton.update();
      for (let i = 0; i < o.geometry.attributes.position.count; i += 17)
        vertices.push(...o.getVertexPosition(i, new __three.THREE.Vector3()).toArray());
    });
    return { trial: t?.state ?? { status: 'off' }, visible: original.group.visible,
      camera: [camera.position.toArray(), camera.quaternion.toArray(), camera.fov],
      lights: scene.children.filter(o => o.isLight).map(o => [o.type, o.intensity, o.color.toArray(), o.position.toArray()]),
      controls: original.controls, root: original.group.matrix.toArray(),
      body: Array.from(original.bodyMesh.geometry.attributes.position.array),
      collision: __world.collision.triCount, coast: __world.map.coast.state, vertices };
  }).then(s => ({ ...s, body: hash(JSON.stringify(s.body)), vertices: hash(JSON.stringify(s.vertices)) }));
}
async function capture(page, name) {
  const s = await state(page), file = resolve(out, name + '.png');
  await page.screenshot({ path: file });
  report.captures.push({ name, file, sha256: hash(readFileSync(file)), state: s });
  save(name); return s;
}
try {
  const defaultPage = await open(browser, '/?q=high');
  check('default keeps original and requests no whole52 model',
    await defaultPage.evaluate(() => !window.__wholeDragon52 && __dragon.instance.group.visible &&
      !performance.getEntriesByType('resource').some(r => new URL(r.name).pathname.startsWith('/assetreplacement52/'))));
  await defaultPage.close();
  const page = await open(browser, '/?q=high&dragonAsset=whole52');
  page.on('pageerror', e => { (report.errors ??= []).push(e.message); });
  await page.evaluate(() => __wholeDragon52.ready);
  const loaded = report.loaded = await state(page);
  check('actual whole mesh and unchanged strict release coast loaded',
    loaded.trial.status === 'loaded' && loaded.coast.status === 'loaded');
  check('parsed 2698 triangles 65 bones and four real authored actions',
    loaded.trial.inventory.reduce((n, m) => n + m.triangles, 0) === 2698 &&
    loaded.trial.inventory.some(m => m.bones === 65 && m.texture[0] === 16 && m.texture[1] === 16) &&
    loaded.trial.clips.length === 4 && loaded.trial.clips.every(c => c.tracks === 195 && c.duration > 0));
  await page.click('[data-whole-dragon] button');
  check('native button restores warm original', (await state(page)).visible);
  await page.click('[data-whole-dragon] button');
  await page.select('[data-whole-dragon] select', 'Idle-loop');
  check('native selector uses exact authored idle', (await state(page)).trial.selected === 'Idle-loop');
  await page.select('[data-whole-dragon] select', 'Flying-loop');
  for (const [name, view, distance] of [['whole', 'three', 22], ['side', 'side', 22], ['head', 'fh3', 4]]) {
    await page.evaluate(({view, distance}) => { __wholeDragon52.show(false); __view(view, distance, 35, true); }, {view,distance});
    const a = await capture(page, 'original-' + name);
    await page.evaluate(() => { __wholeDragon52.show(true); __cam(); });
    const b = await capture(page, 'whole52-' + name);
    check('identical camera light controls body collision ' + name,
      JSON.stringify([a.camera,a.lights,a.controls,a.root,a.body,a.collision]) ===
      JSON.stringify([b.camera,b.lights,b.controls,b.root,b.body,b.collision]));
  }
  for (let i = 0; i < 5; i++) {
    await page.evaluate(i => {
      __wholeDragon52.show(false);
      __setTime(__setTime(0) + (i ? .15 : 0));
      __view('three', 22, 35, true);
    }, i);
    const a = await capture(page, 'original-flight-' + i);
    await page.evaluate(() => { __wholeDragon52.show(true); __cam(); });
    const b = await capture(page, 'whole52-flight-' + i);
    check('ordered identical game state ' + i, JSON.stringify([a.camera,a.controls,a.root,a.body,a.collision]) ===
      JSON.stringify([b.camera,b.controls,b.root,b.body,b.collision]));
  }
  check('real authored flight deforms actual skinned mesh',
    report.captures.find(c => c.name === 'whole52-flight-0').state.vertices !==
    report.captures.find(c => c.name === 'whole52-flight-4').state.vertices);
  const lifecycle = await page.evaluate(async () => {
    const { createWholeDragonTrial } = await import('/src/assettrial/assetreplacement52.js');
    const args = { scene: __three.scene, original: __dragon.instance.group, renderer: __three.renderer };
    const t = __wholeDragon52, resources = new Set();
    t.group.traverse(o => {
      if (o.geometry) resources.add(o.geometry);
      if (o.skeleton?.boneTexture) resources.add(o.skeleton.boneTexture);
      for (const m of [o.material].flat().filter(Boolean)) {
        resources.add(m); for (const v of Object.values(m)) if (v?.isTexture) resources.add(v);
      }
    });
    const counts = new Map([...resources].map(r => [r, 0]));
    for (const r of resources) r.addEventListener('dispose', () => counts.set(r, counts.get(r) + 1));
    t.group.removeFromParent(); t.dispose();
    const removal = __dragon.instance.group.visible && !t.group.parent && [...counts.values()].every(n => n === 1);
    const next = createWholeDragonTrial(args); await next.ready;
    const reload = next.state.status === 'loaded';
    __three.renderer.domElement.dispatchEvent(new Event('webglcontextlost'));
    const context = next.state.status === 'disposed' && __dragon.instance.group.visible;
    const cancel = createWholeDragonTrial(args); cancel.dispose(); await cancel.ready;
    return { removal, reload, context, cancel: cancel.state.status === 'disposed' && __dragon.instance.group.visible,
      counts: [...counts.values()] };
  });
  report.lifecycle = lifecycle;
  for (const k of ['removal','reload','context','cancel']) check('lifecycle ' + k, lifecycle[k]);
  for (const mode of ['http','decode']) {
    const fault = async r => {
      if (r.url().endsWith('/assetreplacement52/dragon.glb')) {
        await r.respond({status: mode === 'http' ? 404 : 200, body:'invalid glb'}); return;
      }
      await r.continue();
    };
    page.removeAllListeners('request'); page.on('request', fault);
    const result = await page.evaluate(async () => {
      const { createWholeDragonTrial } = await import('/src/assettrial/assetreplacement52.js');
      const t = createWholeDragonTrial({scene:__three.scene,original:__dragon.instance.group,renderer:__three.renderer});
      await t.ready;
      return {status:t.state.status,visible:__dragon.instance.group.visible,parent:!!t.group.parent};
    });
    check('failure ' + mode + ' retains original and releases group',
      result.status === 'fallback' && result.visible && !result.parent);
  }
  check('no uncaught browser errors', !report.errors?.length);
  await page.close(); report.pass = true; save('PASS');
} catch (error) { report.pass = false; report.failure = error.stack; save('FAIL'); throw error; }
finally { clearInterval(stale); clearTimeout(total); await close(); }
