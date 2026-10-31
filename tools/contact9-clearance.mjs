import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, appendFileSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const root = resolve(new URL('..', import.meta.url).pathname);
const out = resolve(process.argv[2]), base = process.env.BASE || '7f1e06dc8aac4aa07a9315d19ae390297257e5ad';
const origin = 'http://127.0.0.1:5214', baseline = !!process.env.BASELINE;
const old = execFileSync('git', ['-C', root, 'show', `${base}:src/world/collision.js`], { encoding: 'utf8' });
mkdirSync(out, { recursive: true });
const report = { base, baseline, cases: [], captures: [], errors: [], checks: [], servedModules: [] };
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
  const loadStarted = performance.now();
  const client = process.env.PROFILE ? await page.createCDPSession() : null;
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  page.on('pageerror', e => report.errors.push(e.message));
  await page.setRequestInterception(true);
  page.on('request', async r => {
    if (r.url().includes('/@vite/client')) return r.respond({ status: 200, contentType: 'application/javascript',
      body: 'export const createHotContext = () => ({ on(){}, accept(){}, dispose(){} });' });
    if (new URL(r.url()).pathname === '/src/world/collision.js') {
      const transformed = await (await fetch(r.url())).text();
      let body = baseline ? old.replace(/^import .*;$/m, transformed.match(/^import .*;$/m)[0]) : transformed;
      if (process.env.COUNTERS) {
        const substitutions = [
          ['const nearest = (p, maxDist) => {', 'const nearest = (p, maxDist) => { ops.nearest++;'],
          ['const a = grid.get(key(gx, gz));', 'ops.buckets++; const a = grid.get(key(gx, gz));'],
          ['// A triangle can occupy several cells.', 'ops.records++; // A triangle can occupy several cells.'],
          ['t[15] = stamp;', 't[15] = stamp; ops.unique++;'],
          ['closestOnTri(t, p.x, p.y, p.z, _q);', 'ops.closest++; closestOnTri(t, p.x, p.y, p.z, _q);'],
          ['const insideAbove = (p) => {', 'const insideAbove = (p) => { ops.inside++;'],
          ['if (Math.abs(t[10]) < 1e-10)', 'ops.windingRecords++; if (Math.abs(t[10]) < 1e-10)'],
        ];
        for (const [from, to] of substitutions) { assert(body.includes(from), from); body = body.replace(from, to); }
        body = body.replace('if (dx * dx + dy * dy + dz * dz >= bd) continue;',
          'if (dx * dx + dy * dy + dz * dz >= bd) { ops.boundsRejects++; continue; }');
        body += '\nconst ops = window.__collisionOps ??= {nearest:0,buckets:0,records:0,unique:0,closest:0,inside:0,windingRecords:0,boundsRejects:0};';
      }
      const path = resolve(out, `served-collision-${report.servedModules.length}.js`);
      writeFileSync(path, body);
      report.servedModules.push({ url: r.url(), path, sha256: hash(path), counters: !!process.env.COUNTERS });
      return r.respond({ status: 200, contentType: 'application/javascript',
        body });
    }
    return r.continue();
  });
  await page.goto(`${origin}/?q=high&vegetation=mature`, { waitUntil: 'domcontentloaded' });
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
    trial.traverse(o => { if (o.material?.name === 'fir_tree_01_trunk_c') trunks.push(o); });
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
      const before = sample(), ops = { ...window.__collisionOps }, result = envelope(...args);
      if (window.__collisionOps) result.ops = Object.fromEntries(Object.entries(window.__collisionOps).map(([k, v]) => [k, v - ops[k]]));
      __trace.push({ kind: 'envelope', before, after: sample(), result }); return result;
    };
    return { triangles: c.triCount, probeTriangles: __clearanceProbe.triCount, state: structuredClone(trial.userData.state),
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
  report.loadMs = performance.now() - loadStarted;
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
    { name: 'reverse', tree: 2, dx: 0, dz: -16, heading: 0 },
    { name: 'graze', tree: 2, dx: 4.5, dz: 16, heading: Math.PI },
    { name: 'turn', tree: 2, dx: 3, dz: 16, heading: Math.PI, turn: true },
    { name: 'highspeed', tree: 2, dx: 0, dz: 16, heading: Math.PI },
    { name: 'spike-0.6', tree: 2, dx: 0, dz: 16, heading: Math.PI, spike: true },
    { name: 'near-multicontact-arrival', tree: 0, dx: -1, dz: -3, heading: Math.PI },
    { name: 'legal-pass', tree: 0, dx: -22, dz: 16, heading: Math.PI },
  ];
  if (client) {
    await client.send('Profiler.enable');
    await client.send('Profiler.setSamplingInterval', { interval: 100 });
    await client.send('Profiler.start');
  }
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
    item.contacted = item.trace.some(t => t.contact || t.result?.pushes);
    item.crossed = item.samples.some(s => s.position[2] < item.start.treePosition[2] - 1);
    item.passed = item.samples.every(s => s.position.every(Number.isFinite) && !s.inside && s.distance >= 3.39) &&
      item.minSubstepDistance >= 3.39 && (item.settled.displacement || 0) < .01 && !item.settled.recovering &&
      (spec.name === 'legal-pass' ? item.crossed : item.contacted);
    report.cases.push(item);
    check(`${spec.name} unchanged clearance and settled envelope`, item.passed);
  }
  if (client) {
    const { profile } = await client.send('Profiler.stop');
    writeFileSync(resolve(out, 'contact.cpuprofile'), JSON.stringify(profile));
    const nodes = new Map(profile.nodes.map(n => [n.id, n])), costs = new Map();
    profile.samples.forEach((id, i) => {
      const f = nodes.get(id).callFrame, name = `${f.functionName || '(anonymous)'} ${f.url}`;
      costs.set(name, (costs.get(name) || 0) + profile.timeDeltas[i] / 1000);
    });
    report.cpuSelfMs = [...costs].sort((a, b) => b[1] - a[1]).slice(0, 35);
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
  check('exact registration and disposal', report.registration.probeTriangles === 48000 &&
    report.registration.exactVertices.every(v => v.count > 100 && v.maxError < 1e-7) &&
    report.disposal.before - report.disposal.after === 48000 && report.disposal.sameCollisionOwner &&
    report.disposal.disposed === report.disposal.resources && report.disposal.children === 0);
  check('no page errors', !report.errors.length);
  report.status = report.checks.every(c => c.passed) ? 'PASS' : 'FAIL';
  if (!baseline) assert.equal(report.status, 'PASS');
} catch (e) { report.status = 'FAIL'; report.failure = e.stack; process.exitCode = 1; }
finally {
  report.sources = Object.fromEntries(['src/world/collision.js', 'src/world/coastal-vegetation.js',
    'src/dragon/flight.js', 'tools/contact9-clearance.mjs'].map(p => [p, hash(resolve(root, p))]));
  report.executedCollisionSha256 = baseline ? createHash('sha256').update(old).digest('hex') : report.sources['src/world/collision.js'];
  save('finished'); await browser.close();
}
console.log(JSON.stringify({ status: report.status, failure: report.failure,
  cases: report.cases.map(c => ({ name: c.name, min: c.minDistance, substep: c.minSubstepDistance, settled: c.settled.displacement, passed: c.passed })) }));
