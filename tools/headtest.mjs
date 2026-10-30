/** Actual merged dentition: front canines, complete rows and jaw ownership.
 * Run: node tools/headtest.mjs OUT (existing preview5175).
 */
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const args = process.argv.slice(2);
const urlArg = args.find(a => /^https?:\/\//.test(a));
const outArg = args.find(a => !a.startsWith('--') && !/^https?:\/\//.test(a));
const out = resolve(outArg ?? 'shots/head');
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
  const rows = await page.evaluate(() => {
    window.__pause(true);
    const d = window.__dragon.instance, T = window.__three.THREE;
    const ivory = new T.Color('#fbf3e2'), rows = [];
    d.headGroup.traverse(mesh => {
      if (!mesh.isMesh || !mesh.material.color?.equals(ivory)) return;
      const geo = mesh.geometry, pos = geo.attributes.position;
      // Connected indexed components, not an assumed per-tooth vertex stride.
      const parents = Array.from({ length: pos.count }, (_, i) => i);
      const root = i => {
        while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; }
        return i;
      };
      for (let i = 0; i < geo.index.count; i += 3) {
        const a = root(geo.index.getX(i));
        for (let j = 1; j < 3; j++) parents[root(geo.index.getX(i + j))] = a;
      }
      const components = new Map();
      for (let i = 0; i < pos.count; i++) {
        const key = root(i);
        if (!components.has(key)) components.set(key, []);
        components.get(key).push(new T.Vector3().fromBufferAttribute(pos, i));
      }
      const teeth = [...components.values()].map(points => {
        const box = new T.Box3().setFromPoints(points);
        return { center: box.getCenter(new T.Vector3()).toArray(),
          size: box.getSize(new T.Vector3()).length() };
      });
      const sides = [-1, 1].map(side => {
        const row = teeth.filter(t => t.center[0] * side > 0).sort((a, b) => a.center[2] - b.center[2]);
        const third = Math.floor(row.length / 3);
        return { side, count: row.length, teeth: row,
          rearPeak: Math.max(...row.slice(0, third).map(t => t.size)),
          frontPeak: Math.max(...row.slice(-third).map(t => t.size)) };
      });
      rows.push({ jaw: mesh.parent === d.jawPivot ? 'lower' : 'upper',
        attached: mesh.parent === d.jawPivot || mesh.parent === d.headGroup,
        visible: mesh.visible && mesh.material.visible && mesh.material.opacity === 1,
        vertices: pos.count, faces: geo.index.count / 3, sides });
    });
    return rows;
  });
  writeFileSync(`${out}/results.json`, JSON.stringify({ rows, errors }, null, 2));
  console.log(JSON.stringify({ rows: rows.map(r => ({ ...r, sides: r.sides.map(({ teeth, ...s }) => s) })), errors }));
  assert.equal(errors.length, 0, 'real app has no page errors');
  assert.equal(rows.length, 2, 'both complete merged tooth meshes exist');
  for (const row of rows) {
    assert(row.attached && row.visible, 'complete teeth stay attached to their actual moving jaw');
    assert(row.sides.every(s => s.count === (row.jaw === 'upper' ? 12 : 11)), 'all teeth remain on both sides');
    assert(row.sides.every(s => s.frontPeak > s.rearPeak), 'front canines lead the tooth silhouette, not rear-corner fangs');
    assert(row.sides.every(s => s.teeth.every(t => Number.isFinite(t.size) && t.size > .01)), 'finite, noncollapsed teeth');
  }
} finally { await browser.close(); }
