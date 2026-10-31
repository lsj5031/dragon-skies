/** Actual normal-camera landing/flight evidence. No capture-camera overrides. */
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { probeCameraCorridors } from './camera-corridor-probe.mjs';
import { gladeVisibility } from './glade-visibility.mjs';

const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const root = resolve(import.meta.dirname, '..');
const hash = x => createHash('sha256').update(x).digest('hex');
const files = execFileSync('git', ['-C', root, 'ls-files', 'src', 'public', 'tools/artpass.mjs', 'tools/foldtest.mjs'], { encoding: 'utf8' }).trim().split('\n');
const report = { head: execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  source: Object.fromEntries(files.map(f => [f, hash(readFileSync(`${root}/${f}`))])), rows: [], errors: [],
  viewport: { width: 1600, height: 900, deviceScaleFactor: 1 } };
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'],
});
try {
  const page = await browser.newPage();
  await page.setViewport(report.viewport);
  // Start before any uncontrolled RAF physics, identical before and after.
  await page.evaluateOnNewDocument(() => { window.requestAnimationFrame = () => 0; });
  page.on('pageerror', e => report.errors.push(e.message));
  page.on('response', async r => {
    if (new URL(r.url()).pathname === '/src/main.js') {
      const source = await r.text();
      writeFileSync(`${out}/served-main.js`, source);
      report.servedMainHash = hash(source);
    }
  });
  await page.goto(`http://127.0.0.1:${process.env.PORT || '5218'}/?q=high${process.argv.includes('--glade') ? '&glade=trial' : ''}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 120000 });
  await page.evaluate(() => { __pause(true); __key('h'); __setTime(11); __teleport(120, 70, 400, Math.PI); __key('e'); });
  const capture = async (name, dt) => {
    const flightSweep = [];
    if (name === 'flight' && (process.argv.includes('--swept-flight') || process.argv.includes('--flight-frames'))) {
      const start = await page.evaluate(() => ({
        time: __setTime(0), offset: __three.camera.position.clone().sub(__dragon.instance.flight.position).toArray(),
        position: __three.camera.position.toArray(),
      }));
      let previous = Array.from({ length: 5 }, () => start.position);
      for (const fraction of [.25, .5, .75, 1]) {
        const time = await page.evaluate(t => __setTime(t), start.time + dt * fraction);
        const probe = process.argv.includes('--swept-flight')
          ? await page.evaluate(probeCameraCorridors, { fraction, startOffset: start.offset, previous }) : {};
        const actual = process.argv.includes('--glade-metrics') ? await page.evaluate(gladeVisibility) : {};
        const png = `flight-${Math.round(fraction * 100).toString().padStart(3, '0')}.png`;
        await page.screenshot({ path: `${out}/${png}` });
        flightSweep.push({ time, fraction, png, pngHash: hash(readFileSync(`${out}/${png}`)), ...probe, ...actual });
        if (probe.nodes) previous = probe.nodes.slice(1).map(n => n.position);
      }
      dt = 0; // The same final target was already reached, never advance twice.
    }
    const row = await page.evaluate(({ name, dt }) => {
      __setTime(__setTime(0) + dt);
      const { THREE: T, camera, scene, renderer, camRig } = __three;
      const d = __dragon.instance, f = d.flight, p = new T.Vector3();
      d.group.updateMatrixWorld(true); camera.updateMatrixWorld(true);
      const vertices = [], crowns = [], wingSurface = [];
      const ndc = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity, behind: 0 };
      d.group.traverseVisible(o => {
        if (!o.isMesh || !o.geometry?.attributes.position) return;
        const a = o.geometry.attributes.position;
        for (let i = 0; i < a.count; i++) {
          p.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld);
          vertices.push(p.x, p.y, p.z);
          if ((o.name === 'horns' || o.name === 'crest') && i % 20 === 0) crowns.push(p.clone());
          if (o.name.startsWith('membrane') && i % 23 === 0) wingSurface.push(p.clone());
          p.project(camera);
          ndc.minX = Math.min(ndc.minX, p.x); ndc.maxX = Math.max(ndc.maxX, p.x);
          ndc.minY = Math.min(ndc.minY, p.y); ndc.maxY = Math.max(ndc.maxY, p.y);
          if (p.z < -1 || p.z > 1) ndc.behind++;
        }
      });
      const world = [__world.map.group, __world.marks.group, __world.rocks.mesh].filter(Boolean);
      const ray = new T.Raycaster(), visibility = { crownSamples: crowns.length, worldBlocked: 0, selfBlocked: 0 };
      for (const point of crowns) {
        const length = camera.position.distanceTo(point);
        ray.set(camera.position, point.clone().sub(camera.position).normalize()); ray.far = length - .02;
        if (ray.intersectObjects(world, true).length) visibility.worldBlocked++;
        if (ray.intersectObject(d.group, true).length) visibility.selfBlocked++;
      }
      visibility.wingSamples = wingSurface.length;
      visibility.wingWorldBlocked = 0;
      for (const point of wingSurface) {
        ray.set(camera.position, point.clone().sub(camera.position).normalize());
        ray.far = camera.position.distanceTo(point) - .02;
        if (ray.intersectObjects(world, true).length) visibility.wingWorldBlocked++;
      }
      ray.set(camera.position, f.position.clone().sub(camera.position).normalize());
      ray.far = camera.position.distanceTo(f.position) - .02;
      const worldRay = ray.intersectObjects(world, true);
      // Reapply the real collision lens constraint to a copy, not to the capture.
      const clipped = camera.position.clone(); __world.collision.clipCamera(f.position, clipped);
      renderer.render(scene, camera);
      return { name, time: __setTime(0), flightTime: f.t, vertices, ndc, visibility,
        position: f.position.toArray(), controls: { ...f.controls }, perched: f.perched, landing: !!f.landing,
        mode: camRig.mode, distance: camera.position.distanceTo(f.position),
        rootNdc: f.position.clone().project(camera).toArray(),
        camera: { position: camera.position.toArray(), quaternion: camera.quaternion.toArray(), fov: camera.fov },
        lensCorrection: clipped.distanceTo(camera.position), worldRayHits: worldRay.length,
        cameraGroundClearance: camera.position.y - __ground(camera.position.x, camera.position.z) };
    }, { name, dt });
    row.poseHash = hash(JSON.stringify(row.vertices)); delete row.vertices;
    if (flightSweep.length) row.flightSweep = flightSweep;
    if (process.argv.includes('--corridors')) row.corridors = await page.evaluate(probeCameraCorridors, name);
    await page.screenshot({ path: `${out}/${name}.png` });
    row.pngHash = hash(readFileSync(`${out}/${name}.png`));
    report.rows.push(row); writeFileSync(`${out}/trace.json`, JSON.stringify(report, null, 2));
    console.log(name, JSON.stringify({ distance: row.distance, ndc: row.ndc, clearance: row.cameraGroundClearance }));
  };
  for (const [name, dt] of [['approach-1', 1.5], ['approach-2', 4], ['perch', 14.5], ['rest', 2]]) await capture(name, dt);
  await page.evaluate(() => __key('e'));
  for (const [name, dt] of [['takeoff-1', .15], ['takeoff-2', .35], ['takeoff-3', .7], ['flight', .8]]) await capture(name, dt);
  await page.evaluate(() => { __teleport(60, 145, 820, Math.PI); __key('a'); });
  for (let i = 0; i < 4; i++) await capture(`coast-turn-${i}`, .8);
  const a = report.rows.find(r => r.name === 'approach-2');
  assert(a.distance >= 21.9, 'existing landing lens >=21.9m');
  assert(a.rootNdc.slice(0, 2).every(v => Math.abs(v) < .6), 'existing landing aim gate');
  assert(report.rows.find(r => r.name === 'perch').perched, 'real perch');
  assert(report.rows.every(r => r.mode === 'cinematic'), 'only normal production camera');
  assert(report.rows.every(r => !r.ndc.behind && Math.max(...Object.values(r.ndc).slice(0, 4).map(Math.abs)) <= .9), 'actual whole-mesh framing');
  assert(report.rows.every(r => r.lensCorrection < 1e-5 && r.cameraGroundClearance >= .8), 'real collision lens clearance');
  assert(report.rows.every(r => !r.worldRayHits && !r.visibility.worldBlocked), 'world does not hide the body or sampled crown');
  assert(report.rows.every(r => !r.visibility.wingWorldBlocked), 'sampled actual membrane surfaces stay visible through scenery');
  assert.equal(report.errors.length, 0);
  report.pass = true;
} finally {
  writeFileSync(`${out}/trace.json`, JSON.stringify(report, null, 2));
  await browser.close();
}
