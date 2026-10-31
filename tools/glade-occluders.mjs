/** Actual original sightlines only. No alternative cameras or scoring. */
import puppeteer from 'puppeteer-core';
import { writeFileSync } from 'node:fs';
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { window.requestAnimationFrame = () => 0; });
  await page.goto(`http://127.0.0.1:${process.env.PORT || 5232}/?q=high`);
  await page.waitForFunction('window.__ready', { polling: 100 });
  await page.evaluate(() => {
    __pause(true); __key('h'); __setTime(11); __teleport(120, 70, 400, Math.PI); __key('e');
    for (const dt of [1.5, 4, 14.5, 2]) __setTime(__setTime(0) + dt);
    __key('e');
    for (const dt of [.15, .35, .7, .8]) __setTime(__setTime(0) + dt);
  });
  const report = await page.evaluate(() => {
    const { THREE: T, camera } = __three, d = __dragon.instance;
    const forest = __world.map.group.getObjectByName('forest'), world = [__world.map.group, __world.marks.group, __world.rocks.mesh];
    const ray = new T.Raycaster(), p = new T.Vector3(), hits = [], matrix = new T.Matrix4();
    d.group.updateMatrixWorld(true);
    d.group.traverseVisible(o => {
      if (!o.isMesh || !o.name.startsWith('membrane')) return;
      const a = o.geometry.attributes.position;
      for (let i = 0; i < a.count; i += 23) {
        p.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld);
        ray.set(camera.position, p.clone().sub(camera.position).normalize()); ray.far = camera.position.distanceTo(p) - .02;
        const hit = ray.intersectObjects(world, true)[0];
        if (hit) hits.push({ mesh: o.name, vertex: i, object: hit.object.name, instanceId: hit.instanceId,
          point: hit.point.toArray(), target: p.toArray() });
      }
    });
    const ids = [...new Set(hits.filter(h => h.object === 'forest').map(h => h.instanceId))];
    return { time: __setTime(0), hits, trees: ids.map(id => {
      forest.getMatrixAt(id, matrix);
      return { id, matrix: matrix.toArray(), position: new T.Vector3().setFromMatrixPosition(matrix).toArray() };
    }), nearby: Array.from({ length: forest.count }, (_, id) => {
      forest.getMatrixAt(id, matrix); const p = new T.Vector3().setFromMatrixPosition(matrix);
      return { id, position: p.toArray() };
    }).filter(t => Math.hypot(t.position[0] - 130, t.position[2] - 375) < 40),
    collision: { triangles: __world.collision.triCount, policy: 'procedural forest intentionally passable' } };
  });
  writeFileSync(process.argv[2], JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
} finally { await browser.close(); }
