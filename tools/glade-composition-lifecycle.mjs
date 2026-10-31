/** Real game placement, unchanged passable collision policy, teardown/reload. */
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const hash = x => createHash('sha256').update(JSON.stringify(x)).digest('hex');
const report = { cases: [], pass: false, scope: 'Static instance generation, not solid-tree penetration or indefinite leak proof' };
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { window.requestAnimationFrame = () => 0; });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  const snapshots = [];
  for (const flag of ['', '&glade=trial', '&glade=trial', '&glade=invalid', '']) {
    await page.goto(`http://127.0.0.1:${process.env.PORT || 5234}/?q=high${flag}`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
    const s = await page.evaluate(async () => {
      await __world.collision.assetsReady;
      const { THREE: T, renderer, scene, camera } = __three, c = __world.collision;
      const trees = __world.map.group.getObjectByName('forest'), m = new T.Matrix4(), matrices = [];
      for (let i = 0; i < trees.count; i++) { trees.getMatrixAt(i, m); matrices.push(m.toArray()); }
      const geometry = Object.fromEntries(Object.entries(trees.geometry.attributes).map(([k, a]) => [k, Array.from(a.array)]));
      geometry.index = Array.from(trees.geometry.index.array);
      renderer.render(scene, camera);
      const snapshot = { matrices, geometry, colors: Array.from(trees.instanceColor.array.slice(0, trees.count * 3)),
        count: trees.count, trial: __world.map.group.userData.gladeTrial ?? null,
        material: { type: trees.material.type, roughness: trees.material.roughness, metalness: trees.material.metalness,
          transparent: trees.material.transparent, opacity: trees.material.opacity, visible: trees.visible },
        collision: { triangles: c.triCount, components: c.componentCount, cells: c.cellCount,
          sameOwner: c === __dragon.instance.flight.collision,
          probes: [[127.62135, 18, 361.43265], [148, 18, 354], [130.543,18,365.82312], [149,18,378]].map(p => c.nearest(new T.Vector3(...p), 8)) },
        memory: { ...renderer.info.memory } };
      // Teardown the actual page's Three resources before reloading. The trial
      // owns no extra resources, callbacks, async work or registry handles.
      const resources = new Set();
      scene.traverse(o => {
        if (o.geometry) resources.add(o.geometry);
        for (const material of [o.material].flat().filter(Boolean)) {
          resources.add(material);
          for (const v of Object.values(material)) if (v?.isTexture) resources.add(v);
        }
      });
      let disposed = 0;
      for (const r of resources) { r.addEventListener('dispose', () => disposed++); r.dispose(); }
      renderer.renderLists.dispose(); renderer.dispose(); renderer.forceContextLoss();
      snapshot.disposal = { resources: resources.size, events: disposed };
      return snapshot;
    });
    snapshots.push(s);
    report.cases.push({ flag, ...s, matrices: undefined, geometry: hash(s.geometry), colors: hash(s.colors),
      matrixHash: hash(s.matrices) });
  }
  const [off, trial, reloaded, invalid, restored] = snapshots;
  const changes = off.matrices.flatMap((a, i) => JSON.stringify(a) === JSON.stringify(trial.matrices[i]) ? [] : [i]);
  assert.equal(changes.length, 2, 'exactly two existing trees move, below the three-move cap');
  const moves = [[127.62135,361.43265,148,354],[130.54300,365.82312,149,378]];
  for (const id of changes) {
    const a=off.matrices[id],b=trial.matrices[id];
    const move=moves.find(([x,z])=>Math.abs(a[12]-x)<.001 && Math.abs(a[14]-z)<.001);
    assert(move,'only witnessed spatial trees move');
    assert.equal(b[12],move[2]);assert.equal(b[14],move[3]);
    for (let i=0;i<16;i++) if (![12,13,14].includes(i)) assert.equal(a[i],b[i],'no shape/rotation change');
  }
  assert.equal(off.count,1665,'global rendered density retained');
  for (const s of snapshots) {
    assert.deepEqual(s.geometry, off.geometry); assert.deepEqual(s.colors, off.colors);
    assert.equal(s.count, off.count); assert.deepEqual(s.material, off.material);
    assert.deepEqual(s.collision, off.collision, 'no phantom/stale solid registration for passable forest');
    assert.deepEqual(s.memory, off.memory, 'no trial-owned GPU allocations');
    assert.equal(s.disposal.events, s.disposal.resources, 'all enumerated actual resources dispose');
  }
  assert.deepEqual(reloaded.matrices, trial.matrices);
  assert.deepEqual(invalid.matrices, off.matrices); assert.deepEqual(restored.matrices, off.matrices);
  assert.equal(off.trial, null); assert(trial.trial);
  assert.deepEqual(errors, []);
  report.changedInstances = changes; report.pass = true;
  console.log('PASS: two translations, unchanged geometry/colors/count/collision, real disposal and reload/default fallback');
} finally {
  writeFileSync(process.argv[2], JSON.stringify(report, null, 2)); await browser.close();
}
