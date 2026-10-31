import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const root = new URL('../', import.meta.url);
const out = resolve(process.argv[2]);
const boardOnly = process.argv[3] === '--board-only';
const assets = new URL('public/wingasset34/', root);
mkdirSync(out, { recursive: true }); mkdirSync(assets, { recursive: true });
const hash = b => createHash('sha256').update(b).digest('hex');
const report = { viewport: [1600, 900], checks: [], captures: [], sources: {},
  mode: boardOnly ? 'existing-capture board behavior only' : 'fresh game captures and board behavior',
  renderer: 'Headless Chrome / SwiftShader, no GPU/FPS claim' };
const protectedPaths = ['src/main.js', 'src/dragon/dragon.js', 'src/dragon/parts.js', 'src/dragon/flight.js',
  'src/world/map.js', 'src/world/collision.js', 'src/assettrial/dragon32.js', 'src/assettrial/dragon33.js',
  'package.json', 'package-lock.json'];
for (const path of protectedPaths) {
  const b = readFileSync(new URL(path, root));
  assert(b.equals(execFileSync('git', ['-C', root.pathname, 'show', `d3d666b3a50138b02594c087b36b46de69797a11:${path}`])));
  report.sources[path] = hash(b);
}
let progress = Date.now();
const save = stage => {
  progress = Date.now(); writeFileSync(resolve(out, 'validation.json'), JSON.stringify(report, null, 2));
  console.log(stage);
};
const check = (name, value) => { assert(value, name); report.checks.push(name); save(name); };
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
let closing;
function close() {
  return closing ??= (async () => {
    let guard;
    try { await Promise.race([browser.close(), new Promise(r => {
      guard = setTimeout(() => { browser.disconnect(); browser.process()?.kill('SIGTERM'); r(); }, 5000);
    })]); } finally { clearTimeout(guard); }
  })();
}
const stale = setInterval(() => { if (Date.now() - progress > 8 * 60e3) void close(); }, 1000);
const total = setTimeout(() => void close(), 20 * 60e3);
const board = {
  date: '2026-11-01', base: 'd3d666b3a50138b02594c087b36b46de69797a11',
  purpose: 'Fitness comparison only. No replacement or gameplay improvement.',
  candidates: [
    { id: 'original', name: 'Original procedural dragon', author: 'Local project, reference-led procedural rig',
      presentation: 'Unchanged game rendering',
      facts: { Wings: 'Broad double membranes, five fingers. Existing negatives remain OPEN.',
        Rig: 'Live procedural flight controller, not an imported animation asset.',
        License: 'Existing project work. No new third-party license asserted.',
        Quality: 'Retained baseline. Visible neck join and procedural folds; no CG acceptance.' },
      links: { 'Local design record': '/README.md' }, captures: [] },
    { id: 'cethiel', name: 'Cethiel’s Dragon 3D', author: 'Cethiel / Drummyfish',
      presentation: 'Actual authored idle; ground action, NOT flight',
      facts: { Wings: 'Short folded wings, not the broad flight silhouette.',
        Rig: '32 bones; idle / walk / attack / die. NO fly animation.',
        License: 'CC0-1.0. Redistributable, including commercial use.',
        Quality: '1,262 triangles; 472×420 diffuse. Angular silhouette and low-detail close-ups. Reject replacement.' },
      links: { 'Author / exact download page': 'https://opengameart.org/content/cethiels-dragon-3d',
        'CC0 terms': 'https://creativecommons.org/publicdomain/zero/1.0/',
        'Exact asset hashes': '/dragon32-cethiel/PROVENANCE.json' }, captures: [] },
    { id: 'stanford', name: 'Stanford Dragon sculpture', author: 'Stanford 1996 / Morgan McGuire 2017',
      presentation: 'OPAQUE DIAGNOSTIC, NOT authored skin',
      facts: { Wings: 'NONE. Wingless coiled sculpture, not a flight replacement.',
        Rig: 'Zero skins, bones and animation clips. STATIC.',
        License: 'RESEARCH RESTRICTED. Not a free commercial game asset. Existing local file only; no new download.',
        Quality: '91,216 dragon triangles. Smooth scan / 2048² thickness map, not colored skin. Head framing clips. Reject replacement.' },
      links: { 'Exact upstream source / credits': '/dragon33/DragonAttenuation-README.md',
        'Exact retained terms': '/dragon33/LicenseRef-Stanford-Graphics.txt',
        'Exact asset hashes': '/dragon33/PROVENANCE.json' }, captures: [] },
  ],
  alternative: { page: 'https://opengameart.org/content/simple-3d-dragon-model',
    download: 'https://opengameart.org/sites/default/files/dragon.tar_1.gz',
    author: 'MattBas', license: 'CC-BY-SA-4.0',
    description: 'Concrete next free alternative: MattBas Simple 3D Dragon, anonymous GLB tarball, CC-BY-SA-4.0 (credit, license link, indicate changes; adapted asset remains share-alike). Prior actual inventory: 2,698 triangles, 65 bones, Flying/Idle/Run/Walk loops, 16×16 atlas. Flight-adapter reference only, NOT a higher-detail upgrade. Not downloaded again.' },
  research: [
    { name: 'MattBas Simple 3D Dragon Model', page: 'https://opengameart.org/content/simple-3d-dragon-model',
      result: 'Official author page confirms CC-BY-SA-4.0, anonymous GLB + texture archive and flight. Prior actual low-detail 16×16 atlas fails richer-surface premise. No reacquisition.' },
    { name: 'OpenDungeons / maintained OpenDungeonsPlus Dragon', page: 'https://github.com/tomluchowski/OpenDungeonsPlus',
      result: 'Actual Dragon.mesh and Dragon.skeleton listed. Per-file CREDITS attributes Dragon.* to Andrew Buck / Skorpio under CC-BY-SA-3.0 / GPLv3+. Dragon{,Normal}.png line has no explicit author/license. No code-license inference. Wing/clip/texture completeness and conversion remain unverified. No download.',
      credits: 'https://raw.githubusercontent.com/tomluchowski/OpenDungeonsPlus/shaders-improvement/CREDITS' },
    { name: 'Dragon (3D)', author: 'Guillaume “GuieA_7” Englert', page: 'https://opengameart.org/content/dragon-3d',
      result: 'CC-BY-SA-4.0, author claims 2,250 triangles and 1024×512 PNG, Blender 2.76 + XCF. Preview actually inspected: squat upright body, very small wings, large angular muzzle. Listed actions walk/attack/idle/sleep/die, no fly listed. Not suitable richer flight replacement; no model acquired.',
      preview: 'https://opengameart.org/sites/default/files/dragon_0.jpg',
      previewSHA256: '771ec71e3ba19de90347bf8d3b2885821be96e0994d97f951b134566395fcf0b' },
  ],
  gates: ['Exact12-phase fold0/0 differs from historical392/373 expectedFAIL',
    'Original strictoutside7/max1, membrane and dense244 occlusion negatives OPEN',
    'No CG self-award, game improvement, GPU performance or FPS claim'],
};
const errors = [], requests = [];
async function capture(page, candidate, view) {
  await page.evaluate(() => __cam());
  const state = await page.evaluate(() => {
    const { scene, camera, renderer } = __three, d = __dragon.instance;
    return {
      camera: [camera.position.toArray(), camera.quaternion.toArray(), camera.fov],
      lights: scene.children.filter(o => o.isLight).map(o => [o.type, o.color.toArray(), o.intensity, o.position.toArray()]),
      fog: [scene.fog.color.toArray(), scene.fog.near, scene.fog.far],
      renderer: [renderer.toneMapping, renderer.outputColorSpace],
      controls: d.controls, position: d.group.position.toArray(), quaternion: d.group.quaternion.toArray(),
      geometry: Array.from(d.bodyMesh.geometry.attributes.position.array),
      collision: __world.collision.triCount, coast: __world.map.coast.state,
      trial: window.__wingTrial?.state ?? null,
    };
  });
  state.geometry = hash(JSON.stringify(state.geometry));
  const filename = `${candidate.id}-${view}.png`;
  await page.screenshot({ path: resolve(out, filename) });
  const bytes = readFileSync(resolve(out, filename));
  assert.equal(bytes.readUInt32BE(16), 1600); assert.equal(bytes.readUInt32BE(20), 900);
  writeFileSync(new URL(filename, assets), bytes);
  const record = { view, local: `/wingasset34/${filename}`, bytes: bytes.length, sha256: hash(bytes), state };
  candidate.captures.push(record); report.captures.push({ candidate: candidate.id, ...record });
  save(filename);
}
const invariant = s => JSON.stringify([s.camera, s.lights, s.fog, s.renderer, s.controls, s.position,
  s.quaternion, s.geometry, s.collision]);
try {
  if (!boardOnly) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => requests.push(r.url()));
  await page.goto('http://127.0.0.1:5266/dragon32-cethiel/PROVENANCE.json');
  await page.evaluate(async () => {
    const base = '/src/world/assets/namaqualand_boulder_02/';
    await Promise.all(['namaqualand_boulder_02_2k.gltf', 'namaqualand_boulder_02.bin',
      ...['diff', 'nor_gl', 'arm'].map(k => `textures/namaqualand_boulder_02_${k}_2k.jpg`)].map(async p => {
      const r = await fetch(base + p); if (!r.ok) throw Error(p); await r.arrayBuffer();
      if (p.endsWith('.jpg')) { const i = new Image(); i.src = base + p; await i.decode(); }
    }));
  });
  await page.goto('http://127.0.0.1:5266/?q=high', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  await page.evaluate(async () => { __pause(true); await __world.collision.assetsReady; });
  check('default game requests no trial model', !requests.some(u => /\.dae$|DragonAttenuation\.glb/.test(u)));
  check('unchanged 5s release gate loaded (explicit warm cache, not cold-load proof)',
    await page.evaluate(() => __world.map.coast.state.status === 'loaded'));
  for (const candidate of board.candidates) {
    if (candidate.id !== 'original') {
      const state = await page.evaluate(async id => {
        if (id === 'cethiel') {
          const { createDragonAssetTrial } = await import('/src/assettrial/dragon32.js');
          window.__wingTrial = createDragonAssetTrial({ scene: __three.scene, original: __dragon.instance.group, renderer: __three.renderer });
        } else {
          const { createSculptureTrial } = await import('/src/assettrial/dragon33.js');
          window.__wingTrial = createSculptureTrial({ scene: __three.scene, original: __dragon.instance.group, renderer: __three.renderer });
        }
        await __wingTrial.ready;
        if (id === 'stanford') __wingTrial.select('diagnostic');
        __wingTrial.update(0); return __wingTrial.state;
      }, candidate.id);
      check(`${candidate.id} actual existing asset loads`, state.status === 'loaded');
      report[candidate.id] = state;
    }
    for (const view of ['whole', 'head', 'orbit-0', 'orbit-1', 'orbit-2', 'orbit-3', 'orbit-4']) {
      await page.evaluate(view => {
        if (view === 'head') __view('fh3', 4, 35, true);
        else {
          __view('three', 22, 35, true);
          if (view.startsWith('orbit')) {
            const i = Number(view.split('-')[1]), { camera, THREE } = __three;
            const center = __dragon.state.position.clone();
            camera.position.sub(center).applyAxisAngle(new THREE.Vector3(0, 1, 0), i * .35).add(center);
            camera.lookAt(center); __cam();
          }
        }
      }, view);
      await capture(page, candidate, view);
      if (candidate.id !== 'original') {
        const a = board.candidates[0].captures.find(c => c.view === view).state;
        check(`${candidate.id}/${view} exact camera/light/control/geometry/collision match`,
          invariant(a) === invariant(candidate.captures.at(-1).state));
      }
    }
    if (candidate.id !== 'original') {
      check(`${candidate.id} repeated disposal restores original`, await page.evaluate(() => {
        __wingTrial.dispose(); __wingTrial.dispose(); __wingTrial.show(true); __cam();
        return __dragon.instance.group.visible && !__wingTrial.group.parent &&
          __wingTrial.state.status === 'disposed' && !document.querySelector('aside');
      }));
    }
  }
  board.sources = report.sources;
  writeFileSync(new URL('PROVENANCE.json', assets), JSON.stringify(board, null, 2) + '\n');
  await page.close();
  } else {
    const retained = JSON.parse(readFileSync(new URL('PROVENANCE.json', assets)));
    check('all retained matched captures verified before board-only check', retained.candidates.length === 3 &&
      retained.candidates.every(c => c.captures.length === 7 && c.captures.every(capture => {
        const b = readFileSync(new URL(`public${capture.local}`, root));
        return hash(b) === capture.sha256 && b.readUInt32BE(16) === 1600 &&
          b.readUInt32BE(20) === 900 && capture.state.coast.status === 'loaded';
      })));
    report.retainedEvidence = '/wingasset34/PROVENANCE.json';
  }
  const p = await browser.newPage();
  await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  p.on('pageerror', e => errors.push(e.message));
  const urls = [];
  p.on('request', r => urls.push(r.url()));
  for (let i = 0; i < 3; i++) {
    await p.goto('http://127.0.0.1:5266/src/assettrial/wingasset34.html');
    await p.waitForFunction('window.__wingasset34Board?.ready');
    await p.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth === 1600));
    check(`board reload ${i + 1} has exactly three decoded cards`, await p.$$eval('article', a => a.length === 3));
  }
  await p.screenshot({ path: resolve(out, 'board-whole.png') });
  // Exercise portable native-button keyboard activation, not platform-specific
  // select-popup key semantics (macOS ArrowDown alone need not commit).
  await p.focus('#next'); await p.keyboard.press('Enter');
  check('keyboard selects shared head view', await p.$eval('#view', s => s.value === 'head'));
  await p.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth === 1600));
  await p.screenshot({ path: resolve(out, 'board-head.png') });
  await p.click('#next');
  check('real next button advances all three cards to ordered orbit', await p.$$eval('img', a => a.every(i => i.alt.includes('orbit-0'))));
  await p.click('#previous');
  check('real previous button restores shared head', await p.$eval('#view', s => s.value === 'head'));
  await p.select('#view', 'orbit-4');
  await p.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth === 1600));
  await p.screenshot({ path: resolve(out, 'board-orbit-4.png') });
  check('visible rights and flight gaps are explicit', await p.evaluate(() => {
    const t = document.body.textContent;
    return t.includes('RESEARCH RESTRICTED') && t.includes('NO fly') && t.includes('NONE. Wingless') &&
      t.includes('OPAQUE DIAGNOSTIC') && t.includes('CC-BY-SA-4.0');
  }));
  await p.click('article details summary');
  check('real provenance disclosure opens exact hashes and states', await p.$eval('article details', d =>
    d.open && d.textContent.includes('sha256') && d.textContent.includes('camera')));
  check('board requests local files only, no live models', urls.every(u => u.startsWith('http://127.0.0.1:5266/') || u.startsWith('ws://127.0.0.1:5266/')) &&
    !urls.some(u => /\.(glb|dae)(\?|$)/.test(u)));
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  check('narrow board has no horizontal overflow', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  check('no uncaught browser errors', errors.length === 0);
  report.pass = true; save('PASS');
} catch (e) {
  report.pass = false; report.failure = e.stack; save('FAIL'); throw e;
} finally { clearInterval(stale); clearTimeout(total); await close(); }
