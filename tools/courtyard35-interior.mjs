import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const out = resolve(process.argv[2]); mkdirSync(out, { recursive: true });
const hash = value => createHash('sha256').update(value).digest('hex');
const report = { renderer: 'headless SwiftShader; no GPU/FPS claim', viewport: [1600, 900], captures: [] };
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
try {
  for (const mode of ['baseline', 'candidate']) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
    await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
    await page.goto('http://127.0.0.1:5268/courtyard35/ATTRIBUTION.md');
    await page.evaluate(async () => {
      const base = '/src/world/assets/namaqualand_boulder_02/';
      await Promise.all(['namaqualand_boulder_02_2k.gltf', 'namaqualand_boulder_02.bin', ...['diff', 'nor_gl', 'arm'].map(k => `textures/namaqualand_boulder_02_${k}_2k.jpg`)].map(async p => {
        const r = await fetch(base + p); if (!r.ok) throw Error(p); await r.arrayBuffer();
        if (p.endsWith('.jpg')) { const i = new Image(); i.src = base + p; await i.decode(); }
      }));
    });
    await page.goto('http://127.0.0.1:5268/src/assettrial/courtyard35.html?q=high' + (mode === 'baseline' ? '&courtyard=0' : ''), { waitUntil: 'domcontentloaded' });
    await page.waitForFunction('window.__ready', { timeout: 60000 });
    if (mode === 'candidate') await page.waitForFunction('!!__world.map.group.userData.courtyard35Ready');
    await page.evaluate(async mode => {
      __pause(true); await __world.collision.assetsReady;
      if (mode === 'candidate') await __world.map.group.userData.courtyard35Ready;
    }, mode);
    assert.equal(await page.evaluate(() => __world.map.coast.state.status), 'loaded');
    if (mode === 'candidate') assert.equal(await page.evaluate(() => __world.map.group.getObjectByName('courtyard35-sponza').userData.state.status), 'loaded');
    for (const [name, pos, look] of [
      ['ground-atrium', [-425, 20.48810575164825, 400], [-402, 24.48810575164825, 400]],
      ['upper-atrium', [-425, 34.48810575164825, 400], [-405, 23.48810575164825, 400]],
    ]) {
      const state = await page.evaluate(({ pos, look }) => {
        __cam(pos, look);
        const { camera, scene } = __three;
        return { time: __setTime(0), dragon: __dragon.state.position.toArray(),
          camera: [camera.position.toArray(), camera.quaternion.toArray(), camera.fov],
          lights: scene.children.filter(o => o.isLight).map(l => [l.type, l.color.getHexString(), l.intensity, l.position.toArray()]) };
      }, { pos, look });
      const stateSHA256 = hash(JSON.stringify(state));
      if (mode === 'candidate') assert.equal(stateSHA256, report.captures.find(c => c.name === name && c.mode === 'baseline').stateSHA256);
      const path = resolve(out, `${mode}-${name}.png`); await page.screenshot({ path });
      report.captures.push({ mode, name, path, state, stateSHA256, sha256: hash(readFileSync(path)) });
    }
    await page.close();
  }
  report.status = 'PASS';
} catch (e) { report.status = 'FAIL'; report.error = e.stack; throw e; }
finally { writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2)); await browser.close(); }
