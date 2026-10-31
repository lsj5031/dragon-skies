// Focused actual-game partial/decode failure, reload and cancellation checks.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const out = resolve(process.argv[2]); mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'],
});
let failure = '';
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  await page.setRequestInterception(true);
  page.on('request', r => {
    if (r.url().includes('/@vite/client')) return r.respond({ status: 200, contentType: 'application/javascript',
      body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
    if (r.url().includes('/ground-trial/') && r.url().includes('_nor_gl_')) {
      if (failure === 'partial') return r.abort();
      if (failure === 'decode') return r.respond({ status: 200, contentType: 'image/jpeg', body: 'not an image' });
      if (failure === 'cancel') return setTimeout(() => r.continue().catch(() => {}), 1500);
    }
    return r.continue();
  });
  await page.goto('http://127.0.0.1:5230/?q=high', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { timeout: 90000, polling: 100 });
  const results = {};
  for (failure of ['partial', 'decode', 'cancel', 'reload']) {
    results[failure] = await page.evaluate(async failure => {
      const { createGroundMaterialTrial } = await import('/src/world/ground-material-trial.js');
      const { THREE } = __three, t = __world.map.terrain, original = t.material;
      const resources = [], counts = new Map();
      const load = THREE.TextureLoader.prototype.loadAsync;
      THREE.TextureLoader.prototype.loadAsync = async function (...args) {
        const texture = await load.apply(this, args);
        resources.push(texture); counts.set(texture, 0);
        texture.addEventListener('dispose', () => counts.set(texture, counts.get(texture) + 1));
        return texture;
      };
      const trial = createGroundMaterialTrial(t), began = performance.now();
      if (failure === 'cancel') { trial.dispose(); trial.dispose(); }
      try {
        const state = await trial.ready;
        const settleMs = performance.now() - began;
        const status = state.status;
        const {renderer,scene,camera}=__three;
        if(status==='loaded') renderer.render(scene,camera);
        trial.dispose(); trial.dispose();
        renderer.render(scene,camera);
        await new Promise(r => setTimeout(r, 1800));
        return { status, settleMs, glError:renderer.getContext().getError(), decoded: resources.length, disposeCounts: [...counts.values()],
          materialRestored: t.material === original, groups: t.geometry.groups.length, uv: !!t.geometry.attributes.uv };
      } finally { THREE.TextureLoader.prototype.loadAsync = load; }
    }, failure);
    const r = results[failure];
    assert.equal(r.status, failure === 'reload' ? 'loaded' : failure === 'cancel' ? 'disposed' : 'fallback');
    if (['partial','decode'].includes(failure)) assert.equal(r.decoded, 2);
    if (failure === 'reload') assert.equal(r.decoded, 3);
    assert(r.disposeCounts.every(n => n === 1));
    assert(r.materialRestored); assert.equal(r.groups, 0); assert.equal(r.uv, false);
    assert.equal(r.glError,0,'original terrain re-renders after UV buffer release');
  }
  writeFileSync(resolve(out,'report.json'), JSON.stringify({ status:'PASS',results },null,2)+'\n');
  console.log(JSON.stringify({status:'PASS',results}));
} finally { await browser.close(); }
