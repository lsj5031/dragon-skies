/** Read-only camera telemetry around actual production updates, headless5218. */
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';

const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'],
});
const report = { errors: [], timing: 'synchronous CPU wall time of production updateCamera only; not GPU, RAF or display FPS' };
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  page.on('pageerror', e => report.errors.push(e.message));
  await page.setRequestInterception(true);
  page.on('request', async req => {
    if (new URL(req.url()).pathname !== '/src/main.js') return req.continue();
    const source = await (await fetch(req.url())).text();
    report.productionTransportHash = createHash('sha256').update(source).digest('hex');
    // Wrap, never replace, the production camera. Survey work is outside timing.
    const instrumentation = `
const observedCameraUpdate = updateCamera;
window.__cameraSurvey = [];
updateCamera = function(dt, subject) {
  const begin = performance.now();
  const value = observedCameraUpdate(dt, subject);
  const cpuMs = performance.now() - begin;
  if (subject && camRig.mode === 'cinematic') {
    const bounds = new THREE.Box3().setFromObject(subject.instance.group, true);
    let ndc = 0, behind = 0;
    camera.updateMatrixWorld(true);
    for (const x of [bounds.min.x,bounds.max.x])
      for (const y of [bounds.min.y,bounds.max.y])
        for (const z of [bounds.min.z,bounds.max.z]) {
          const p = new THREE.Vector3(x,y,z).project(camera);
          ndc = Math.max(ndc,Math.abs(p.x),Math.abs(p.y));
          if(p.z < -1 || p.z > 1) behind++;
        }
    __cameraSurvey.push({cpuMs,ndc,behind,landing:!!subject.instance.flight.landing,
      distance:camera.position.distanceTo(subject.state.position),
      camera:camera.position.toArray(),root:subject.state.position.toArray()});
  }
  return value;
};`;
    writeFileSync(`${out}/instrumentation.js`, instrumentation);
    await req.respond({ status: 200, contentType: 'application/javascript', body: source + instrumentation });
  });
  await page.goto(`http://127.0.0.1:${process.env.PORT || '5218'}/?q=high`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 120000 });
  await page.evaluate(() => {
    __pause(true); __key('h'); __setTime(11); __teleport(120, 70, 400, Math.PI);
    __cameraSurvey.length = 0; __key('e'); __setTime(__setTime(0) + 22);
    __key('e'); __setTime(__setTime(0) + 2);
    __teleport(60, 145, 820, Math.PI); __key('a'); __setTime(__setTime(0) + 3.2); __key('a', false);
  });
  report.samples = await page.evaluate(() => __cameraSurvey);
  report.semantics = await page.evaluate(() => {
    __key('h'); const head = __three.camRig.mode; __setTime(__setTime(0) + .1);
    __key('h'); const returned = __three.camRig.mode;
    __key('c'); const orbit = __three.camRig.mode; __setTime(__setTime(0) + .1);
    __key('c'); const cinematic = __three.camRig.mode;
    return { head, returned, orbit, cinematic };
  });
  const times = report.samples.map(r => r.cpuMs).sort((a, b) => a - b);
  report.cpu = { samples: times.length, meanMs: times.reduce((a, b) => a + b, 0) / times.length,
    p95Ms: times[Math.floor(times.length * .95)], maxMs: times.at(-1) };
  report.maxDistance = Math.max(...report.samples.map(r => r.distance));
  report.maxNdc = Math.max(...report.samples.map(r => r.ndc));
  assert(report.samples.every(r => !r.behind && r.ndc <= .900001), 'dense complete-box framing');
  assert(report.samples.filter(r => r.landing).every(r => r.distance >= 21.9), 'dense unchanged landing clearance');
  assert.deepEqual(report.semantics, { head: 'head', returned: 'cinematic', orbit: 'orbit', cinematic: 'cinematic' });
  assert.equal(report.errors.length, 0);
  report.pass = true;
  console.log(JSON.stringify({ ...report, samples: report.samples.length }));
} finally {
  writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 2));
  await browser.close();
}
