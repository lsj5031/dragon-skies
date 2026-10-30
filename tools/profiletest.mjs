/** Live muzzle contour, fitted nostrils and front-jaw clearance. OUT required. */
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const args = process.argv.slice(2);
const urlArg = args.find(a => /^https?:\/\//.test(a));
const outArg = args.find(a => !a.startsWith('--') && !/^https?:\/\//.test(a));
const out = resolve(outArg ?? 'shots/profile');
const targetUrl = urlArg ? (urlArg.includes('?') ? urlArg : `${urlArg.replace(/\/$/, '')}/?q=high`) : 'http://127.0.0.1:5175/?q=high';
mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal'],
});
try {
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(targetUrl);
  await page.waitForFunction('window.__ready');
  const result = await page.evaluate(() => {
    window.__pause(true); window.__setTime(7);
    const d = window.__dragon.instance, T = window.__three.THREE;
    const skull = d.headGroup.children[0], jaw = d.jawPivot.children[0];
    const triangles = (mesh, transform) => {
      const g = mesh.geometry, faces = [];
      for (let i = 0; i < g.index.count; i += 3) {
        const p = [0, 1, 2].map(k => {
          const v = new T.Vector3().fromBufferAttribute(g.attributes.position, g.index.getX(i + k));
          return transform ? v.applyMatrix4(transform) : v;
        });
        faces.push({ p, box: new T.Box3().setFromPoints(p) });
      }
      return faces;
    };
    const skin = triangles(skull), ray = new T.Ray(), hit = new T.Vector3();
    const section = z => {
      const ys = [];
      ray.set(new T.Vector3(0, 1, z), new T.Vector3(0, -1, 0));
      for (const { p } of skin) if (ray.intersectTriangle(...p, false, hit)) ys.push(hit.y);
      return { z, roof: Math.max(...ys), bite: Math.min(...ys), depth: Math.max(...ys) - Math.min(...ys) };
    };
    const sections = [.46, .6, .74, .84].map(section);
    const nostril = d.headGroup.children.find(m => m.isMesh && m.material.color?.equals(new T.Color('#4a3020')));
    // Find the nose slits by their actual material, not their merged vertex stride.
    const nostrilGaps = [];
    if (nostril) for (const side of [-1, 1]) {
      const pos = nostril.geometry.attributes.position, center = new T.Vector3();
      let count = 0;
      for (let i = 0; i < pos.count; i++) {
        const p = new T.Vector3().fromBufferAttribute(pos, i);
        if (p.x * side > 0) { center.add(p); count++; }
      }
      center.divideScalar(count);
      let gap = Infinity;
      for (const { p } of skin) {
        new T.Triangle(...p).closestPointToPoint(center, hit);
        gap = Math.min(gap, hit.distanceTo(center));
      }
      nostrilGaps.push(gap);
    }
    const dir = new T.Vector3(), bary = new T.Vector3();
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
    const poses = [];
    for (const jawControl of [0, .72, 1]) {
      window.__pose({ jaw: jawControl }); d.group.updateMatrixWorld(true);
      const transform = d.headGroup.matrixWorld.clone().invert().multiply(jaw.matrixWorld);
      const lower = triangles(jaw, transform);
      let intersections = 0;
      // The buried hinge is an attachment, not a free surface. Check the muzzle.
      for (const a of skin.filter(f => f.box.min.z > .4)) for (const b of lower) {
        if (a.box.intersectsBox(b.box) && (cuts(a.p, b.p) || cuts(b.p, a.p))) intersections++;
      }
      poses.push({ jawControl, angle: d.jawPivot.rotation.x, intersections });
    }
    // Preserve actual attachment geometry for a before/after comparison, not a golden snapshot test.
    const attachments = [];
    d.headGroup.traverse(m => {
      if (m.isMesh && m !== skull && m !== nostril && m !== d.headGroup.children[1]) {
        attachments.push(Array.from(m.geometry.attributes.position.array));
      }
    });
    return { sections, nostrilGaps, poses, attachments };
  });
  writeFileSync(`${out}/results.json`, JSON.stringify({ ...result, errors }, null, 2));
  const { attachments, ...summary } = result;
  console.log(JSON.stringify({ ...summary, errors }));
  assert.equal(errors.length, 0);
  assert(result.sections.every(s => Number.isFinite(s.depth) && s.depth > 0));
  assert(result.sections.at(-1).depth < result.sections[0].depth * .86,
    'muzzle roof tapers toward the blunt nose instead of staying a parallel slab');
  assert.equal(result.nostrilGaps.length, 2, 'both fitted nostrils exist');
  assert(result.nostrilGaps.every(g => g < .012), 'nostril centers remain seated on the changed contour');
  assert(result.poses.every(p => p.intersections === 0), 'front jaw skin never pierces the skull at rest or open');
  assert(result.poses[2].angle > result.poses[0].angle + .4, 'the check actually opens the moving jaw');
} finally { await browser.close(); }
