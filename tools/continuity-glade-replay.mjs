/** Bounded actual-game comparison. No camera/scene decisions are replaced. */
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, appendFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { gladeVisibility } from './glade-visibility.mjs';
const root = resolve(import.meta.dirname, '..'), out = resolve(process.argv[2]);
// Full mesh hashing is a separate cheap pass, without repeating dense rays.
const poseOnly = process.argv.includes('--pose-only');
mkdirSync(out, { recursive: true });
const sha = x => createHash('sha256').update(x).digest('hex');
const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8' }).trim();
const resumePath = process.env.CONTINUITY_RESUME;
const resumed = resumePath ? JSON.parse(readFileSync(resumePath)) : null;
const progress = stage => appendFileSync(`${out}/progress.jsonl`, JSON.stringify({ at: new Date().toISOString(), stage }) + '\n');
const report = { head: git('rev-parse', 'HEAD'), root, branch: git('branch', '--show-current'),
  main: git('rev-parse', 'main'), tag1: git('rev-parse', 'refs/tags/1.0'),
  source: Object.fromEntries(git('ls-files', 'src', 'public').split('\n').map(f => [f, sha(readFileSync(`${root}/${f}`))])),
  runs: [], errors: [], scope: '244 exact sequential steps; no all-time visibility or CG acceptance',
  viewport: { width: 1600, height: 900, deviceScaleFactor: 1 } };
report.poseOnly = poseOnly;
if (resumed) {
  assert.equal(resumed.head, report.head);
  assert.deepEqual(resumed.source, report.source);
  report.resumed = { path: resumePath, sha256: sha(readFileSync(resumePath)),
    meaning: 'Prior exact rays reused only after replayed actor/time/camera equality; every mesh freshly hashed' };
}
const save = () => writeFileSync(`${out}/${poseOnly ? 'poses' : 'combined'}.json`, JSON.stringify(report, null, 2));
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'] });
try {
  const page = await browser.newPage();
  await page.setViewport(report.viewport);
  await page.evaluateOnNewDocument(() => { window.requestAnimationFrame = () => 0; });
  page.on('pageerror', e => report.errors.push(e.message));
  for (const variant of [false, true]) {
    const run = { name: variant ? 'glade-continuity' : 'original-continuity', poses: [], steps: [] };
    report.runs.push(run);
    const response = r => {
      if (new URL(r.url()).pathname === '/src/main.js') r.text().then(body => {
        run.servedHash = sha(body); writeFileSync(`${out}/${run.name}-served-main.js`, body);
      });
    };
    page.on('response', response);
    await page.goto(`http://127.0.0.1:${process.env.PORT || 5241}/?q=high${variant ? '&glade=trial' : ''}`);
    await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
    await page.evaluate(async fn => {
      await __world.collision.assetsReady;
      window.replayVisibility = (0, eval)(`(${fn})`);
      __pause(true); __key('h'); __setTime(11);
      __teleport(120, 70, 400, Math.PI); __key('e');
    }, gladeVisibility.toString());
    const snapshot = async (name, mesh = false, reuse = null) => {
      const s = await page.evaluate(({ name, mesh, poseOnly, skipRays }) => {
        const { THREE: T, camera, camRig } = __three, d = __dragon.instance, f = d.flight;
        const clipped = camera.position.clone(); __world.collision.clipCamera(f.position, clipped);
        const s = { name, time: __setTime(0), flightTime: f.t, position: f.position.toArray(),
          controls: { ...f.controls }, input: { ...f.input }, perched: f.perched, landing: !!f.landing,
          mode: camRig.mode, tour: __world.tour.active,
          camera: { position: camera.position.toArray(), quaternion: camera.quaternion.toArray(), fov: camera.fov },
          ...(!poseOnly && !skipRays ? replayVisibility() : {}),
          distance: camera.position.distanceTo(f.position), lensCorrection: clipped.distanceTo(camera.position),
          groundClearance: camera.position.y - __ground(camera.position.x, camera.position.z) };
        if (mesh) {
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
      }, { name, mesh, poseOnly, skipRays: !!reuse });
      if (mesh) { s.poseHash = sha(JSON.stringify(s.vertices)); delete s.vertices; }
      if (reuse) {
        for (const k of ['time', 'flightTime', 'position', 'controls', 'input', 'perched', 'landing', 'tour', 'camera'])
          assert.deepEqual(s[k], reuse[k], `resumed exact state ${run.name}/${reuse.index}/${k}`);
        if (reuse.poseHash) assert.equal(s.poseHash, reuse.poseHash);
        s.visibility = reuse.visibility; s.reusedRayIndex = reuse.index;
      }
      return s;
    };
    for (const [name, dt] of [['approach-1', 1.5], ['approach-2', 4], ['perch', 14.5], ['rest', 2]]) {
      await page.evaluate(dt => __setTime(__setTime(0) + dt), dt);
      run.poses.push(await snapshot(name, true));
    }
    await page.evaluate(() => __key('e'));
    let index = 0;
    const witnesses = [0, 18, 61, 81, 112, 114, 139, 143, 144, 145, 146, 147, 148, 171, 195, 201, 219, 226, 230, 231, 232, 241, 242, 243];
    const segment = async (name, target) => {
      while (await page.evaluate(t => __setTime(0) < t, target)) {
        await page.evaluate(() => __setTime(__setTime(0) + 1 / 240));
        const reuse = !poseOnly && resumed?.runs.find(r => r.name === run.name)?.steps[index];
        const s = await snapshot(name, true, reuse); s.index = index++;
        const prev = run.steps.at(-1);
        if (prev) {
          s.stepDistance = Math.hypot(...s.camera.position.map((v, i) => v - prev.camera.position[i]));
          const dot = Math.abs(s.camera.quaternion.reduce((n, v, i) => n + v * prev.camera.quaternion[i], 0));
          s.rotationRadians = 2 * Math.acos(Math.min(1, dot));
        }
        run.steps.push(s);
        if (!poseOnly && witnesses.includes(s.index)) {
          s.png = `${run.name}-${String(s.index).padStart(3, '0')}.png`;
          await page.screenshot({ path: `${out}/${s.png}` }); s.pngHash = sha(readFileSync(`${out}/${s.png}`));
        }
        if (index % 20 === 0) { save(); progress(`${poseOnly ? 'mesh-pose ' : ''}${run.name}: sequential ${index}`); }
      }
      run.poses.push(await snapshot(name, true));
    };
    for (const [name, dt] of [['takeoff-1', .15], ['takeoff-2', .35], ['takeoff-3', .7]]) {
      const now = await page.evaluate(() => __setTime(0)); await segment(name, now + dt);
    }
    const start = await page.evaluate(() => __setTime(0));
    for (const fraction of [.25, .5, .75, 1]) await segment(`flight-${fraction}`, start + .8 * fraction);
    await page.evaluate(() => { __teleport(60, 145, 820, Math.PI); __key('a'); });
    for (let i = 0; i < 4; i++) {
      await page.evaluate(() => __setTime(__setTime(0) + .8));
      run.poses.push(await snapshot(`coast-turn-${i}`, true));
    }
    run.summary = { steps: index, maxStep: Math.max(...run.steps.map(s => s.stepDistance || 0)),
      maxRotation: Math.max(...run.steps.map(s => s.rotationRadians || 0)),
      membraneBlockedSteps: poseOnly ? null : run.steps.filter(s => s.visibility.wingWorldBlocked).length,
      crownBlockedSteps: poseOnly ? null : run.steps.filter(s => s.visibility.worldBlocked).length,
      maxMembraneBlocked: poseOnly ? null : Math.max(...run.steps.map(s => s.visibility.wingWorldBlocked)),
      maxCrownBlocked: poseOnly ? null : Math.max(...run.steps.map(s => s.visibility.worldBlocked)),
      visibilityPass: poseOnly ? null : run.steps.every(s => !s.visibility.wingWorldBlocked && !s.visibility.worldBlocked) };
    assert.equal(index, 244);
    assert(run.poses[1].distance >= 21.9);
    for (const s of run.steps) {
      if (!poseOnly) { assert.equal(s.visibility.wingSamples, 124); assert.equal(s.visibility.crownSamples, 284); }
      assert(s.lensCorrection < 1e-5); assert(s.groundClearance >= .8);
    }
    save(); progress(`${run.name}: actual comparison complete`);
    page.off('response', response);
  }
  const [original, trial] = report.runs;
  const archived = JSON.parse(readFileSync(resolve(out, '../continuity20/after.json')));
  for (let i = 0; i < 244; i++) {
    for (const k of ['time', 'flightTime', 'position', 'controls', 'input', 'perched', 'landing', 'tour'])
      assert.deepEqual(trial.steps[i][k], original.steps[i][k], `same actor ${i}/${k}`);
    assert.deepEqual(original.steps[i].camera, archived.steps[i].camera, `current continuity archive ${i}`);
    if (original.steps[i].poseHash) assert.equal(trial.steps[i].poseHash, original.steps[i].poseHash);
  }
  for (let i = 0; i < original.poses.length; i++) assert.equal(trial.poses[i].poseHash, original.poses[i].poseHash);
  assert.equal(report.errors.length, 0);
  report.evidencePass = true;
  console.log(JSON.stringify(report.runs.map(r => ({ name: r.name, ...r.summary })), null, 2));
} finally {
  save(); await browser.close(); progress('combined replay owned browser stopped');
}
