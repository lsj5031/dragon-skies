import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const out = resolve(process.argv[2]); mkdirSync(out, { recursive: true });
const report = { renderer: 'headless SwiftShader; no performance claim', modes: {} };
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
try {
  for (const mode of ['actual-surfaces', 'missing-registration', 'unfrozen-skin']) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
    await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
    await page.setRequestInterception(true);
    page.on('request', r => {
      if (r.url().includes('/@vite/client')) return void r.respond({ status: 200,
        contentType: 'application/javascript', body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
      if (mode !== 'actual-surfaces' && r.url().includes('/src/world/tokyo-scene-trial.js')) {
        void fetch(r.url()).then(r => r.text()).then(body => {
          const from = mode === 'missing-registration' ? ' : []), group]' : 'for (const old of skins)';
          const to = mode === 'missing-registration' ? ' : [])]' : 'for (const old of [])';
          assert(body.includes(from));
          return r.respond({ status: 200, contentType: 'application/javascript',
            body: body.replace(from, to) });
        }).catch(e => { report.error = e.stack; void r.abort(); });
        return;
      }
      void r.continue();
    });
    await page.setCacheEnabled(true);
    await page.goto('http://127.0.0.1:5260/scene31-tokyo/ATTRIBUTION.md');
    await page.evaluate(async () => {
      const base = '/src/world/assets/namaqualand_boulder_02/';
      await Promise.all(['namaqualand_boulder_02_2k.gltf', 'namaqualand_boulder_02.bin',
        ...['diff', 'nor_gl', 'arm'].map(k => `textures/namaqualand_boulder_02_${k}_2k.jpg`)]
        .map(async path => {
          const r = await fetch(base + path); if (!r.ok) throw Error(path); await r.arrayBuffer();
          if (path.endsWith('.jpg')) { const image = new Image(); image.src = base + path; await image.decode(); }
        }));
    });
    await page.goto('http://127.0.0.1:5260/?q=high&sceneAsset=tokyo', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
    const info = report.modes[mode] = await page.evaluate(async () => {
      __pause(true); await __world.map.group.userData.scene31Ready;
      const g = __world.map.group.getObjectByName('scene31-tokyo');
      const info = { ...g.userData.state, visible: g.visible, coast: __world.map.coast.state.status };
      if (info.status !== 'loaded') return info;
      const { THREE } = __three, a = new THREE.Vector3(), b = a.clone(), c = a.clone();
      let samples = 0, misses = 0, maxDistance = 0, contactPoint;
      g.updateWorldMatrix(true, true);
      g.traverse(o => {
        if (!o.isMesh) return;
        const p = o.geometry.attributes.position, idx = o.geometry.index, n = idx?.count ?? p.count;
        for (let i = 0; i < n; i += 303) {
          o.getVertexPosition(idx ? idx.getX(i) : i, a).applyMatrix4(o.matrixWorld);
          o.getVertexPosition(idx ? idx.getX(i + 1) : i + 1, b).applyMatrix4(o.matrixWorld);
          o.getVertexPosition(idx ? idx.getX(i + 2) : i + 2, c).applyMatrix4(o.matrixWorld);
          if (b.clone().sub(a).cross(c.clone().sub(a)).length() < 1e-10) continue;
          a.add(b).add(c).multiplyScalar(1 / 3);
          const d = __world.collision.nearest(a, .001);
          samples++; if (d < 0) misses++; else maxDistance = Math.max(maxDistance, d);
          contactPoint ??= a.clone();
        }
      });
      const f = { position: contactPoint.clone(), heading: 0, pitch: 0, speed: 16,
        verticalSpeed: 0, targetAlt: contactPoint.y, turnRate: 0 };
      const contact = __world.collision.resolve(f, 1 / 120);
      const distance = __world.collision.nearest(f.position, 3.4);
      return { ...info, samples, misses, maxDistance, contact: !!contact,
        moved: f.position.distanceTo(contactPoint), bodyClear: distance < 0,
        residualDistance: distance, inside: __world.collision.insideAbove(f.position) };
    });
    if (mode === 'actual-surfaces') {
      assert.equal(info.status, 'loaded'); assert.equal(info.coast, 'loaded'); assert(info.samples > 100);
      assert.equal(info.misses, 0); assert(info.maxDistance < 1e-7);
      assert(info.contact && info.moved > 0);
      // Bounded solve may report a residual in crowded architecture. Do not
      // turn a sampled surface/contact check into a universal clearance claim.
      assert.equal(info.frozenSkinnedPrimitives, 8);
      assert(info.foundationTriangles > 0);
    } else if (mode === 'missing-registration') {
      assert.equal(info.status, 'fallback');
      assert.equal(info.visible, false);
      assert.equal(info.error, 'Tokyo solid registration empty');
    } else {
      assert.equal(info.status, 'loaded'); assert.equal(info.coast, 'loaded');
      assert(info.misses > 0 || info.maxDistance >= 1e-7,
        'actual posed-surface gate must reject registration of unskinned buffers');
    }
    await page.close();
    writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2));
  }
  report.status = 'PASS';
} catch (e) { report.status = 'FAIL'; report.error = e.stack; throw e; }
finally { writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2)); await browser.close(); }
