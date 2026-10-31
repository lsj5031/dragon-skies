/** Evidence only: sequential actual 120 Hz game steps, no alternate lens/scene. */
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { gladeVisibility } from './glade-visibility.mjs';

const root = resolve(import.meta.dirname, '..'), out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const sha = x => createHash('sha256').update(x).digest('hex');
const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8' }).trim();
const base = '2f51f78ad63c763f21032401c908130fcb821c6e';
execFileSync('git', ['-C', root, 'merge-base', '--is-ancestor', base, 'HEAD']);
assert.equal(git('diff', base, '--', 'src', 'public', 'package.json', 'package-lock.json',
  'tools/glade-visibility.mjs', 'tools/landing-camera-regression.mjs'), '',
  'exact authorized runtime and maintained fixture must remain unchanged');
assert.equal(git('branch', '--show-current'), 'cg/glademotion19-20261101');
const progress = stage => appendFileSync(`${out}/progress.jsonl`, JSON.stringify({ at: new Date().toISOString(), stage }) + '\n');
const report = { base, head: git('rev-parse', 'HEAD'), root, branch: git('branch', '--show-current'), main: git('rev-parse', 'main'),
  tag1: git('rev-parse', 'refs/tags/1.0'), viewport: { width: 1600, height: 900, deviceScaleFactor: 1 },
  meaning: 'Bounded dynamic visibility review, never CG acceptance', runs: [], errors: [] };
const files = [...git('ls-files', 'src', 'public').split('\n'),
  'tools/glade-dynamic-review.mjs', 'tools/glade-visibility.mjs', 'tools/landing-camera-regression.mjs'];
report.source = Object.fromEntries(files.map(f => [f, sha(readFileSync(`${root}/${f}`))]));
writeFileSync(`${out}/source-provenance.json`, JSON.stringify(report, null, 2));
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'],
});
const save = () => writeFileSync(`${out}/dynamic.json`, JSON.stringify(report, null, 2));
try {
  const page = await browser.newPage();
  await page.setViewport(report.viewport);
  await page.evaluateOnNewDocument(() => { window.requestAnimationFrame = () => 0; });
  page.on('pageerror', e => report.errors.push(e.message));
  // Load and drive the original maintained fixture. __setTime calls the real
  // step/dragon/controller/collision/cinematic-camera path, not interpolation.
  const load = async variant => {
    await page.goto(`http://127.0.0.1:5236/?q=high${variant ? '&glade=trial' : ''}`);
    await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
    await page.evaluate(async visibility => {
      await __world.collision.assetsReady;
      window.reviewVisibility = (0, eval)(`(${visibility})`);
      __pause(true); __key('h'); __setTime(11);
      __teleport(120, 70, 400, Math.PI); __key('e');
    }, gladeVisibility.toString());
  };
  const snapshot = async (name, mesh = false) => {
    const s = await page.evaluate(({ name, mesh }) => {
      const { THREE: T, camera, camRig } = __three, d = __dragon.instance, f = d.flight;
      const clipped = camera.position.clone(); __world.collision.clipCamera(f.position, clipped);
      const previous = window.reviewPrevious, p = camera.position.toArray();
      const stepDistance = previous ? Math.hypot(...p.map((v, i) => v - previous.position[i])) : null;
      const quaternionDot = previous ? Math.abs(camera.quaternion.dot(new T.Quaternion().fromArray(previous.quaternion))) : 1;
      const swept = camera.position.clone();
      if (previous) __world.collision.clipCamera(new T.Vector3(...previous.position), swept);
      const s = { name, time: __setTime(0), flightTime: f.t, controls: { ...f.controls },
        perched: f.perched, landing: !!f.landing, mode: camRig.mode, ...reviewVisibility(),
        distance: camera.position.distanceTo(f.position), lensCorrection: clipped.distanceTo(camera.position),
        cameraGroundClearance: camera.position.y - __ground(camera.position.x, camera.position.z),
        continuity: { stepDistance, rotationRadians: 2 * Math.acos(Math.min(1, quaternionDot)),
          lensSweepCorrection: previous ? swept.distanceTo(camera.position) : null } };
      window.reviewPrevious = s.camera;
      if (mesh) {
        const v = [], point = new T.Vector3();
        d.group.traverseVisible(o => {
          const a = o.isMesh && o.geometry?.attributes.position; if (!a) return;
          for (let i = 0; i < a.count; i++) {
            point.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); v.push(point.x, point.y, point.z);
          }
        });
        s.vertices = v;
      }
      return s;
    }, { name, mesh });
    if (mesh) { s.poseHash = sha(JSON.stringify(s.vertices)); delete s.vertices; }
    return s;
  };
  const setup = async run => {
    for (const [name, dt] of [['approach-1', 1.5], ['approach-2', 4], ['perch', 14.5], ['rest', 2]]) {
      await page.evaluate(dt => __setTime(__setTime(0) + dt), dt);
      run.poses.push(await snapshot(name, true));
    }
    await page.evaluate(() => { __key('e'); delete window.reviewPrevious; });
  };
  for (const variant of [false, true]) {
    const run = { name: variant ? 'trial' : 'original', poses: [], steps: [], endpoints: [] };
    report.runs.push(run); await load(variant); await setup(run);
    let index = 0;
    const segment = async (name, target) => {
      while (await page.evaluate(t => __setTime(0) < t, target)) {
        // Half a fixed tick requests exactly one real fixed step even with
        // floating point accumulation. No skipped or frozen actor poses.
        await page.evaluate(() => __setTime(__setTime(0) + 1 / 240));
        const s = await snapshot(name); s.index = index++; run.steps.push(s);
        if (index % 30 === 0) { save(); progress(`${run.name}: sequential step ${index}`); }
      }
      const s = await snapshot(name, true);
      run.endpoints.push({ index: index - 1, ...s });
      if (!name.startsWith('flight-')) run.poses.push(s);
    };
    for (const [name, dt] of [['takeoff-1', .15], ['takeoff-2', .35], ['takeoff-3', .7]]) {
      const now = await page.evaluate(() => __setTime(0)); await segment(name, now + dt);
    }
    const start = await page.evaluate(() => __setTime(0));
    for (const fraction of [.25, .5, .75, 1])
      await segment(fraction === 1 ? 'flight' : `flight-${fraction * 100}`, start + .8 * fraction);
    await page.evaluate(() => { __teleport(60, 145, 820, Math.PI); __key('a'); });
    for (let i = 0; i < 4; i++) {
      await page.evaluate(() => __setTime(__setTime(0) + .8));
      run.poses.push(await snapshot(`coast-turn-${i}`, true));
    }
    save(); progress(`${run.name}: dense replay complete (${index} steps)`);
  }
  // Choose witnesses from the measured original trace, not an angle search.
  const original = report.runs[0], trial = report.runs[1];
  const maximum = key => original.steps.reduce((a, b) => key(b) > key(a) ? b : a).index;
  const transitions = original.steps.filter((s, i, a) => i &&
    !!s.visibility.wingWorldBlocked !== !!a[i - 1].visibility.wingWorldBlocked).map(s => s.index);
  const indices = new Set([0, ...original.endpoints.map(s => s.index),
    maximum(s => s.visibility.wingWorldBlocked), maximum(s => s.continuity.stepDistance ?? 0)]);
  for (const i of transitions) if (indices.size < 10) indices.add(i);
  for (const i of [30, 60, 90, 120, 150, 180, 210]) if (indices.size < 10) indices.add(i);
  const selected = [...indices].sort((a, b) => a - b).slice(0, 10);
  report.selectedIndices = selected;
  for (const run of report.runs) {
    run.pngs = []; await load(run.name === 'trial'); await setup({ poses: [] });
    for (let i = 0; i <= selected.at(-1); i++) {
      await page.evaluate(() => __setTime(__setTime(0) + 1 / 240));
      const predecessor = run.name === 'original' && i === 145;
      if (!selected.includes(i) && !predecessor) continue;
      const s = await snapshot('witness', true), expected = run.steps[i];
      for (const k of ['time', 'position', 'controls', 'camera'])
        assert.deepEqual(s[k], expected[k], `sequential screenshot replay ${run.name}/${i}/${k}`);
      const png = predecessor ? 'original-145-prejump.png' : `${run.name}-${String(i).padStart(3, '0')}.png`;
      await page.screenshot({ path: `${out}/${png}` });
      const sha256 = sha(readFileSync(`${out}/${png}`));
      if (predecessor) writeFileSync(`${out}/continuity-predecessor.json`, JSON.stringify({
        index: i, png, sha256, time: s.time, position: s.position, controls: s.controls, camera: s.camera,
      }, null, 2));
      if (selected.includes(i)) run.pngs.push({ index: i, png, sha256, ...s });
    }
    save(); progress(`${run.name}: ordered PNG witnesses complete`);
  }
  assert.equal(report.errors.length, 0);
  assert(original.steps.length >= 120); assert.equal(trial.steps.length, original.steps.length);
  for (let i = 0; i < original.steps.length; i++) {
    for (const k of ['time', 'flightTime', 'position', 'controls', 'perched', 'landing'])
      assert.deepEqual(trial.steps[i][k], original.steps[i][k], `same actual actor trace ${i}/${k}`);
    if (i) assert(Math.abs(original.steps[i].time - original.steps[i - 1].time - 1 / 120) < 1e-10);
  }
  for (const run of report.runs) {
    assert.equal(run.poses.length, 12);
    assert(run.poses[1].distance >= 21.9, 'unchanged landing gate');
    for (const s of run.steps) {
      assert.equal(s.visibility.wingSamples, 124); assert.equal(s.visibility.crownSamples, 284);
      assert.equal(s.mode, 'cinematic');
    }
    run.summary = {
      steps: run.steps.length,
      membraneBlockedSteps: run.steps.filter(s => s.visibility.wingWorldBlocked).length,
      crownBlockedSteps: run.steps.filter(s => s.visibility.worldBlocked).length,
      maxMembraneBlocked: Math.max(...run.steps.map(s => s.visibility.wingWorldBlocked)),
      maxCrownBlocked: Math.max(...run.steps.map(s => s.visibility.worldBlocked)),
      maxCameraStep: Math.max(...run.steps.map(s => s.continuity.stepDistance ?? 0)),
      maxRotationRadians: Math.max(...run.steps.map(s => s.continuity.rotationRadians)),
      maxLensCorrection: Math.max(...run.steps.map(s => s.lensCorrection)),
      maxLensSweepCorrection: Math.max(...run.steps.map(s => s.continuity.lensSweepCorrection ?? 0)),
      minimumGroundClearance: Math.min(...run.steps.map(s => s.cameraGroundClearance)),
      visibilityPass: run.steps.every(s => !s.visibility.wingWorldBlocked && !s.visibility.worldBlocked),
      lensPass: run.steps.every(s => s.lensCorrection < 1e-5 && s.cameraGroundClearance >= .8),
    };
  }
  assert.equal(original.poses.find(s => s.name === 'flight').visibility.wingWorldBlocked, 29);
  assert.deepEqual(original.endpoints.slice(-4).map(s => s.visibility.wingWorldBlocked), [0, 0, 48, 29]);
  assert.deepEqual(trial.endpoints.slice(-4).map(s => s.visibility.wingWorldBlocked), [0, 0, 0, 0]);
  // Archived exact fixture remains a separate, unchanged evidence gate.
  const archive = resolve(out, '../glade18');
  for (const run of report.runs) {
    const old = JSON.parse(readFileSync(`${archive}/${run.name === 'trial' ? 'trial' : 'original'}-ordered/trace.json`));
    for (let i = 0; i < 12; i++)
      for (const k of ['name', 'time', 'flightTime', 'position', 'controls', 'perched', 'landing', 'poseHash', 'camera'])
        assert.deepEqual(run.poses[i][k], old.rows[i][k], `archived fixture ${run.name}/${i}/${k}`);
  }
  report.regressionPass = true;
  console.log(JSON.stringify(report.runs.map(r => ({ name: r.name, ...r.summary })), null, 2));
} finally {
  save();
  let timer;
  await Promise.race([browser.close(), new Promise(resolve => {
    timer = setTimeout(() => { browser.disconnect(); browser.process()?.kill('SIGTERM'); resolve(); }, 5000);
  })]).finally(() => clearTimeout(timer));
  progress('owned browser stopped');
}
