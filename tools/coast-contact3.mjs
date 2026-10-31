import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const out = resolve(process.argv[2]), mode = process.argv[3] ?? 'after';
const origin = process.env.ORIGIN ?? 'http://[::1]:5197';
mkdirSync(out, { recursive: true });
const report = { mode, origin, captures: [], errors: [], warnings: [], remote: [], failures: [] };
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal'], protocolTimeout: 120000,
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { window.requestAnimationFrame = () => 0; });
  page.on('pageerror', e => report.errors.push(e.message));
  page.on('console', m => { if (['error', 'warn'].includes(m.type())) report.warnings.push(m.text()); });
  page.on('request', r => { if (/^https?:/.test(r.url()) && !r.url().startsWith(origin)) report.remote.push(r.url()); });
  await page.goto(`${origin}/?q=high`, { waitUntil: 'networkidle0' });
  await page.waitForFunction('window.__ready', { polling: 100 });
  await page.evaluate(async () => {
    __pause(true); await __world.collision.assetsReady; await window.__renderingReadyPromise;
    __setTime(4.5); __pause(true); __teleport(65, 37, 637, Math.PI);
  });
  const cameras = [
    ['near', [101, 29, 632], [60, 16, 588]],
    ['far', [250, 150, 900], [60, 18, 580]],
    ['backlit', [-80, 48, 500], [60, 17, 580]],
    ['subject', [95, 48, 682], [63, 32, 620]],
    ['sun-backlit', [200, 47, 513], [60, 17, 588]],
  ];
  for (const [view, position, target] of cameras.filter(c => !mode.endsWith('-sun') || c[0] === 'sun-backlit')) {
    const meta = await page.evaluate(({ position, target }) => {
      __cam(position, target);
      const { scene, camera, renderer } = __three;
      const objects = [];
      scene.traverse(o => { if (o.isMesh) objects.push({ name: o.name, visible: o.visible, count: o.count ?? 1,
        matrix: o.matrixWorld.toArray(), vertices: o.geometry.attributes.position.count, indices: o.geometry.index?.count ?? 0 }); });
      return { time: __setTime(0), dragon: __dragon.state.position.toArray(),
        camera: { position: camera.position.toArray(), quaternion: camera.quaternion.toArray(), fov: camera.fov },
        lights: scene.children.filter(o => o.isLight).map(o => ({ type: o.type, color: o.color.getHexString(), intensity: o.intensity, position: o.position.toArray() })),
        objects, coast: __world.map.coast.state, collisionTriangles: __world.collision.triCount,
        memory: { ...renderer.info.memory }, render: { ...renderer.info.render },
        shaderFailures: renderer.info.programs.filter(p => p.diagnostics?.runnable === false).length };
    }, { position, target });
    const path = resolve(out, `${mode}-${view}.png`);
    await page.screenshot({ path });
    report.captures.push({ view, path, sha256: createHash('sha256').update(readFileSync(path)).digest('hex'), meta });
    assert.equal(meta.shaderFailures, 0);
    assert.equal(meta.coast.status, 'loaded');
    if (mode.startsWith('after')) {
      const before = JSON.parse(readFileSync(resolve(out, `${mode.replace('after', 'before')}.json`))).captures.find(c => c.view === view).meta;
      for (const key of ['time', 'dragon', 'camera', 'lights', 'objects', 'collisionTriangles'])
        assert.deepEqual(meta[key], before[key], `unchanged ${key}: ${view}`);
    }
  }
  if (!mode.startsWith('before')) {
    report.disposal = await page.evaluate(() => {
      const coast = __world.map.coast, resources = new Set(); let events = 0;
      coast.group.traverse(o => { for (const r of [o.geometry, o.material, ...Object.values(o.material ?? {}).filter(v => v?.isTexture)].filter(Boolean)) resources.add(r); });
      const contact = coast.group.userData.contactTexture;
      if (contact) resources.add(contact);
      for (const r of resources) r.addEventListener('dispose', () => events++);
      coast.dispose();
      return { resources: resources.size, events };
    });
    assert.equal(report.disposal.resources, report.disposal.events);
    await page.setRequestInterception(true);
    page.on('request', r => r.url().includes('namaqualand_boulder_02.bin') ? r.abort() : r.continue());
    await page.reload({ waitUntil: 'networkidle0' });
    await page.waitForFunction('window.__ready', { polling: 100 });
    report.fallback = await page.evaluate(async () => {
      await __world.collision.assetsReady;
      return { state: __world.map.coast.state, visible: __world.map.coast.group.visible };
    });
    assert.equal(report.fallback.state.status, 'fallback'); assert(report.fallback.visible);
  }
  assert.deepEqual(report.errors, []); assert.deepEqual(report.remote, []);
  console.log(JSON.stringify({ mode, captures: report.captures.length, disposal: report.disposal, fallback: report.fallback, errors: report.errors }));
} catch (error) {
  report.failures.push(error.stack); console.error(error); process.exitCode = 1;
} finally {
  writeFileSync(resolve(out, `${mode}.json`), JSON.stringify(report, null, 2));
  await browser.close();
}
