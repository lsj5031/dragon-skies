import puppeteer from 'puppeteer-core';
import { mkdirSync, writeFileSync, appendFileSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'] });
const watchdog = setTimeout(() => { void browser.close(); process.exitCode = 1; }, 480000);
const report = [];
try {
  for (const [mode, aa] of [['hash', ''], ['coverage', '&jacarandaAA=coverage'], ['opaque', '&jacarandaAA=coverage&jacarandaComposite=opaque-context']]) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
    await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
    await page.goto(`http://127.0.0.1:5228/?q=high&vegetation=mature&canopy=jacaranda&jacarandaLOD=author-material${aa}`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction('window.__ready', { timeout: 90000, polling: 100 });
    const data = await page.evaluate(async () => {
      __pause(true); await __world.collision.assetsReady; await __world.map.group.userData.vegetationReady;
      __setTime(4.5); __teleport(42, __ground(42, 614) + 12, 614, Math.PI);
      __cam([13, 29, 632], [26, 18.97741248135747, 588]);
      const { renderer, scene, camera } = __three, gl = renderer.getContext();
      const inspect = async () => {
        renderer.render(scene, camera);
        const pixels = new Uint8Array(1600 * 900 * 4);
        gl.readPixels(0, 0, 1600, 900, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        const histogram = Array(256).fill(0), examples = [];
        for (let i = 0; i < pixels.length; i += 4) {
          histogram[pixels[i + 3]]++;
          if (pixels[i + 3] > 0 && pixels[i + 3] < 255 && examples.length < 12) examples.push({ x: i / 4 % 1600, y: 899 - Math.floor(i / 4 / 1600), rgba: Array.from(pixels.slice(i, i + 4)) });
        }
        const digest = await crypto.subtle.digest('SHA-256', pixels);
        const rgb = new Uint8Array(1600 * 900 * 3);
        for (let p = 0, q = 0; p < pixels.length; p += 4) {
          rgb[q++] = pixels[p]; rgb[q++] = pixels[p + 1]; rgb[q++] = pixels[p + 2];
        }
        const rgbDigest = await crypto.subtle.digest('SHA-256', rgb);
        return { clearAlpha: renderer.getClearAlpha(), histogram, examples,
          rgbSHA256: Array.from(new Uint8Array(rgbDigest), x => x.toString(16).padStart(2, '0')).join(''),
          rgbaSHA256: Array.from(new Uint8Array(digest), x => x.toString(16).padStart(2, '0')).join('') };
      };
      const initial = await inspect();
      let explicitOne;
      try { renderer.setClearAlpha(1); explicitOne = await inspect(); }
      finally { renderer.setClearAlpha(initial.clearAlpha); }
      return { background: scene.background, attributes: gl.getContextAttributes(), initial, explicitOne,
        css: { body: getComputedStyle(document.body).backgroundColor, canvas: getComputedStyle(renderer.domElement).backgroundColor }, error: gl.getError() };
    });
    assert.equal(data.attributes.alpha, mode !== 'opaque');
    assert.equal(data.initial.clearAlpha, 1);
    assert.equal(data.initial.rgbaSHA256, data.explicitOne.rgbaSHA256, 'Clear alpha 1 is a no-op');
    assert.equal(data.error, 0);
    if (mode === 'coverage') assert(data.initial.histogram.slice(1, 255).reduce((a, b) => a + b, 0) > 0);
    else assert.equal(data.initial.histogram[255], 1600 * 900);
    await page.screenshot({ path: resolve(out, `${mode}-whole.png`) });
    report.push({ mode, ...data });
    if (mode === 'opaque') {
      const disposal = await page.evaluate(() => {
        const { renderer, scene } = __three;
        const materials = new Set();
        scene.traverse(o => { for (const m of [o.material].flat().filter(Boolean)) materials.add(m); });
        // Renderer.dispose alone does not own scene material programs in r180.
        // Release their owners first, then exercise renderer cleanup twice.
        for (const material of materials) material.dispose();
        renderer.dispose(); renderer.dispose();
        const programs = renderer.info.programs.length;
        renderer.forceContextLoss();
        return { programs, contextLost: renderer.getContext().isContextLost() };
      });
      assert.equal(disposal.programs, 0); assert(disposal.contextLost);
      report.at(-1).rendererDisposal = disposal;
      // Immutable context attributes are reset by document navigation, not a fake setter.
      await page.goto('http://127.0.0.1:5228/?q=high&vegetation=mature&canopy=jacaranda&jacarandaLOD=author-material', { waitUntil: 'domcontentloaded' });
      await page.waitForFunction('window.__ready', { timeout: 90000, polling: 100 });
      const restored = await page.evaluate(() => ({ attributes: __three.renderer.getContext().getContextAttributes(), clearAlpha: __three.renderer.getClearAlpha() }));
      assert.equal(restored.attributes.alpha, true); assert.equal(restored.clearAlpha, 1);
      report.at(-1).defaultRestoredOnNavigation = restored;
    }
    writeFileSync(resolve(out, 'inspection.json'), JSON.stringify(report, null, 2) + '\n');
    appendFileSync(resolve(out, '../progress.jsonl'), JSON.stringify({ utc: new Date().toISOString(), stage: `inspected-${mode}` }) + '\n');
    await page.close();
  }
  assert.equal(report[1].initial.rgbSHA256, report[2].initial.rgbSHA256,
    'Coverage shading RGB must be identical across compositor contexts');
  assert.notEqual(report[1].initial.rgbaSHA256, report[2].initial.rgbaSHA256);
} finally { clearTimeout(watchdog); await browser.close(); }
console.log(JSON.stringify(report));
