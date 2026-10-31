import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import puppeteer from 'puppeteer-core';

const root = resolve(import.meta.dirname, '..');
const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const hash = data => createHash('sha256').update(data).digest('hex');
const provenance = JSON.parse(readFileSync(resolve(root, 'public/assettrial-acquire30/PROVENANCE.json')));
const report = {
  renderer: 'Headless Chrome, SwiftShader. No GPU/FPS claim.',
  decision: 'Fallback author-preview board only; no locally acquired environment mesh.',
  started: new Date().toISOString(), checks: [], captures: [], errors: [], requests: [],
  base: provenance.base, sourceHashes: {},
};
for (const path of ['src/main.js', 'src/dragon/dragon.js', 'src/palette.js',
  'src/assettrial/acquire30.html', 'src/assettrial/acquire30.js', 'public/assettrial-acquire30/PROVENANCE.json']) {
  report.sourceHashes[path] = hash(readFileSync(resolve(root, path)));
}
const save = () => writeFileSync(resolve(out, 'validation.json'), JSON.stringify(report, null, 2) + '\n');
const check = (name, condition) => { assert.ok(condition, name); report.checks.push(name); save(); };
for (const candidate of provenance.candidates) {
  const data = readFileSync(resolve(root, 'public', candidate.preview.local.slice(1)));
  check(`${candidate.id}: exact licensed preview hash`, hash(data) === candidate.preview.sha256);
  check(`${candidate.id}: CC-BY source/license attribution and no mesh`, candidate.license === 'CC-BY-4.0' && candidate.author && candidate.page && candidate.localMesh === null);
}
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
let lastArtifact = Date.now();
const started = lastArtifact;
const watchdog = setInterval(() => {
  if (Date.now() - lastArtifact > 480000 || Date.now() - started > 1200000) {
    report.errors.push('Owned test browser closed by 8-minute stale / 20-minute total watchdog');
    save();
    void browser.close();
  }
}, 1000);
async function screenshot(page, name, state) {
  const path = resolve(out, name + '.png');
  await page.screenshot({ path });
  report.captures.push({ path, width: 1600, height: 900, sha256: hash(readFileSync(path)), state });
  lastArtifact = Date.now();
  save();
}
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  page.on('pageerror', e => report.errors.push(e.message));
  page.on('request', r => report.requests.push(r.url()));
  await page.goto('http://127.0.0.1:5258/src/assettrial/acquire30.html', { waitUntil: 'networkidle0' });
  await page.waitForFunction(() => window.__acquisitionBoard?.ready);
  const boardState = await page.evaluate(() => ({
    ...window.__acquisitionBoard,
    images: [...document.images].map(i => ({ src: i.getAttribute('src'), complete: i.complete, width: i.naturalWidth, height: i.naturalHeight })),
    links: [...document.querySelectorAll('a')].map(a => ({ text: a.textContent, href: a.href })),
  }));
  check('Both new concrete previews actually decode locally', boardState.images.length === 2 &&
    boardState.images.every(i => i.complete && i.width === 1024 && i.height === 576 && i.src.startsWith('/assettrial-acquire30/')));
  check('No model download or viewer embed disguised as trial', boardState.meshDownloads === 0 &&
    !await page.$('canvas, iframe, model-viewer'));
  check('Official ready acquisition links and license links present', boardState.links.filter(a => a.text === 'Official download page').length === 2 &&
    boardState.links.filter(a => a.text === 'CC-BY-4.0 terms').length === 2);
  check('Board performs only local requests', report.requests.every(u => u.startsWith('http://127.0.0.1:5258/') || u.startsWith('ws://127.0.0.1:5258/')));
  await screenshot(page, 'board-wide', boardState);
  await page.keyboard.press('Tab');
  check('Keyboard reaches first official acquisition link', await page.evaluate(() =>
    document.activeElement?.textContent === 'Official download page'));
  await page.locator('article:first-child summary').click();
  check('Exact provenance opens through real details interaction', await page.$eval('article:first-child details', d => d.open));
  await screenshot(page, 'board-provenance', { openCandidate: provenance.candidates[0].id });
  for (let cycle = 0; cycle < 3; cycle++) {
    await page.reload({ waitUntil: 'networkidle0' });
    await page.waitForFunction(() => window.__acquisitionBoard?.ready &&
      [...document.images].every(i => i.complete && i.naturalWidth > 0));
    check(`Board reload lifecycle ${cycle + 1}: two decoded previews, no duplicate cards`,
      await page.evaluate(() => document.querySelectorAll('article').length === 2 &&
        document.images.length === 2 && window.__acquisitionBoard.meshDownloads === 0));
  }
  await page.close();

  // Actual unchanged game, not an acquired-asset trial. The existing family29
  // diagnostic views are reused verbatim; no camera/lighting code is modified.
  const game = await browser.newPage();
  await game.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  const gameRequests = [];
  game.on('request', r => gameRequests.push(r.url()));
  game.on('pageerror', e => report.errors.push(e.message));
  await game.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  await game.goto('http://127.0.0.1:5258/?q=high');
  await game.waitForFunction('window.__ready', { timeout: 90000 });
  const original = await game.evaluate(async () => {
    __pause(true);
    await __world.collision.assetsReady;
    __setTime(4.5);
    __teleport(22, __ground(22, 610) + 8, 610, Math.PI);
    return {
      coast: __world.map.coast.state,
      lights: __three.scene.children.filter(o => o.isLight).map(o => ({
        type: o.type, intensity: o.intensity, color: o.color.toArray(), position: o.position.toArray(),
      })),
    };
  });
  report.originalState = original;
  save();
  check('Original release coast loaded before preservation captures', original.coast.status === 'loaded');
  for (const [name, position, target] of [
    ['original-wide', [-10, 31, 650], [23, 20, 605]],
    ['original-close', [-3, 25, 637], [22, 20, 609]],
    ['original-orbit', [64, 31, 639], [22, 20, 605]],
    ...Array.from({ length: 8 }, (_, i) => {
      const angle = i * Math.PI / 4;
      return [`original-ordered-orbit-${i}`, [22 + 45 * Math.cos(angle), 31, 610 + 45 * Math.sin(angle)], [22, 20, 610]];
    }),
  ]) {
    const state = await game.evaluate(({ position, target }) => {
      __cam(position, target);
      return {
        dragon: __dragon.state.position.toArray(),
        dragonQuaternion: __dragon.instance.group.quaternion.toArray(),
        camera: __three.camera.position.toArray(),
        cameraQuaternion: __three.camera.quaternion.toArray(), fov: __three.camera.fov,
      };
    }, { position, target });
    await screenshot(game, name, { ...state, ...original, type: 'unchanged original game, no new scene' });
  }
  check('Default game never requests new board or previews', !gameRequests.some(u =>
    u.includes('assettrial-acquire30') || u.includes('/src/assettrial/')));
  check('Original dragon position stays fixed during ordered orbit', report.captures
    .filter(c => c.state?.dragon).every(c => JSON.stringify(c.state.dragon) === JSON.stringify(report.captures[2].state.dragon)));
  check('No uncaught browser errors', report.errors.length === 0);
  if (existsSync(resolve(root, 'dist'))) {
    check('Production excludes developer board and previews',
      !existsSync(resolve(root, 'dist/assettrial-acquire30')) && !existsSync(resolve(root, 'dist/src/assettrial')));
  }
  report.finished = new Date().toISOString();
  save();
  console.log(JSON.stringify({ checks: report.checks.length, captures: report.captures.length, errors: report.errors }));
} catch (error) {
  report.errors.push(String(error.stack ?? error));
  save();
  throw error;
} finally {
  clearInterval(watchdog);
  await browser.close();
}
