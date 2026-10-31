import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(process.argv[2]), port = process.env.PORT || '5208';
mkdirSync(out, { recursive: true });
const original = execFileSync('git', ['-C', root, 'show',
  '9b040fc5561f64d90f895b448ed910aa9a309ff1:src/world/collision.js'], { encoding: 'utf8' });
const report = { port, errors: [] };
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal'], protocolTimeout: 240000,
});
try {
  const page = await browser.newPage();
  await page.setRequestInterception(true);
  page.on('request', async r => {
    if (r.url().includes('/@vite/client'))
      await r.respond({ status: 200, contentType: 'application/javascript', body: '' });
    else await r.continue();
  });
  await page.evaluateOnNewDocument(() => { window.requestAnimationFrame = () => 0; });
  page.on('pageerror', e => report.errors.push(e.message));
  await page.goto(`http://127.0.0.1:${port}/?q=high&vegetation=mature`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  report.parity = await page.evaluate(async ({ original, source }) => {
    __pause(true);
    await __world.collision.assetsReady;
    await __world.map.group.userData.vegetationReady;
    const current = await import('/src/world/collision.js');
    // Both versions use the game's exact Three instance and actual world meshes.
    const threeURL = new URL('/node_modules/.vite/deps/three.js', location.href).href;
    const moduleURL = URL.createObjectURL(new Blob([original.replace("'three'", JSON.stringify(threeURL))],
      { type: 'application/javascript' }));
    const old = await import(moduleURL);
    URL.revokeObjectURL(moduleURL);
    const { map, marks, rocks } = __world;
    const trial = map.group.getObjectByName('coastal-vegetation-trial');
    trial.updateMatrixWorld(true);
    const trunk = [];
    trial.traverse(o => { if (o.material?.name === 'fir_tree_01_trunk_c') trunk.push(o); });
    const terrain = map.terrain.clone(false); terrain.userData = {};
    const options = { sources: [marks.group, rocks.mesh, map.coast.group, ...trunk], terrain };
    const times = { original: [], current: [] }, indexes = {};
    for (const [name, mod] of [['original', old], ['current', current]]) {
      for (let i = 0; i < 3; i++) {
        const start = performance.now();
        indexes[name] = mod.createCollision(options);
        times[name].push(performance.now() - start);
      }
    }
    const a = indexes.original, b = indexes.current, T = __three.THREE;
    const failures = [];
    const eq = (x, y, label) => {
      if (JSON.stringify(x) !== JSON.stringify(y)) failures.push({ label, x, y });
    };
    eq(a.triCount, b.triCount, 'triangles'); eq(a.componentCount, b.componentCount, 'components');
    let seed = 71;
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
    const queries = [];
    for (let i = 0; i < 500; i++) {
      const near = i < 400;
      const p = new T.Vector3(near ? 26 + random() * 22 - 11 : random() * 1600 - 800,
        near ? 5 + random() * 30 : random() * 150, near ? 588 + random() * 22 - 11 : random() * 1600 - 800);
      if (i % 7 === 0) p.x = Math.round(p.x);
      if (i % 9 === 0) p.z = Math.round(p.z / 6) * 6;
      queries.push({ p, r: [.08, .8, 3.4, 4, 4.001, 24, 256][i % 7] });
    }
    for (const mesh of trunk) {
      const positions = mesh.geometry.attributes.position;
      for (let i = 0; i < positions.count; i += Math.max(1, Math.floor(positions.count / 70))) {
        const p = new T.Vector3().fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld);
        for (const offset of [-1e-6, 0, 1e-6])
          queries.push({ p: p.clone().add(new T.Vector3(offset, offset, offset)), r: .8 });
      }
    }
    for (const { p, r } of queries) {
      eq(a.nearest(p, r), b.nearest(p, r), 'nearest');
      eq(a.insideAbove(p), b.insideAbove(p), 'winding');
      const x = p.clone(), y = p.clone();
      const da = a.projectSphere(x, r), db = b.projectSphere(y, r);
      eq(x.toArray(), y.toArray(), 'project position');
      eq(da?.toArray(), db?.toArray(), 'project delta');
    }
    const queryTimes = {};
    for (const [name, c] of Object.entries(indexes)) {
      queryTimes[name] = {};
      for (const op of ['nearest', 'insideAbove']) {
        const start = performance.now();
        for (let repeat = 0; repeat < 5; repeat++) for (const { p, r } of queries) c[op](p, r);
        queryTimes[name][op] = performance.now() - start;
      }
    }
    // Separate diagnostic clones count grid work without adding counters to
    // production or contaminating the CPU profile of normal game flight.
    const gridWork = {};
    for (const [name, body] of [['original', original], ['current', source]]) {
      const diagnostic = body.replace("'three'", JSON.stringify(threeURL))
        .replace('const nearest = (p, maxDist) => {', 'const nearest = (p, maxDist) => { counts.nearestCalls++;')
        .replace('const a = grid.get(key(gx, gz));', 'counts.buckets++; const a = grid.get(key(gx, gz));')
        .replace('for (const t of a) {', 'for (const t of a) { counts.records++;')
        .replace('t[15] = stamp;', 't[15] = stamp; counts.unique++;')
        .replace('closestOnTri(t, p.x, p.y, p.z, _q);', 'counts.closest++; closestOnTri(t, p.x, p.y, p.z, _q);')
        .replace('const insideAbove = (p) => {', 'const insideAbove = (p) => { counts.windingCalls++;')
        .replace('if (Math.abs(t[10]) < 1e-10)', 'counts.windingRecords++; if (Math.abs(t[10]) < 1e-10)')
        + '\nexport const counts = {nearestCalls:0,buckets:0,records:0,unique:0,closest:0,windingCalls:0,windingRecords:0};';
      const url = URL.createObjectURL(new Blob([diagnostic], { type: 'application/javascript' }));
      const mod = await import(url); URL.revokeObjectURL(url);
      const index = mod.createCollision(options);
      for (const { p, r } of queries) { index.nearest(p, r); index.insideAbove(p); }
      gridWork[name] = { all: { ...mod.counts } };
      for (const k of Object.keys(mod.counts)) mod.counts[k] = 0;
      for (const { p, r } of queries.filter(q => q.r <= 4)) { index.nearest(p, r); index.insideAbove(p); }
      gridWork[name].small = { ...mod.counts };
    }
    window.__profileOptions = options;
    window.__profileCurrent = current;
    const h = map.heightAt(26, 588);
    __teleport(26, h + 6, 604, Math.PI);
    __key('shift', true);
    return { failures: failures.slice(0, 20), failureCount: failures.length, queries: queries.length,
      times, queryTimes, gridWork, triangles: b.triCount, trunkTriangles: trial.userData.state.collision.triangles,
      registration: trial.userData.state.collision };
  }, { original, source: readFileSync(resolve(root, 'src/world/collision.js'), 'utf8') });
  const client = await page.createCDPSession();
  await client.send('Profiler.enable');
  await client.send('Profiler.setSamplingInterval', { interval: 100 });
  await client.send('Profiler.start');
  report.contact = await page.evaluate(() => {
    const envelopes = [];
    for (let i = 0; i < 90; i++) {
      __pause(false); __advanceFrame(1 / 120); __pause(true);
      envelopes.push(__world.collision.lastEnvelope);
    }
    return envelopes;
  });
  const { profile } = await client.send('Profiler.stop');
  writeFileSync(resolve(out, 'contact.cpuprofile'), JSON.stringify(profile));
  const nodes = new Map(profile.nodes.map(n => [n.id, n]));
  const costs = new Map();
  for (let i = 0; i < profile.samples.length; i++) {
    const node = nodes.get(profile.samples[i]), f = node.callFrame;
    const name = `${f.functionName || '(anonymous)'} ${f.url.includes('collision.js') ? 'collision.js' : f.url.split('/').pop()}`;
    costs.set(name, (costs.get(name) || 0) + profile.timeDeltas[i] / 1000);
  }
  report.cpuSelfMs = [...costs].sort((a, b) => b[1] - a[1]).slice(0, 30);
  assert.equal(report.parity.failureCount, 0, 'exact original query and projection parity');
  assert.equal(report.parity.trunkTriangles, 12000);
  assert.deepEqual(report.errors, []);
  report.status = 'PASS';
} catch (e) {
  report.status = 'FAIL'; report.failure = e.stack; process.exitCode = 1;
} finally {
  writeFileSync(resolve(out, 'profile.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report));
  await browser.close();
}
