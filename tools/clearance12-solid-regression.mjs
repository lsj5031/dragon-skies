import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, appendFileSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const root = resolve(new URL('..', import.meta.url).pathname);
const out = resolve(process.argv[2]), base = 'bcdc1edc455a1d4608a014e8a6bf5be7d9a9b0ba';
const origin = `http://127.0.0.1:${process.env.PORT || '5220'}`, baseline = false;
const canopy = process.env.CANOPY === 'jacaranda';
mkdirSync(out, { recursive: true });
const executed = readFileSync(import.meta.filename);
writeFileSync(resolve(out, 'executed-tool.mjs'), executed);
const report = { base, baseline, canopy, executedToolSha256: createHash('sha256').update(executed).digest('hex'),
  head: execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  cases: [], captures: [], errors: [], checks: [], servedModules: [] };
const save = stage => {
  writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  appendFileSync(resolve(out, '../progress.jsonl'), JSON.stringify({ utc: new Date().toISOString(), stage, baseline }) + '\n');
};
const check = (name, passed) => { report.checks.push({ name, passed: !!passed }); save(name); };
const hash = p => createHash('sha256').update(readFileSync(p)).digest('hex');
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'], protocolTimeout: 180000,
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  page.on('pageerror', e => report.errors.push(e.message));
  await page.setRequestInterception(true);
  page.on('request', async r => {
    if (r.url().includes('/@vite/client')) return r.respond({ status: 200, contentType: 'application/javascript',
      body: 'export const createHotContext = () => ({ on(){}, accept(){}, dispose(){} });' });
    if (new URL(r.url()).pathname === '/src/world/collision.js') {
      const body = await (await fetch(r.url())).text();
      const path = resolve(out, `served-collision-${report.servedModules.length}.js`);
      writeFileSync(path, body);
      report.servedModules.push({ path, sha256: hash(path) });
      return r.respond({ status: 200, contentType: 'application/javascript',
        body });
    }
    return r.continue();
  });
  await page.goto(`${origin}/?q=high&vegetation=mature${canopy ? '&canopy=jacaranda' : ''}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  report.registration = await page.evaluate(async () => {
    __pause(true); await __world.collision.assetsReady;
    await __world.map.group.userData.vegetationReady; await __renderingReadyPromise;
    __setTime(4.5); __pause(true);
    __teleport(42, __ground(42, 614) + 12, 614, Math.PI);
    __key('shift', true);
    for (let i = 0; i < 3; i++) { __pause(false); __advanceFrame(.1); __pause(true); }
    __key('shift', false);
    const { THREE } = __three, { createCollision } = await import('/src/world/collision.js');
    const trial = __world.map.group.getObjectByName('coastal-vegetation-trial');
    trial.updateWorldMatrix(true, true);
    const trunks = [];
    trial.traverse(o => { if (['fir_tree_01_trunk_c', 'jacaranda_tree_trunk'].includes(o.material?.name)) trunks.push(o); });
    window.__clearanceProbe = createCollision({ sources: trunks });
    window.__trunkProbes = trunks.map(t => createCollision({ sources: [t] }));
    window.__trace = [];
    const c = __world.collision, body = c.resolve, envelope = c.protectObject;
    const sample = () => {
      const f = __dragon.instance.flight;
      return { time: __setTime(0), position: f.position.toArray(), distance: __clearanceProbe.nearest(f.position, 50),
        distances: __trunkProbes.map(p => p.nearest(f.position, 50)), inside: __clearanceProbe.insideAbove(f.position),
        heading: f.heading, speed: f.speed };
    };
    window.__clearanceSample = sample;
    c.resolve = (...args) => {
      const before = sample(), start = performance.now(), contact = body(...args), ms = performance.now() - start;
      __trace.push({ kind: 'body', before, after: sample(), ms, contact }); return contact;
    };
    c.protectObject = (...args) => {
      const before = sample();
      // Contact attribution only. Acceptance still uses the unmodified,
      // combined-world solver and all four exact trunk distances.
      let nativeContact;
      if (window.__measureNativeContact) {
        const f = args[1], clone = args[0].clone(true);
        nativeContact = __trunkProbes[0].protectObject(clone, {
          position: f.position.clone(), targetAlt: f.targetAlt, pitch: f.pitch,
          verticalSpeed: f.verticalSpeed, speed: f.speed, perched: f.perched, landing: f.landing, state: {},
        });
      }
      const result = envelope(...args);
      __trace.push({ kind: 'envelope', before, after: sample(), result, nativeContact }); return result;
    };
    return { triangles: c.triCount, probeTriangles: __clearanceProbe.triCount, expectedTriangles: trunks.reduce((sum, t) => sum + t.geometry.index.count / 3, 0), state: structuredClone(trial.userData.state),
      exactVertices: trunks.map(t => {
        let maxError = 0, count = 0;
        const v = new THREE.Vector3(), p = t.geometry.attributes.position;
        for (let i = 0; i < p.count; i += 37) {
          v.fromBufferAttribute(p, i).applyMatrix4(t.matrixWorld);
          const d = c.nearest(v, .01); if (d < 0) throw Error('Missing rendered trunk');
          maxError = Math.max(maxError, d); count++;
        }
        return { count, maxError };
      }) };
  });
  save('loaded-real-game');
  const shot = async name => {
    const meta = await page.evaluate(() => {
      const { renderer, scene, camera } = __three;
      renderer.render(scene, camera);
      return { sample: __clearanceSample(), camera: [camera.position.toArray(), camera.quaternion.toArray(), camera.fov],
        time: __setTime(0), controls: { ...__dragon.instance.flight.controls } };
    });
    const path = resolve(out, `${name}.png`); await page.screenshot({ path });
    report.captures.push({ name, path, sha256: hash(path), meta }); save(name);
  };
  await page.evaluate(() => __cam([0, 26, 614], [22, 17, 584]));
  await shot('matched-parked');
  const cases = [
    ...[0, 1, 2, 3].map(tree => ({ name: `original-south-${tree}`, tree, dx: 0, dz: 16, heading: Math.PI })),
    ...[0, 1, 2, 3].map(tree => ({ name: `outer-${tree}`, tree, outer: true })),
    { name: 'reverse', tree: canopy ? 0 : 2, dx: 0, dz: -16, heading: 0 },
    { name: 'graze', tree: canopy ? 0 : 2, dx: 4.5, dz: 16, heading: Math.PI },
    { name: 'turn', tree: canopy ? 0 : 2, dx: 3, dz: 16, heading: Math.PI, turn: true },
    { name: 'highspeed', tree: canopy ? 0 : 2, dx: 0, dz: 16, heading: Math.PI },
    { name: 'spike-0.6', tree: canopy ? 0 : 2, dx: 0, dz: 16, heading: Math.PI, spike: true },
    { name: 'near-multicontact-arrival', tree: 0, dx: -1, dz: -3, heading: Math.PI },
    { name: 'legal-pass', tree: 0, dx: -22, dz: 16, heading: Math.PI },
    // Retained rejected coverage diagnostic: nearby real solids deflect this
    // lane before it reaches Jacaranda. Run explicitly; do not call it a pass.
    ...(canopy && process.env.ONLY?.split(',').includes('native-east') ?
      [{ name: 'native-east', tree: 0, dx: 16, dz: 0, heading: -Math.PI / 2 }] : []),
  ];
  for (const spec of cases) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(spec.name)) continue;
    const item = { ...spec, samples: [] };
    item.start = await page.evaluate(spec => {
      for (const k of ['a', 'd', 'shift']) __key(k, false);
      const trial = __world.map.group.getObjectByName('coastal-vegetation-trial'), p = trial.children[spec.tree].position;
      const f = __dragon.instance.flight, { THREE } = __three;
      let dx = spec.dx, dz = spec.dz, heading = spec.heading;
      if (spec.outer) {
        const outward = new THREE.Vector3(p.x - 19.25, 0, p.z - 580.75).normalize();
        dx = outward.x * 16; dz = outward.z * 16; heading = Math.atan2(-outward.x, -outward.z);
      }
      __trace.length = 0;
      window.__measureNativeContact = spec.name === 'native-east';
      const requested = [p.x + dx, p.y + 6, p.z + dz];
      __teleport(...requested, heading);
      f.speed = 34; f.pitch = 0; f.targetAlt = f.position.y;
      __key('shift', true); if (spec.turn) __key('a', true);
      __cam([p.x + 27, p.y + 17, p.z + 32], [p.x, p.y + 6, p.z]);
      return { requested, heading, treePosition: p.toArray(), sample: __clearanceSample() };
    }, spec);
    for (let i = 0; i <= 30; i++) {
      item.samples.push(await page.evaluate(({ i, spike }) => {
        if (i) { __pause(false); __advanceFrame(spike && i === 15 ? .6 : 1 / 30); __pause(true); }
        return __clearanceSample();
      }, { i, spike: spec.spike }));
      if ([0, 10, 15, 23, 30].includes(i)) await shot(`${spec.name}-${String(i).padStart(2, '0')}`);
    }
    Object.assign(item, await page.evaluate(() => {
      __key('shift', false); __key('a', false);
      const settled = __world.collision.protectObject(__dragon.instance.group, __dragon.instance.flight);
      return { trace: __trace, settled };
    }));
    item.minDistance = Math.min(...item.samples.map(s => s.distance));
    item.minSubstepDistance = Math.min(...item.trace.map(s => s.after.distance));
    item.nativeMinDistance = Math.min(...item.trace.map(s => s.after.distances[0]));
    item.contacted = item.trace.some(t => t.contact || t.result?.pushes);
    item.crossed = item.samples.some(s => s.position[2] < item.start.treePosition[2] - 1);
    item.passed = item.samples.every(s => s.position.every(Number.isFinite) && !s.inside && s.distance >= 3.39) &&
      item.minSubstepDistance >= 3.39 && (item.settled.displacement || 0) < .01 && !item.settled.recovering &&
      (spec.name === 'legal-pass' ? item.crossed : item.contacted);
    if (spec.name === 'native-east')
      item.passed &&= item.trace.some(t => t.nativeContact?.pushes) || item.nativeMinDistance <= 3.41;
    report.cases.push(item);
    check(`${spec.name} unchanged clearance and settled envelope`, item.passed);
  }
  report.disposal = await page.evaluate(() => {
    const trial = __world.map.group.getObjectByName('coastal-vegetation-trial'), c = __world.collision;
    const before = c.triCount, resources = new Set();
    trial.traverse(o => {
      if (o.geometry) resources.add(o.geometry);
      for (const m of [o.material].flat().filter(Boolean)) {
        resources.add(m); for (const t of Object.values(m)) if (t?.isTexture) resources.add(t);
      }
    });
    let disposed = 0; for (const r of resources) r.addEventListener('dispose', () => disposed++);
    trial.userData.dispose(); trial.userData.dispose();
    return { before, after: c.triCount, sameCollisionOwner: c === __dragon.instance.flight.collision,
      resources: resources.size, disposed, children: trial.children.length };
  });
  check('exact registration and disposal', report.registration.probeTriangles === report.registration.expectedTriangles &&
    report.registration.exactVertices.every(v => v.count > 100 && v.maxError < 1e-7) &&
    report.disposal.before - report.disposal.after === report.registration.expectedTriangles && report.disposal.sameCollisionOwner &&
    report.disposal.disposed === report.disposal.resources && report.disposal.children === 0);
  check('no page errors', !report.errors.length);
  report.status = report.checks.every(c => c.passed) ? 'PASS' : 'FAIL';
  if (!baseline) assert.equal(report.status, 'PASS');
} catch (e) { report.status = 'FAIL'; report.failure = e.stack; process.exitCode = 1; }
finally {
  report.sources = Object.fromEntries(['src/world/collision.js', 'src/world/coastal-vegetation.js',
    'src/dragon/flight.js', 'tools/clearance12-solid-regression.mjs'].map(p => [p, hash(resolve(root, p))]));
  report.executedCollisionSha256 = report.sources['src/world/collision.js'];
  save('finished'); await browser.close();
}
console.log(JSON.stringify({ status: report.status, failure: report.failure,
  cases: report.cases.map(c => ({ name: c.name, min: c.minDistance, substep: c.minSubstepDistance, settled: c.settled.displacement, passed: c.passed })) }));
