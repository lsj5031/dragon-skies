// Supplementary geometry diagnostic in the loaded game, not visual acceptance.
import puppeteer from 'puppeteer-core';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const out = resolve(process.argv[2]), records = {};
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'],
});
try {
  for (const mode of ['native0', 'lod']) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
    await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
    await page.goto(`http://127.0.0.1:5217/?q=high&vegetation=mature&canopy=jacaranda${mode === 'lod' ? '&jacarandaLOD=branches' : ''}`);
    await page.waitForFunction('window.__ready', { timeout: 90000 });
    records[mode] = await page.evaluate(async () => {
      __pause(true); await __world.map.group.userData.vegetationReady; await __world.collision.assetsReady;
      __setTime(4.5); __pause(true); __teleport(42, __ground(42, 614) + 12, 614, Math.PI);
      const { THREE, camera } = __three;
      const root = __world.map.group.getObjectByName('coastal-vegetation-trial');
      if (root.userData.state.status !== 'loaded') throw Error('Expected loaded game specimen');
      __cam([13, 24, 618], [26, 17, 588]); root.updateMatrixWorld(true);
      let mesh;
      root.children[0].traverse(o => { if (o.material?.name === 'jacaranda_tree_leaves') mesh = o; });
      const positions = mesh.geometry.attributes.position, indices = mesh.geometry.index.array;
      const projected = new Float64Array(positions.count * 2), v = new THREE.Vector3();
      for (let i = 0; i < positions.count; i++) {
        v.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld).project(camera);
        projected[i * 2] = (v.x + 1) * 800; projected[i * 2 + 1] = (1 - v.y) * 450;
      }
      const pixels = new Uint8Array(1600 * 900);
      let area = 0;
      for (let t = 0; t < indices.length; t += 3) {
        const a = indices[t] * 2, b = indices[t + 1] * 2, c = indices[t + 2] * 2;
        const ax = projected[a], ay = projected[a + 1], bx = projected[b], by = projected[b + 1], cx = projected[c], cy = projected[c + 1];
        const signed = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
        area += Math.abs(signed) / 2;
        if (!signed) continue;
        for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy))); y <= Math.min(899, Math.ceil(Math.max(ay, by, cy))); y++)
          for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx))); x <= Math.min(1599, Math.ceil(Math.max(ax, bx, cx))); x++) {
            const ab = (bx - ax) * (y + .5 - ay) - (by - ay) * (x + .5 - ax);
            const bc = (cx - bx) * (y + .5 - by) - (cy - by) * (x + .5 - bx);
            const ca = (ax - cx) * (y + .5 - cy) - (ay - cy) * (x + .5 - cx);
            if ((ab >= 0 && bc >= 0 && ca >= 0) || (ab <= 0 && bc <= 0 && ca <= 0)) pixels[y * 1600 + x] = 1;
          }
      }
      return { triangles: indices.length / 3, coveredPixels: pixels.reduce((n, p) => n + p, 0), projectedTriangleArea: area };
    });
    await page.close();
  }
  assert.deepEqual(records.lod, records.native0);
  writeFileSync(resolve(out, 'coverage.json'), JSON.stringify({ status: 'PASS', records,
    note: 'Geometric projected leaf union in actual game camera. Ignores texture transparency, occlusion and antialiasing. No aesthetic gate.' }, null, 2) + '\n');
  console.log(JSON.stringify(records));
} finally { await browser.close(); }
