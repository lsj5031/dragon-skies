/** Actual fan/arm intersections. --expanded reproduces an unresolved mid-unfold crossing. */
import puppeteer from 'puppeteer-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal'],
});
const rows = [];
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:5175/?q=high${process.argv.includes('--diagnose') ? '#diagnose' : ''}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready');
  await page.evaluate(() => { window.__pause(true); window.__teleport(120, 70, 400, Math.PI); window.__key('e'); });
  const expanded = process.argv.includes('--expanded') || process.argv.includes('--diagnose');
  const phases = expanded ? [['approach-early', 1.5], ['approach-mid', 1.5], ['approach', 2.5],
    ['perch', 14.5], ['rest', 2], ['takeoff-start', .05], ['takeoff-1', .10],
    ['takeoff-mid', .15], ['takeoff-2', .20], ['takeoff-late', .30], ['takeoff-3', .40], ['flight', .80]]
    : [['approach', 5.5], ['perch', 14.5], ['takeoff-1', .15], ['takeoff-2', .35], ['takeoff-3', .7]];
  for (const [name, dt] of phases) {
    if (name === (expanded ? 'takeoff-start' : 'takeoff-1')) await page.evaluate(() => window.__key('e'));
    const row = await page.evaluate(({ name, dt }) => {
      window.__setTime(window.__setTime(0) + dt);
      const d = window.__dragon.instance, T = window.__three.THREE;
      const triangles = membrane => {
        const geo = membrane.geometry;
        const faces = [];
        for (let i = 0; i < geo.index.count; i += 3) {
          const p = [0, 1, 2].map(k => new T.Vector3().fromBufferAttribute(geo.attributes.position, geo.index.getX(i + k)));
          faces.push({ p, box: new T.Box3().setFromPoints(p),
            panel: Math.floor(geo.index.getX(i) / membrane.spans / membrane.cols) });
        }
        return faces;
      };
      const ray = new T.Ray(), dir = new T.Vector3(), hit = new T.Vector3(), bary = new T.Vector3();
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
      const intersect = () => d.wings.map(w => {
        const fan = triangles(w.mem), arm = triangles(w.memArm);
        let count = 0;
        const panels = {};
        const pos = w.mem.geometry.attributes.position, base = (w.mem.totalCols - 1) * w.mem.spans;
        const hinge = new T.Line3(new T.Vector3().fromBufferAttribute(pos, base),
          new T.Vector3().fromBufferAttribute(pos, base + w.mem.spans - 1));
        const closest = new T.Vector3();
        let maxHingeDistance = 0;
        for (const a of fan) for (const b of arm) {
          if (a.box.intersectsBox(b.box) && (cuts(a.p, b.p) || cuts(b.p, a.p))) {
            count++;
            panels[a.panel] = (panels[a.panel] ?? 0) + 1;
            hinge.closestPointToPoint(hit, true, closest);
            maxHingeDistance = Math.max(maxHingeDistance, closest.distanceTo(hit));
          }
        }
        return { count, panels, maxHingeDistance };
      });
      const intersections = intersect();
      let diagnostic;
      if (name === 'takeoff-mid' && location.hash === '#diagnose') {
        d.repose(0);
        const noLag = intersect();
        for (const w of d.wings) for (const mem of [w.mem, w.memArm]) {
          const update = mem.update;
          mem.update = function (ribs, o) { return update.call(this, ribs, { ...o, sag: 0, ripple: 0, scallop: 0 }, 0); };
        }
        d.repose(0);
        diagnostic = { noLag, flat: intersect() };
      }
      window.__view('three', 14);
      return { name, fold: d.controls.wingFold, intersections, diagnostic };
    }, { name, dt });
    rows.push(row);
    console.log(JSON.stringify(row));
    await page.screenshot({ path: `${out}/${name}.png` });
  }
  writeFileSync(`${out}/results.json`, JSON.stringify(rows, null, 2));
  assert(rows.every(r => r.intersections.every(n => n.count === 0)), 'fan and arm webs must not pierce each other');
} finally { await browser.close(); }
