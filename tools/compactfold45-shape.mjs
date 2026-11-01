import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { launch } from './atrium36-browser.mjs';

const origin = process.env.ORIGIN, out = resolve(process.argv[2]);
assert.equal(origin, 'http://127.0.0.1:5289');
mkdirSync(out, { recursive: true });
const browser = await launch();
const watchdog = setTimeout(() => void browser.close(), 480000);
watchdog.unref();
try {
  const page = await browser.newPage();
  await page.goto(origin + '/courtyard35/ATTRIBUTION.md');
  const report = await page.evaluate(async () => {
    const { Dragon } = await import('/src/dragon/dragon.js');
    const { createCompactFoldTrial } = await import('/src/assettrial/compactfold45.js');
    const { createFoldSilhouetteTrial } = await import('/src/assettrial/foldsilhouette44.js');
    const T = await import('/node_modules/three/build/three.module.js');
    const records = [];
    for (const lod of ['near', 'far']) {
      for (const mode of ['original', 'compact', 'fold44']) {
        const d = new Dragon({ lod });
        const trial = mode === 'compact' ? createCompactFoldTrial(d)
          : mode === 'fold44' ? createFoldSilhouetteTrial(d) : null;
        trial?.setEnabled(true);
        d.controls.wingFold = .97;
        d.repose(0);
        const wings = d.wings.map((w, s) => {
          const box = new T.Box3(), v = new T.Vector3();
          const membranes = [w.mem, w.memArm];
          let area = 0;
          for (const m of [w.lead, ...w.fingers, ...membranes]) {
            const g = m.geometry;
            for (let i = 0; i < g.attributes.position.count; i++)
              box.expandByPoint(v.fromBufferAttribute(g.attributes.position, i));
          }
          for (const m of membranes) {
            const g = m.geometry;
            for (let i = 0; i < g.index.count; i += 3)
              area += new T.Triangle(...[0, 1, 2].map(k =>
                new T.Vector3().fromBufferAttribute(g.attributes.position, g.index.getX(i + k)))).getArea();
          }
          const jw = d.rig.j.wings[s], closest = new T.Vector3();
          const bends = jw.fingers.map(f => {
            const line = new T.Line3(f[0], f[3]);
            return Math.max(...f.slice(1, 3).map(p =>
              line.closestPointToPoint(p, true, closest).distanceTo(p)));
          });
          return { min: box.min.toArray(), max: box.max.toArray(),
            size: box.getSize(new T.Vector3()).toArray(), area, bends,
            topology: membranes.map(m => [m.geometry.attributes.position.count, m.geometry.index.count]),
            tips: jw.fingers.map(f => f[3].toArray()) };
        });
        records.push({ lod, mode, wings });
        trial?.dispose();
      }
    }
    const d = new Dragon({ lod: 'near' }), original = d.rig._poseWing;
    const trial = createCompactFoldTrial(d), other = () => {};
    trial.setEnabled(true); d.rig._poseWing = other;
    trial.dispose();
    const respectsNewOwner = d.rig._poseWing === other;
    d.rig._poseWing = original;
    const a = createCompactFoldTrial(d), b = createCompactFoldTrial(d);
    a.setEnabled(true);
    let rejectsConflict = false;
    try { b.setEnabled(true); } catch { rejectsConflict = true; }
    a.dispose(); b.dispose();
    return { records, respectsNewOwner, rejectsConflict };
  });
  writeFileSync(resolve(out, 'shape.json'), JSON.stringify(report, null, 2));
  assert(report.respectsNewOwner && report.rejectsConflict);
  for (const lod of ['near', 'far']) {
    const get = mode => report.records.find(r => r.lod === lod && r.mode === mode);
    const c = get('compact'), o = get('original'), f = get('fold44');
    for (let s = 0; s < 2; s++) {
      assert.deepEqual(c.wings[s].topology, o.wings[s].topology);
      const span = w => Math.max(Math.abs(w.min[0]), Math.abs(w.max[0]));
      assert(span(c.wings[s]) <= span(o.wings[s]) + .015, 'no enlarged original lateral envelope');
      assert(span(c.wings[s]) < span(f.wings[s]) * .8, 'compact compared with fold44 fan');
      assert(c.wings[s].bends.every(n => n > .025), 'five curved digit chains');
      assert(c.wings[s].area > .1, 'real membrane area retained');
    }
  }
  console.log(JSON.stringify({ status: 'PASS', records: report.records.map(r => ({
    lod: r.lod, mode: r.mode, wings: r.wings.map(w => ({ size: w.size, area: w.area, bends: w.bends })),
  })) }));
} finally {
  clearTimeout(watchdog);
  await browser.close();
}
