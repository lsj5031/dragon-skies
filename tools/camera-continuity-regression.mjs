/** Real fixed-tick game replay. Diagnostic instrumentation never moves the camera. */
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, appendFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { gladeVisibility } from './glade-visibility.mjs';
const root = resolve(import.meta.dirname, '..'), out = resolve(process.argv[2]);
const label = process.argv[3] || 'before';
mkdirSync(out, { recursive: true });
const sha = b => createHash('sha256').update(b).digest('hex');
const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8' }).trim();
const progress = stage => appendFileSync(`${out}/progress.jsonl`, JSON.stringify({ at: new Date().toISOString(), stage }) + '\n');
const report = { label, head: git('rev-parse', 'HEAD'), branch: git('branch', '--show-current'),
  main: git('rev-parse', 'main'), tag1: git('rev-parse', 'refs/tags/1.0'),
  source: Object.fromEntries(git('ls-files', 'src', 'public').split('\n').map(f => [f, sha(readFileSync(`${root}/${f}`))])),
  viewport: { width: 1600, height: 900, deviceScaleFactor: 1 }, steps: [], poses: [], errors: [] };
const archivedRuntime = process.argv.includes('--baseline');
if (archivedRuntime) {
  const before = JSON.parse(readFileSync(`${out}/before.json`));
  report.source = before.source;
  report.executedHead = before.head;
  report.runtime = 'Exact saved Vite response from authorized baseline, not current disk runtime';
}
const save = () => writeFileSync(`${out}/${label}.json`, JSON.stringify(report, null, 2));
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'] });
try {
  const page = await browser.newPage();
  await page.setViewport(report.viewport);
  await page.evaluateOnNewDocument(() => { window.requestAnimationFrame = () => 0; });
  page.on('pageerror', e => report.errors.push(e.message));
  // Record the actual branch candidates without replacing any production decisions.
  await page.setRequestInterception(true);
  page.on('request', async req => {
    if (new URL(req.url()).pathname !== '/src/main.js') return req.continue();
    const original = archivedRuntime ? readFileSync(`${out}/before-served-main.js`, 'utf8')
      : await (await fetch(req.url())).text();
    const instrumented = original.replace('const start = camera.position.clone();',
      'window.__cameraTrace = { mode: cam.mode, tour: tour?.active, candidates: [], start: camera.position.toArray() }; const start = camera.position.clone();')
      .replace('if (camera.position.distanceTo(focus) >= landingDistance - 1e-6 && corners.every(corner => {',
        'window.__cameraTrace.candidates.push({ angle, position: camera.position.toArray() }); if (camera.position.distanceTo(focus) >= landingDistance - 1e-6 && corners.every(corner => {');
    assert.notEqual(instrumented, original);
    report.servedHash = sha(original); report.instrumentedHash = sha(instrumented);
    writeFileSync(`${out}/${label}-served-main.js`, original);
    writeFileSync(`${out}/${label}-instrumented-main.js`, instrumented);
    await req.respond({ status: 200, contentType: 'application/javascript', body: instrumented });
  });
  await page.goto('http://127.0.0.1:5238/?q=high');
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  await page.evaluate(async visibility => {
    await __world.collision.assetsReady;
    window.continuityVisibility = (0, eval)(`(${visibility})`);
    __pause(true); __key('h'); __setTime(11);
    __teleport(120, 70, 400, Math.PI); __key('e');
  }, gladeVisibility.toString());
  const snapshot = async (name, mesh = false) => {
    const row = await page.evaluate(({ name, mesh }) => {
      const { THREE: T, camera, camRig } = __three, d = __dragon.instance, f = d.flight;
      const clipped = camera.position.clone(); __world.collision.clipCamera(f.position, clipped);
      const s = { name, time: __setTime(0), flightTime: f.t, position: f.position.toArray(),
        controls: { ...f.controls }, perched: f.perched, landing: !!f.landing, mode: camRig.mode,
        tour: __world.tour.active, input: { ...f.input }, camera: { position: camera.position.toArray(),
          quaternion: camera.quaternion.toArray(), fov: camera.fov },
        distance: camera.position.distanceTo(f.position), trace: window.__cameraTrace,
        lensCorrection: clipped.distanceTo(camera.position),
        groundClearance: camera.position.y - __ground(camera.position.x, camera.position.z) };
      if (mesh) {
        s.visibility = continuityVisibility();
        const v = [], p = new T.Vector3();
        d.group.traverseVisible(o => {
          const a = o.isMesh && o.geometry?.attributes.position; if (!a) return;
          for (let i = 0; i < a.count; i++) {
            p.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); v.push(p.x, p.y, p.z);
          }
        });
        s.vertices = v;
      }
      return s;
    }, { name, mesh });
    if (mesh) { row.poseHash = sha(JSON.stringify(row.vertices)); delete row.vertices; }
    return row;
  };
  for (const [name, dt] of [['approach-1', 1.5], ['approach-2', 4], ['perch', 14.5], ['rest', 2]]) {
    await page.evaluate(dt => __setTime(__setTime(0) + dt), dt);
    report.poses.push(await snapshot(name, true));
  }
  await page.evaluate(() => __key('e'));
  // Exact original segment targets, including floating-point fixed-tick rounding.
  let index = 0;
  const segment = async (name, target) => {
    while (await page.evaluate(t => __setTime(0) < t, target)) {
      await page.evaluate(() => __setTime(__setTime(0) + 1 / 240));
      const s = await snapshot(name); s.index = index++;
      if (report.steps.length) {
        const prev = report.steps.at(-1);
        s.stepDistance = Math.hypot(...s.camera.position.map((v, i) => v - prev.camera.position[i]));
        const dot = Math.abs(s.camera.quaternion.reduce((a, v, i) => a + v * prev.camera.quaternion[i], 0));
        s.rotationRadians = 2 * Math.acos(Math.min(1, dot));
      }
      report.steps.push(s);
      if ([0, 18, 61, 143, 144, 145, 146, 147, 148, 171, 195, 219, 226, 230, 231, 232, 241, 242, 243].includes(s.index)) {
        Object.assign(s, await snapshot(name, true));
        const png = `${label}-${String(s.index).padStart(3, '0')}.png`;
        await page.screenshot({ path: `${out}/${png}` });
        s.png = png; s.pngHash = sha(readFileSync(`${out}/${png}`));
      }
      if (index % 30 === 0) { save(); progress(`${label}: sequential ${index}`); }
    }
    report.poses.push(await snapshot(name, true));
  };
  for (const [name, dt] of [['takeoff-1', .15], ['takeoff-2', .35], ['takeoff-3', .7]]) {
    const now = await page.evaluate(() => __setTime(0)); await segment(name, now + dt);
  }
  const start = await page.evaluate(() => __setTime(0));
  for (const fraction of [.25, .5, .75, 1]) await segment(`flight-${fraction}`, start + .8 * fraction);
  report.summary = { steps: report.steps.length,
    maxStep: Math.max(...report.steps.map(s => s.stepDistance || 0)),
    maxRotation: Math.max(...report.steps.map(s => s.rotationRadians || 0)) };
  assert.equal(report.steps.length, 244);
  assert(report.poses.find(s => s.name === 'approach-2').distance >= 21.9);
  assert.equal(report.errors.length, 0);
  if (label === 'after') {
    const before = JSON.parse(readFileSync(`${out}/before.json`));
    const archive = JSON.parse(readFileSync(resolve(out, '../glademotion19/dynamic.json')));
    assert.equal(before.summary.maxStep, archive.runs[0].summary.maxCameraStep);
    assert.equal(before.steps[146].trace.tour, false);
    assert.deepEqual(before.steps[145].trace.candidates.at(-1).angle, null);
    assert.deepEqual(before.steps[146].trace.candidates.at(-1).angle, [-Math.PI / 2, .5]);
    for (let i = 0; i < 244; i++) {
      assert.deepEqual(before.steps[i].camera, archive.runs[0].steps[i].camera, `archived camera ${i}`);
      for (const k of ['time', 'flightTime', 'position', 'controls', 'perched', 'landing', 'input', 'tour'])
        assert.deepEqual(report.steps[i][k], before.steps[i][k], `same actual actor ${i}/${k}`);
      assert(report.steps[i].lensCorrection < 1e-5);
      assert(report.steps[i].groundClearance >= .8);
      if (report.steps[i].poseHash && before.steps[i].poseHash)
        assert.equal(report.steps[i].poseHash, before.steps[i].poseHash);
    }
    for (const [f, h] of Object.entries(before.source))
      if (f !== 'src/main.js') assert.equal(report.source[f], h, `unchanged ${f}`);
    for (let i = 0; i < report.poses.length; i++)
      assert.equal(report.poses[i].poseHash, before.poses[i].poseHash);
    assert(before.summary.maxStep > 25 && before.summary.maxRotation > 3);
    // New continuity gate only; this does not replace any visibility threshold.
    assert(report.summary.maxStep < 1, 'less than 1m per actual 120Hz tick in this bounded trace');
    assert(report.summary.maxRotation < .1, 'less than .1 rad per actual tick in this bounded trace');
    report.focusedRegressionPass = true;
  }
  report.replayPass = true;
  console.log(JSON.stringify(report.summary));
} finally {
  save(); await browser.close(); progress(`${label}: owned browser stopped`);
}
