/** Exact landing11 replay, classifying the rendered tree without changing policy. */
import puppeteer from 'puppeteer-core';
import { mkdirSync, writeFileSync, appendFileSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'],
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  // Observe the original slot before the production loader compacts it.
  await page.setRequestInterception(true);
  page.on('request', async r => {
    if (new URL(r.url()).pathname === '/src/world/map.js') {
      const source = await (await fetch(r.url())).text();
      const marker = '  const coast = import.meta.env';
      assert(source.includes(marker));
      const body = source.replace(marker,
        '  window.__originalTree575 = Array.from(trees.instanceMatrix.array.slice(575 * 16, 576 * 16));\n' + marker);
      writeFileSync(`${out}/served-map.js`, body);
      return r.respond({ status: 200, contentType: 'application/javascript', body });
    }
    return r.continue();
  });
  await page.goto(`http://127.0.0.1:${process.env.PORT || '5220'}/?q=high`);
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  const report = await page.evaluate(async () => {
    __pause(true); __key('h'); __setTime(11); __teleport(120, 70, 400, Math.PI); __key('e');
    for (const dt of [1.5, 4, 14.5, 2]) __setTime(__setTime(0) + dt);
    __key('e');
    for (const dt of [.15, .35, .7, .8]) __setTime(__setTime(0) + dt);
    const { THREE: T, camera, renderer, scene } = __three;
    const { createCollision } = await import('/src/world/collision.js');
    const forest = __world.map.group.getObjectByName('forest');
    // Async coastal placement compacts instance slots. Identify the actual
    // occluder by rendered rays, never assume the archived slot is stable.
    const counts = new Map(), occlusionRay = new T.Raycaster();
    __dragon.instance.group.updateMatrixWorld(true);
    __dragon.instance.group.traverseVisible(o => {
      if (!o.name.startsWith('membrane')) return;
      const a = o.geometry.attributes.position;
      for (let i = 0; i < a.count; i += 23) {
        const v = new T.Vector3().fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld);
        occlusionRay.set(camera.position, v.clone().sub(camera.position).normalize());
        occlusionRay.far = v.distanceTo(camera.position) - .02;
        for (const h of occlusionRay.intersectObject(forest))
          counts.set(h.instanceId, (counts.get(h.instanceId) || 0) + 1);
      }
    });
    const slot = [...counts].sort((a, b) => b[1] - a[1])[0][0];
    const matrix = new T.Matrix4(); forest.getMatrixAt(slot, matrix);
    matrix.premultiply(forest.matrixWorld);
    const geo = forest.geometry, p = geo.attributes.position, color = geo.attributes.color, index = geo.index;
    const wood = [], leaves = [];
    for (let i = 0; i < index.count; i += 3) {
      const ids = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      // map.js explicitly paints trunk/three lower timber collars brown.
      const target = ids.every(v => color.getX(v) / color.getY(v) > 1.4) ? wood : leaves;
      for (const id of ids) target.push(...new T.Vector3().fromBufferAttribute(p, id).applyMatrix4(matrix).toArray());
    }
    const mesh = a => {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(a, 3));
      return new T.Mesh(g);
    };
    const woodMesh = mesh(wood), leafMesh = mesh(leaves);
    const wp = createCollision({ sources: [woodMesh] }), lp = createCollision({ sources: [leafMesh] });
    const woodBounds = new T.Box3().setFromObject(woodMesh);
    const leafBounds = new T.Box3().setFromObject(leafMesh);
    const d = __dragon.instance, points = [], allBounds = new T.Box3(), wingBounds = new T.Box3();
    const woodTriangles = [];
    for (let i = 0; i < wood.length; i += 9) {
      const v = [0, 3, 6].map(j => new T.Vector3(...wood.slice(i + j, i + j + 3)));
      woodTriangles.push({ v, box: new T.Box3().setFromPoints(v) });
    }
    const intersects = (a, b) => {
      const ray = new T.Ray(), direction = new T.Vector3(), hit = new T.Vector3();
      for (const [from, to] of [[a, b], [b, a]]) for (let k = 0; k < 3; k++) {
        direction.copy(from[(k + 1) % 3]).sub(from[k]);
        const length = direction.length();
        if (length < 1e-10) continue;
        ray.set(from[k], direction.multiplyScalar(1 / length));
        if (ray.intersectTriangle(...to, false, hit) && hit.distanceTo(from[k]) <= length + 1e-7) return true;
      }
      return false;
    };
    let timberTriangleIntersections = 0, candidateTrianglePairs = 0;
    d.group.updateMatrixWorld(true);
    const samples = [], containment = { allVertices: 0, woodInside: 0, leafInside: 0, wingWoodInside: 0, wingLeafInside: 0, registeredSolidInside: 0 };
    let minRenderedTerrainVertexClearance = Infinity;
    d.group.traverseVisible(o => {
      if (!o.isMesh || !o.geometry?.attributes.position) return;
      const a = o.geometry.attributes.position;
      const ix = o.geometry.index;
      for (let i = 0, n = ix ? ix.count : a.count; i < n; i += 3) {
        const v = [0, 1, 2].map(j => new T.Vector3().fromBufferAttribute(a, ix ? ix.getX(i + j) : i + j).applyMatrix4(o.matrixWorld));
        const box = new T.Box3().setFromPoints(v);
        if (!box.intersectsBox(woodBounds)) continue;
        for (const tri of woodTriangles) if (box.intersectsBox(tri.box)) {
          candidateTrianglePairs++;
          if (intersects(v, tri.v)) timberTriangleIntersections++;
        }
      }
      for (let i = 0; i < a.count; i++) {
        const v = new T.Vector3().fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld);
        allBounds.expandByPoint(v); points.push(...v.toArray()); containment.allVertices++;
        containment.registeredSolidInside += +__world.collision.insideAbove(v);
        minRenderedTerrainVertexClearance = Math.min(minRenderedTerrainVertexClearance,
          v.y - __world.collision.contactHeight(v.x, v.z));
        const isWing = o.name.startsWith('membrane');
        if (isWing) wingBounds.expandByPoint(v);
        const inWood = woodBounds.containsPoint(v) && wp.insideAbove(v);
        const inLeaf = leafBounds.containsPoint(v) && lp.insideAbove(v);
        containment.woodInside += +inWood; containment.leafInside += +inLeaf;
        if (isWing) {
          containment.wingWoodInside += +inWood; containment.wingLeafInside += +inLeaf;
          if (i % 23 === 0) samples.push({ name: o.name, vertex: i, world: v.toArray(), inWood, inLeaf });
        }
      }
    });
    const ray = new T.Raycaster(), blocked = [];
    for (const s of samples) {
      const v = new T.Vector3(...s.world);
      ray.set(camera.position, v.clone().sub(camera.position).normalize()); ray.far = v.distanceTo(camera.position) - .02;
      const hits = ray.intersectObject(forest);
      if (hits.length) blocked.push({ sample: s, hits: hits.map(h => ({ instance: h.instanceId, face: h.faceIndex })) });
    }
    const f = d.flight, dummy = { position: f.position.clone(), targetAlt: f.targetAlt,
      speed: f.speed, verticalSpeed: f.verticalSpeed, pitch: f.pitch, perched: f.perched, landing: f.landing, state: {} };
    const settledActualWorld = __world.collision.protectObject(d.group.clone(true), dummy);
    renderer.render(scene, camera);
    return { time: __setTime(0), position: d.flight.position.toArray(), camera: [camera.position.toArray(), camera.quaternion.toArray(), camera.fov],
      tree: { archivedSlot: 575, actualRenderedSlot: slot, originalMatrix: window.__originalTree575,
        rayHitSlots: [...counts], matrix: matrix.toArray(), material: { type: forest.material.type, transparent: forest.material.transparent, opacity: forest.material.opacity, alphaTest: forest.material.alphaTest },
        woodTriangles: wood.length / 9, leafTriangles: leaves.length / 9, woodBounds, leafBounds },
      allBounds, wingBounds, containment, samples, blocked, points, timberTriangleIntersections, candidateTrianglePairs,
      minRenderedTerrainVertexClearance, settledActualWorld,
      woodDisjointFullRig: !woodBounds.intersectsBox(allBounds), woodDisjointMembranes: !woodBounds.intersectsBox(wingBounds),
      policy: 'Procedural forest is excluded from solid collision. Native mature rendered trunk only is solid; branch cards and foliage remain passable.' };
  });
  report.poseHash = createHash('sha256').update(JSON.stringify(report.points)).digest('hex'); delete report.points;
  await page.screenshot({ path: `${out}/flight.png` });
  report.pngHash = createHash('sha256').update(readFileSync(`${out}/flight.png`)).digest('hex');
  report.checks = {
    originalTreeIdentity: JSON.stringify(report.tree.originalMatrix) === JSON.stringify(report.tree.matrix),
    exactFlightPose: report.poseHash === 'db470c4a8731f25d21e468d161e9e8fb08dd70de74adda4899f2fcfdadc3100a',
    opaqueCrown: !report.tree.material.transparent && report.tree.material.opacity === 1,
    foliagePenetration: report.containment.wingLeafInside > 0,
    timberClear: !report.containment.woodInside && !report.timberTriangleIntersections,
    actualWorldSettled: !report.containment.registeredSolidInside &&
      (report.settledActualWorld.displacement || 0) < .01 && !report.settledActualWorld.recovering,
    visibilityStillFailed: report.blocked.length === 29,
  };
  writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 2));
  appendFileSync(resolve(out, '../progress.jsonl'), JSON.stringify({ utc: new Date().toISOString(), stage: 'exact-tree575-classified', containment: report.containment, woodDisjointFullRig: report.woodDisjointFullRig }) + '\n');
  console.log(JSON.stringify({ checks: report.checks, containment: report.containment }));
  assert(Object.values(report.checks).every(Boolean), 'exact foliage-only reproduction');
} finally { await browser.close(); }
