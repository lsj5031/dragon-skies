/** Pin the retained cycle5 expanded sequence in the real game, not normal RAF.
 * --historical loads the four exact pre-hinge dragon modules page-locally.
 * --historical-controls isolates old flight controls against current geometry.
 * Historical reproduction is not a claim about current-source failure.
 */
import puppeteer from 'puppeteer-core';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
assert.equal(process.env.ORIGIN || 'http://127.0.0.1:5283', 'http://127.0.0.1:5283');
const out = resolve(process.argv[2]);
const historical = process.argv.includes('--historical');
const historicalControls = process.argv.includes('--historical-controls');
const rest = Number(process.argv.find(a => a.startsWith('--rest='))?.slice(7) ?? 2);
assert(Number.isFinite(rest) && rest >= 0, '--rest must be a nonnegative duration');
const revision = '2cdce0128d31f0876bf145c9ae52e923aeb50f16';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
mkdirSync(out, { recursive: true });
const sources = {};
for (const path of ['src/dragon/dragon.js', 'src/dragon/anatomy.js', 'src/dragon/parts.js',
  'src/dragon/flight.js', 'src/world/collision.js', 'tools/foldtest.mjs']) {
  const useHistorical = (historical && /dragon\/(dragon|anatomy|parts|flight)\.js$/.test(path))
    || (historicalControls && path === 'src/dragon/flight.js');
  const bytes = useHistorical
    ? execFileSync('git', ['-C', root, 'show', `${revision}:${path}`])
    : readFileSync(resolve(root, path));
  sources[path] = { sha256: hash(bytes), revision: useHistorical ? revision : 'working', bytes: bytes.toString() };
}
const report = { historical, historicalControls, revision, rest, viewport: { width: 1600, height: 900 },
  sources: Object.fromEntries(Object.entries(sources).map(([p, s]) => [p, { sha256: s.sha256, revision: s.revision }])),
  errors: [], rows: [], transports: {} };
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const transportReads = [];
try {
  const page = await browser.newPage();
  await page.setViewport(report.viewport);
  // Pause before the first RAF advances physics. Waiting for __ready alone
  // races a variable number of live frames and is not a pinned fixture.
  await page.evaluateOnNewDocument(() => {
    window.requestAnimationFrame = () => 0;
    const raf = () => 0;
    window.requestAnimationFrame = callback => raf(t => {
      window.__pause?.(true);
      callback(t);
    });
  });
  page.on('pageerror', e => report.errors.push(String(e)));
  page.on('console', msg => {
    if (msg.type() === 'error') report.errors.push(msg.text());
  });
  page.on('response', response => {
    const path = new URL(response.url()).pathname.slice(1);
    if (sources[path]) transportReads.push(response.text().then(body => {
      report.transports[path] = hash(body);
    }).catch(error => { report.errors.push(`transport ${path}: ${error.message}`); }));
  });
  if (historical || historicalControls) {
    await page.setRequestInterception(true);
    page.on('request', req => {
      const path = new URL(req.url()).pathname.slice(1);
      if (sources[path]?.revision === revision) {
        const body = sources[path].bytes
          .replace(/from 'three'/g, "from '/node_modules/.vite/deps/three.js'")
          .replace(/from 'three\/addons\/utils\/BufferGeometryUtils\.js'/g,
            "from '/node_modules/.vite/deps/three_addons_utils_BufferGeometryUtils__js.js'");
        report.transports[path] = hash(body);
        transportReads.push(req.respond({ status: 200, contentType: 'text/javascript', body })
          .catch(error => { report.errors.push(`interception ${path}: ${error.message}`); }));
      } else transportReads.push(req.continue()
        .catch(error => { report.errors.push(`request ${path}: ${error.message}`); }));
    });
  }
  await page.goto((process.env.ORIGIN || 'http://127.0.0.1:5283') + '/?q=high', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready');
  await page.evaluate(() => { __pause(true); __teleport(120, 70, 400, Math.PI); __key('e'); });
  const phases = [['approach-early', 1.5], ['approach-mid', 1.5], ['approach', 2.5],
    ['perch', 14.5], ['rest', rest], ['takeoff-start', .05], ['takeoff-1', .10],
    ['takeoff-mid', .15], ['takeoff-2', .20], ['takeoff-late', .30], ['takeoff-3', .40], ['flight', .80]];
  for (const [name, dt] of phases) {
    if (name === 'takeoff-start') await page.evaluate(() => __key('e'));
    const row = await page.evaluate(({ name, dt }) => {
      __setTime(__setTime(0) + dt);
      const d = __dragon.instance, T = __three.THREE;
      const triangles = mem => {
        const g = mem.geometry, faces = [];
        for (let i = 0; i < g.index.count; i += 3) {
          const p = [0, 1, 2].map(k => new T.Vector3().fromBufferAttribute(g.attributes.position, g.index.getX(i + k)));
          faces.push({ p, box: new T.Box3().setFromPoints(p) });
        }
        return faces;
      };
      const dir = new T.Vector3(), ray = new T.Ray(), hit = new T.Vector3(), bary = new T.Vector3();
      const cuts = (a, b) => {
        for (let e = 0; e < 3; e++) {
          const length = dir.subVectors(a[(e + 1) % 3], a[e]).length();
          if (length < 1e-7) continue;
          ray.set(a[e], dir.divideScalar(length));
          if (!ray.intersectTriangle(...b, false, hit)) continue;
          const distance = hit.distanceTo(a[e]);
          T.Triangle.getBarycoord(hit, ...b, bary);
          if (distance > 1e-5 && distance < length - 1e-5 && Math.min(bary.x, bary.y, bary.z) > 1e-4) return true;
        }
        return false;
      };
      const intersections = d.wings.map(w => {
        let count = 0;
        for (const a of triangles(w.mem)) for (const b of triangles(w.memArm)) {
          if (a.box.intersectsBox(b.box) && (cuts(a.p, b.p) || cuts(b.p, a.p))) count++;
        }
        return count;
      });
      let hidden = 0;
      d.group.traverse(o => { if (o.isMesh && !o.visible) hidden++; });
      return { name, time: __setTime(0), dragonTime: d.flight.t, controls: { ...d.controls },
        position: d.group.position.toArray(), quaternion: d.group.quaternion.toArray(),
        intersections, hidden, topology: d.wings.map(w => [w.mem, w.memArm].map(m =>
          ({ vertices: m.geometry.attributes.position.count, faces: m.geometry.index.count / 3 }))) };
    }, { name, dt });
    if (['rest', 'takeoff-1', 'takeoff-mid', 'takeoff-2', 'flight'].includes(name)) {
      row.views = {};
      for (const [view, dist, fov] of [['three', 14, 38], ['side', 14, 38], ['wingTop', 18, 45]]) {
        row.views[view] = await page.evaluate(({ view, dist, fov }) => {
          __view(view, dist, fov);
          const c = __three.camera;
          return { position: c.position.toArray(), quaternion: c.quaternion.toArray(), fov: c.fov };
        }, { view, dist, fov });
        const path = `${out}/${name}-${view}.png`;
        await page.screenshot({ path });
        row.views[view].sha256 = hash(readFileSync(path));
      }
    }
    report.rows.push(row);
    console.log(JSON.stringify({ name, fold: row.controls.wingFold, intersections: row.intersections }));
  }
  await Promise.all(transportReads);
  writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 2));
  assert.equal(report.errors.length, 0, 'real game has no page errors');
  assert(report.rows.every(r => r.hidden === 0), 'no hidden dragon mesh');
  const mid = report.rows.find(r => r.name === 'takeoff-mid');
  assert(Math.abs(mid.controls.wingFold - .8394292560660658) < 1e-12, 'exact historical fold phase reached');
  if (historical && rest === 2) assert.deepEqual(mid.intersections, [392, 373],
    'historical source and controller reproduce the original exact cut counts');
  assert(report.rows.every(r => r.intersections.every(n => n === 0)),
    'full sheets do not cross at the pinned sequence (historical source must remain red)');
} finally {
  writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 2));
  await browser.close();
}
