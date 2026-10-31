import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, appendFileSync } from 'node:fs';
import { resolve } from 'node:path';

const out = resolve(process.argv[2]); mkdirSync(out, { recursive: true });
const report = { modes: {}, errors: [], renderer: 'headless SwiftShader' };
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
let last = Date.now(); const start = last;
const save = stage => {
  last = Date.now();
  appendFileSync(resolve(out, 'progress.jsonl'), JSON.stringify({ stage, utc: new Date().toISOString() }) + '\n');
  writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2));
};
const watchdog = setInterval(() => {
  if (Date.now() - last > 480000 || Date.now() - start > 1200000)
    void browser.close().finally(() => process.exit(143));
}, 1000);
try {
  save('started');
  for (const mode of ['texture-abort', 'missing-collision', 'context']) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
    await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
    page.on('pageerror', e => report.errors.push(e.message));
    await page.setRequestInterception(true);
    page.on('request', r => {
      if (r.url().includes('/@vite/client')) return void r.respond({ status: 200,
        contentType: 'application/javascript', body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
      if (mode === 'texture-abort' && r.url().includes('/coast_rocks_02/textures/')) return void r.abort();
      if (mode === 'missing-collision' && r.url().includes('/src/world/landform-trial.js')) {
        void fetch(r.url()).then(v => v.text()).then(body => {
          assert(body.includes('rebuild([source]);'));
          return r.respond({ status: 200, contentType: 'application/javascript',
            body: body.replace('rebuild([source]);', 'rebuild([]);') });
        }).catch(e => { report.errors.push(e.message); void r.abort(); });
        return;
      }
      void r.continue();
    });
    await page.goto('http://127.0.0.1:5242/?q=high&sceneAsset=landform', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
    const info = report.modes[mode] = await page.evaluate(async mode => {
      __pause(true); await __world.map.group.userData.landformReady;
      const g = __world.map.group.getObjectByName('authored-landform-trial');
      const info = { ...g.userData.state, visible: g.visible };
      if (mode !== 'context') return info;
      const resources = new Set();
      g.traverse(o => {
        if (o.geometry) resources.add(o.geometry);
        for (const m of [o.material].flat().filter(Boolean)) {
          resources.add(m);
          for (const t of Object.values(m)) if (t?.isTexture) resources.add(t);
        }
      });
      const counts = new Map([...resources].map(r => [r, 0]));
      for (const r of resources) r.addEventListener('dispose', () => counts.set(r, counts.get(r) + 1));
      const { renderer, scene, camera } = __three, canvas = renderer.domElement;
      renderer.render(scene, camera);
      const ext = renderer.getContext().getExtension('WEBGL_lose_context');
      const event = name => new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(Error(name)), 10000);
        canvas.addEventListener(name, () => { clearTimeout(timer); resolve(); }, { once: true });
      });
      const lost = event('webglcontextlost'); ext.loseContext(); await lost;
      const restored = event('webglcontextrestored');
      setTimeout(() => ext.restoreContext(), 100); await restored;
      renderer.render(scene, camera);
      g.userData.dispose();
      return { ...info, after: g.userData.state.status, collision: __world.collision.triCount,
        glError: renderer.getContext().getError(), counts: [...counts.values()] };
    }, mode);
    if (mode === 'texture-abort') {
      assert.equal(info.status, 'fallback'); assert.equal(info.visible, false);
    } else if (mode === 'missing-collision') {
      assert.equal(info.status, 'loaded');
      assert.equal(info.collisionTriangles, 0, 'reproduced visible scan absent from collision');
      info.regressionGateRejected = info.collisionTriangles !== 1260423;
      assert(info.regressionGateRejected);
    } else {
      assert.equal(info.status, 'loaded'); assert.equal(info.after, 'disposed');
      assert(info.counts.length >= 5 && info.counts.every(n => n === 1));
      assert.equal(info.glError, 0);
    }
    await page.close(); save(mode);
  }
  assert.deepEqual(report.errors, []);
  report.status = 'PASS'; save('complete');
  console.log('PASS real texture failure, missing-collision negative control, WebGL loss/restoration and disposal');
} catch (e) { report.status = 'FAIL'; report.error = e.stack; save('failed'); throw e; }
finally { clearInterval(watchdog); await browser.close(); }
