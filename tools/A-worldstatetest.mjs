/** Independent cloud byte parity and bounded renderer-geometry lifecycle audit.
 * Uses existing scene hooks. No forced sync and no performance claims.
 */
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const launch = () => puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal'], protocolTimeout: 300000,
});
const errors = [];
async function open(browser, suffix = '') {
  const p = await browser.newPage();
  p.on('pageerror', e => errors.push(e.message));
  await p.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await p.goto(`http://127.0.0.1:5181/?q=high${suffix}`);
  await p.waitForFunction('window.__ready');
  await p.evaluate(() => window.__pause(true));
  // Await async CC0 asset settle (RGBELoader + PMREM swap) before the first
  // snapshot: the gate asserts settled-lifecycle bounds, not the boot transient.
  await p.evaluate(async () => {
    if (window.__renderingReadyPromise) {
      await Promise.race([window.__renderingReadyPromise, new Promise(r => setTimeout(r, 8000))]);
    }
  });
  return p;
}
const clouds = [];
for (const run of [1, 2]) {
  // Distinct browser processes/contexts, not a reload sharing live cloud state.
  const browser = await launch();
  try {
    const p = await open(browser);
    const data = await p.evaluate(() => {
      window.__setTime(6.45);
      const c = window.__three.scene.getObjectByName('clouds');
      const bytes = a => [...new Uint8Array(a.buffer, a.byteOffset, a.byteLength)];
      return { time: window.__setTime(0), position: c.position.toArray(), quaternion: c.quaternion.toArray(),
        matrixWorld: c.matrixWorld.toArray(), instanceCount: c.geometry.instanceCount,
        attributes: Object.fromEntries(Object.entries(c.geometry.attributes).map(([k, a]) =>
          [k, { itemSize: a.itemSize, type: a.array.constructor.name, bytes: bytes(a.array) }])),
        index: bytes(c.geometry.index.array),
        uniforms: Object.fromEntries(Object.entries(c.material.uniforms).map(([k, u]) => [k, u.value.toArray?.() ?? u.value])) };
    });
    const bytes = Buffer.from(JSON.stringify(data));
    clouds.push(bytes);
    writeFileSync(`${out}/cloud-run${run}.json`, bytes);
    console.log(JSON.stringify({ cloudRun: run, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'),
      time: data.time, position: data.position }));
    assert(data.position[0] > 5 && data.time >= 6.45, 'actual accumulated cloud drift was exercised');
  } finally { await browser.close(); }
}
assert(clouds[0].equals(clouds[1]), 'independent cloud transforms, uniforms and raw attribute/index bytes must match');

const browser = await launch();
const snapshots = [];
try {
  const p = await open(browser, '&slice=coastal');
  const snapshot = async phase => {
    const row = await p.evaluate(phase => {
      const { scene, renderer } = window.__three, geos = new Map();
      const visit = (o, path) => {
        const own = `${path}/${o.name || o.type}[${o.parent ? o.parent.children.indexOf(o) : 0}]`;
        if (o.geometry) {
          const g = o.geometry;
          if (!geos.has(g.id)) geos.set(g.id, { id: g.id, uuid: g.uuid, type: g.type,
            vertices: g.attributes.position?.count, indices: g.index?.count, owners: [],
            // Three r180 WebGLGeometries.get attaches this on first upload,
            // removes it on dispose. Cross-check against renderer.info below.
            uploaded: !!g._listeners?.dispose?.some(fn => fn.name === 'onGeometryDispose') });
          geos.get(g.id).owners.push(own);
        }
        for (const child of o.children) visit(child, own);
      };
      visit(scene, '');
      return { phase, time: window.__setTime(0), flightTime: window.__dragon.instance.flight.t,
        info: { ...renderer.info.memory, programs: renderer.info.programs.length },
        geometries: [...geos.values()] };
    }, phase);
    snapshots.push(row);
    assert.equal(row.geometries.filter(g => g.uploaded).length, row.info.geometries,
      'every counted GPU geometry must have a live scene owner');
    console.log(JSON.stringify({ phase, time: row.time, info: row.info, sceneGeometries: row.geometries.length }));
    return row;
  };
  const initial = await snapshot('initial');
  // Same coastal intent as cycle4, rendered at bounded 3s checkpoints.
  // This is resource/culling evidence, NOT a repeat of the real RAF benchmark.
  for (let t = 3; t <= 180; t += 3) {
    await p.evaluate(t => window.__setTime(t), t);
    await snapshot(`coast-${t}`);
  }
  const coast = snapshots.at(-1);
  const initUploaded = new Set(initial.geometries.filter(g => g.uploaded).map(g => g.id));
  const coastAdded = coast.geometries.filter(g => g.uploaded && !initUploaded.has(g.id));
  assert(coastAdded.every(g => initial.geometries.some(old => old.id === g.id)),
    'coast increases must be pre-existing scene geometries, not allocations during flight');
  const cycles = [];
  for (let cycle = 1; cycle <= 4; cycle++) {
    await p.evaluate(() => {
      const w = window.__world;
      for (const place of w.places) {
        window.__travel(place.id);
        window.__setTime(window.__setTime(0) + .2);
      }
      window.__teleport(120, 70, 400, Math.PI);
      window.__key('e'); window.__setTime(window.__setTime(0) + 20);
      if (!window.__dragon.instance.flight.perched) throw new Error('equivalent workload must really perch');
      window.__key('e'); window.__setTime(window.__setTime(0) + 1.2);
      window.__key('a'); window.__setTime(window.__setTime(0) + 2.5); window.__key('a', false);
      window.__key('f'); window.__key('r'); window.__setTime(window.__setTime(0) + 2);
      window.__key('f', false); window.__setTime(window.__setTime(0) + 1);
      window.__travel('scavengerRain');
      window.__setTime(window.__setTime(0) + .1);
    });
    cycles.push(await snapshot(`equivalent-workload-${cycle}`));
  }
  const warmed = cycles[0].geometries.filter(g => g.uploaded).map(g => g.id);
  for (const row of cycles.slice(1)) {
    assert.deepEqual(row.geometries.filter(g => g.uploaded).map(g => g.id), warmed,
      'repeated equivalent workload must retain exactly the same GPU geometry IDs');
    assert.equal(row.geometries.length, initial.geometries.length, 'no accumulating scene geometry allocations');
    assert.equal(row.info.textures, cycles[0].info.textures);
    assert.equal(row.info.programs, cycles[0].info.programs);
  }
  const result = { coastDelta: coast.info.geometries - initial.info.geometries, coastAdded,
    cycleCounts: cycles.map(r => r.info), snapshots, errors,
    limitation: 'headless fixed-step culling/resource audit, 4 equivalent workloads, not indefinite leak or display performance proof' };
  writeFileSync(`${out}/resources.json`, JSON.stringify(result, null, 2));
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ passed: true, coastDelta: result.coastDelta, coastAdded: coastAdded.map(g => ({ id: g.id, type: g.type, owners: g.owners })),
    cycleCounts: result.cycleCounts }));
} finally {
  writeFileSync(`${out}/resource-progress.json`, JSON.stringify({ snapshots, errors }, null, 2));
  await browser.close();
}
