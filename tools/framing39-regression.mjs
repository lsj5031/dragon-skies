import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { launch, open } from './atrium36-browser.mjs';

assert.equal(process.env.ORIGIN, 'http://127.0.0.1:5276');
const out = resolve(process.argv[2]); mkdirSync(out, { recursive: true });
const root = new URL('../', import.meta.url).pathname;
const base = '1163122c87a9c7bc595d0f0955e5fe56dfd89daa';
const trusted = execFileSync('git', ['-C', root, 'show', `${base}:src/main.js`], { encoding: 'utf8' });
const start = '// ---------------------------------------------------------------- camera rig';
const end = '// ---------------------------------------------------------------- simulation';
const rig = trusted.slice(trusted.indexOf(start), trusted.indexOf(end));
const report = { base, trustedRigSHA256: createHash('sha256').update(rig).digest('hex'),
  sourceSHA256: createHash('sha256').update(readFileSync(root + 'src/main.js')).digest('hex'),
  scope: 'Actual release camera compared every fixed step against exact trusted rig, retained dense244 actor sequence. Original strict occlusion gate retained separately.',
  steps: [], phases: [], errors: [], openNegatives: ['strictoutside7max1', 'membrane', 'dense244'] };
const save = () => writeFileSync(resolve(out, 'regression.json'), JSON.stringify(report, null, 2));
const b = await launch();
let last = Date.now();
const watchdog = setInterval(() => { if (Date.now() - last > 480000) void b.close(); }, 10000); watchdog.unref();
try {
  const p = await open(b, '/?q=high');
  p.on('pageerror', e => report.errors.push(e.message));
  await p.evaluate(async rig => {
    const { OrbitControls } = await import('/node_modules/.vite/deps/three_addons_controls_OrbitControls__js.js');
    const { THREE, camera, renderer, dragon } = __three;
    const alternateCamera = camera.clone();
    const make = new Function('THREE', 'camera', 'renderer', 'dragon', 'OrbitControls', 'map', 'collision', 'actions', 'params',
      rig + '\nreturn {camRig,snapCamera,updateCamera,orbit};');
    window.__trustedRig = make(THREE, alternateCamera, renderer, dragon, OrbitControls, __world.map,
      __world.collision, __world.actions, new URLSearchParams(location.search));
    const a = __trustedRig.camRig, c = __three.camRig;
    for (const key of ['pos', 'look', 'vel', 'lookVel']) a[key].copy(c[key]);
    a.focus = c.focus?.clone() ?? null; a.t = c.t; a.mode = c.mode;
    window.__alternateCamera = alternateCamera;
    window.__parity = [];
    const actualRig = __three.camRig;
    // Observer executes after each original update, no camera decisions replaced.
    window.__parityStep = dt => {
      __trustedRig.camRig.mode = actualRig.mode;
      __trustedRig.updateCamera(dt, __dragon);
      const a = __alternateCamera, c = __three.camera;
      __parity.push({ position: a.position.distanceTo(c.position),
        quaternion: 1 - Math.abs(a.quaternion.dot(c.quaternion)), fov: Math.abs(a.fov - c.fov) });
    };
    window.__visibility = () => {
      const { THREE: T, camera } = __three, d = __dragon.instance;
      const world = [__world.map.group, __world.marks.group, __world.rocks.mesh];
      const ray = new T.Raycaster(), point = new T.Vector3();
      const v = { crownSamples: 0, worldBlocked: 0, wingSamples: 0, wingWorldBlocked: 0 };
      d.group.updateMatrixWorld(true);
      d.group.traverseVisible(o => {
        if (!o.isMesh || !o.geometry?.attributes.position) return;
        const wing = o.name.startsWith('membrane'), crown = o.name === 'horns' || o.name === 'crest';
        if (!wing && !crown) return;
        const a = o.geometry.attributes.position;
        for (let i = 0; i < a.count; i += wing ? 23 : 20) {
          v[wing ? 'wingSamples' : 'crownSamples']++;
          point.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld);
          ray.set(camera.position, point.clone().sub(camera.position).normalize());
          ray.far = camera.position.distanceTo(point) - .02;
          if (ray.intersectObjects(world, true).length) v[wing ? 'wingWorldBlocked' : 'worldBlocked']++;
        }
      }); return v;
    };
  }, rig);
  // Compare both rigs at each retained 120Hz tick. Rendering is suppressed only
  // during stepping; original rendering is restored for each witness PNG.
  const advance = n => p.evaluate(n => {
    const renderer = __three.renderer, render = renderer.render;
    renderer.render = () => {};
    try { for (let i = 0; i < n; i++) { const t = __setTime(0); __setTime(t + 1 / 240); __parityStep(1 / 120); } }
    finally { renderer.render = render; }
  }, n);
  await p.evaluate(() => { __pause(true); __key('h'); __trustedRig.camRig.mode = 'head'; });
  await advance(await p.evaluate(() => Math.ceil((11 - __setTime(0)) * 120 - 1e-8)));
  await p.evaluate(() => {
    __teleport(120, 70, 400, Math.PI);
    __alternateCamera.fov = __three.camera.fov;
    const a = __trustedRig.camRig, c = __three.camRig;
    for (const k of ['pos', 'look', 'vel', 'lookVel']) a[k].copy(c[k]);
    a.focus = c.focus.clone(); a.t = c.t; a.mode = c.mode;
    __alternateCamera.copy(__three.camera); __key('e'); __parity = [];
  });
  for (const [name, n] of [['approach-1', 180], ['approach-2', 480], ['perch', 1740], ['rest', 240]]) {
    await advance(n); report.phases.push({ name, state: await p.evaluate(() => ({
      position: __dragon.state.position.toArray(), perched: __dragon.instance.flight.perched,
    })) }); last = Date.now(); save();
  }
  await p.evaluate(() => __key('e'));
  let index = 0;
  const segment = async seconds => {
    const target = await p.evaluate(seconds => __setTime(0) + seconds, seconds);
    while (await p.evaluate(target => __setTime(0) < target, target)) {
      await advance(1);
      const state = await p.evaluate(() => ({ time: __setTime(0), visibility: __visibility(),
        camera: __three.camera.position.toArray(), q: __three.camera.quaternion.toArray() }));
      report.steps.push({ index, ...state });
      if ([0, 112, 114, 243].includes(index)) {
        await p.evaluate(() => __three.renderer.render(__three.scene, __three.camera));
        await p.screenshot({ path: resolve(out, `release-${index}.png`) });
      }
      index++; last = Date.now(); if (index % 20 === 0) save();
    }
  };
  for (const seconds of [.15, .35, .7]) await segment(seconds);
  const time = await p.evaluate(() => __setTime(0));
  for (const fraction of [.25, .5, .75, 1]) {
    const now = await p.evaluate(() => __setTime(0));
    await segment(time + .8 * fraction - now);
  }
  assert.equal(index, 244, 'retained exact dense step count');
  report.parity = await p.evaluate(() => {
    __trustedRig.orbit.dispose();
    return { samples: __parity.length, position: Math.max(...__parity.map(s => s.position)),
      quaternion: Math.max(...__parity.map(s => s.quaternion)), fov: Math.max(...__parity.map(s => s.fov)) };
  });
  assert(report.parity.position < 1e-9 && report.parity.quaternion < 1e-12 && report.parity.fov < 1e-9, 'release rig exact baseline parity');
  for (const s of report.steps) { assert.equal(s.visibility.crownSamples, 284); assert.equal(s.visibility.wingSamples, 124); }
  report.strictVisibilityPass = report.steps.every(s => !s.visibility.worldBlocked && !s.visibility.wingWorldBlocked);
  report.status = 'PASS'; save(); console.log(JSON.stringify({ status: report.status, parity: report.parity,
    steps: index, strictVisibilityPass: report.strictVisibilityPass }));
} catch (e) { report.status = 'FAIL'; report.error = e.stack; save(); throw e; }
finally { clearInterval(watchdog); await b.close(); }
