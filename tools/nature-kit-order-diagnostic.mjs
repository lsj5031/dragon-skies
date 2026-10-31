import puppeteer from 'puppeteer-core';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const prior = '/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/';
const originals = [
  'A/kit23/verified/evidence/candidate-whole.png',
  'parent-0338/kit/candidate-whole.png',
].map(p => `data:image/png;base64,${readFileSync(prior + p).toString('base64')}`);
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  await page.goto('http://127.0.0.1:5245/?q=high&sceneAsset=nature-kit', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  const report = await page.evaluate(async originals => {
    __pause(true);
    await __world.collision.assetsReady;
    await __world.map.group.userData.natureKitReady;
    await window.__renderingReadyPromise;
    __setTime(4.5); __pause(true);
    __teleport(-380, __ground(-380, 480) + 17, 512, Math.PI);
    __cam([-415, 35, 530], [-380, 8, 480]);
    const { renderer, scene, camera } = __three;
    const group = __world.map.group.getObjectByName('nature-kit-trial'), meshes = [];
    group.traverse(o => { if (o.isMesh) meshes.push(o); });
    const canvas = document.createElement('canvas');
    canvas.width = 1600; canvas.height = 900;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const samples = [[767,406], [797,437], [790,448], [842,448], [873,470]];
    const pixels = () => {
      renderer.render(scene, camera);
      ctx.drawImage(renderer.domElement, 0, 0);
      const data = ctx.getImageData(0, 0, 1600, 900).data;
      return samples.map(([x,y]) => [...data.slice((y*1600+x)*4, (y*1600+x)*4+3)]);
    };
    const results = { default: pixels(), materialDrawOrder: meshes.map(o =>
      ({ name: o.name, material: o.material.name, materialId: o.material.id, objectId: o.id })) };
    // Controlled perturbation only in this diagnostic page. No production
    // order, source bytes, transforms, materials or geometry are changed.
    meshes.forEach((o, i) => { o.renderOrder = i + 1; });
    results.forward = pixels();
    meshes.forEach((o, i) => { o.renderOrder = meshes.length - i; });
    results.reverse = pixels();
    results.originals = [];
    for (const uri of originals) {
      const image = new Image(); image.src = uri; await image.decode();
      ctx.drawImage(image, 0, 0);
      const data = ctx.getImageData(0, 0, 1600, 900).data;
      results.originals.push(samples.map(([x,y]) => [...data.slice((y*1600+x)*4, (y*1600+x)*4+3)]));
    }
    meshes.forEach(o => { o.renderOrder = 0; });
    results.restored = pixels();
    results.samples = samples;
    results.coast = __world.map.coast.state.status;
    results.environment = structuredClone(window.__cc0EnvStatus);
    return results;
  }, originals);
  assert.deepEqual(report.default, report.restored);
  report.forwardReverseDiffer = JSON.stringify(report.forward) !== JSON.stringify(report.reverse);
  report.reproducesBothOriginals = report.originals.every(original =>
    [report.forward, report.reverse].some(order => JSON.stringify(order) === JSON.stringify(original)));
  assert(report.reproducesBothOriginals, 'controlled order reproduces both historical five-pixel sample vectors');
  report.interpretation = report.forwardReverseDiffer
    ? 'Tree-edge samples depend on opaque draw ordering with unchanged source geometry/materials. Historical exact parity remains FAIL.'
    : 'Draw-order perturbation did not explain selected historical samples. Historical exact parity remains FAIL; root cause unresolved.';
  writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(report.interpretation);
} finally { await browser.close(); }
