// Guards the forest's two-owner lifecycle: the coast scan may compact the
// source instance buffer, and the chunk builder must reproduce every settled
// transform/colour in both the near and far LOD meshes. It also checks the
// broadleaf LOD copies and that each pair selects exactly one mesh, and that a
// woodland camera keeps the near tree.
//
//   node tools/forest-chunk-regression.mjs
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const port = Number(process.env.PORT ?? 5397);
const ping = async () => {
  try { return (await fetch(`http://127.0.0.1:${port}/`)).ok; } catch { return false; }
};

let server = null;
if (!(await ping())) {
  server = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
    { stdio: 'ignore' });
  for (let i = 0; i < 80; i++) {
    await new Promise((resolve) => setTimeout(resolve, 250));
    if (await ping()) break;
  }
  if (!(await ping())) throw new Error(`Vite did not start on ${port}`);
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--enable-gpu', '--use-angle=metal', '--ignore-gpu-blocklist',
    '--enable-unsafe-swiftshader', '--hide-scrollbars', '--mute-audio'],
  protocolTimeout: 120000,
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto(`http://127.0.0.1:${port}/?q=high`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction('window.__ready === true', { timeout: 120000 });
  await page.waitForFunction('!!window.__dragon?.instance?._displayState', { timeout: 120000 });

  const report = await page.evaluate(async () => {
    const map = window.__world.map;
    await map.coast?.ready;
    // The coast owner's .then rebuild is a microtask after its resolve.
    await new Promise((resolve) => setTimeout(resolve, 300));

    const THREE = window.__three.THREE;
    const group = map.group;
    const source = group.getObjectByName('forest');
    const broadleaf = group.getObjectByName('broadleaf');
    const root = group.getObjectByName('forest-chunks');
    const broadleafRoot = group.getObjectByName('broadleaf-chunks');
    const near = [], far = [];
    for (const child of root.children) {
      if (!child.isInstancedMesh) continue;
      (child.name.endsWith('-far') ? far : near).push(child);
    }
    const pairs = [];
    for (let i = 0; i < root.children.length; i += 2) {
      pairs.push([root.children[i], root.children[i + 1]]);
    }

    const matrix = new THREE.Matrix4();
    const color = new THREE.Color();
    const key = (mesh, index) => {
      mesh.getMatrixAt(index, matrix);
      const transform = matrix.elements.map((value) => value.toFixed(5)).join(',');
      if (!mesh.instanceColor) return transform;
      mesh.getColorAt(index, color);
      return transform + '|' + [color.r, color.g, color.b].map((value) => value.toFixed(5)).join(',');
    };
    const inventory = (meshes) => {
      const counts = new Map();
      let total = 0;
      for (const mesh of meshes) {
        for (let i = 0; i < mesh.count; i++) {
          const item = key(mesh, i);
          counts.set(item, (counts.get(item) ?? 0) + 1);
          total++;
        }
      }
      return { counts, total };
    };
    const difference = (a, b) => {
      let missing = 0, extra = 0;
      for (const [item, count] of a) missing += Math.max(0, count - (b.get(item) ?? 0));
      for (const [item, count] of b) extra += Math.max(0, count - (a.get(item) ?? 0));
      return { missing, extra };
    };

    const sourceInventory = inventory([source]);
    const broadleafSourceInventory = inventory([broadleaf]);
    const nearInventory = inventory(near);
    const farInventory = inventory(far);
    const nearDiff = difference(sourceInventory.counts, nearInventory.counts);
    const farDiff = difference(sourceInventory.counts, farInventory.counts);
    const pairCountMismatch = pairs.filter(([n, f]) => n.count !== f.count || !n.isInstancedMesh || !f.isInstancedMesh).length;

    const broadleafNear = [], broadleafFar = [];
    for (const child of broadleafRoot.children) {
      if (!child.isInstancedMesh) continue;
      (child.name.endsWith('-far') ? broadleafFar : broadleafNear).push(child);
    }
    const broadleafPairs = [];
    for (let i = 0; i < broadleafRoot.children.length; i += 2) {
      broadleafPairs.push([broadleafRoot.children[i], broadleafRoot.children[i + 1]]);
    }
    const broadleafChunks = [...broadleafNear, ...broadleafFar];
    const shadows = [...near, ...far, ...broadleafChunks].filter((mesh) => mesh.castShadow || !mesh.receiveShadow).length;
    const triangles = (mesh) => {
      const geometry = mesh.geometry;
      return (geometry.index?.count ?? geometry.attributes.position.count) / 3 * mesh.count;
    };
    const broadleafNearTriangles = broadleafNear.reduce((sum, mesh) => sum + triangles(mesh), 0);
    const broadleafFarTriangles = broadleafFar.reduce((sum, mesh) => sum + triangles(mesh), 0);

    const setCamera = (position, lookAt) => {
      const camera = window.__three.camera;
      camera.position.set(...position);
      camera.lookAt(...lookAt);
    };
    const selection = (lodPairs) => {
      let nearVisible = 0, farVisible = 0, invalid = 0;
      for (const [n, f] of lodPairs) {
        if (n.visible === f.visible) invalid++;
        if (n.visible) nearVisible++;
        if (f.visible) farVisible++;
      }
      return { nearVisible, farVisible, invalid };
    };
    const allSelection = () => ({
      forest: selection(pairs), broadleaf: selection(broadleafPairs),
    });

    setCamera([26, 420, 930], [26, 0, 180]);
    map.update(1 / 120, window.__three.camera);
    const high = allSelection();
    setCamera([26, 150, 800], [26, 20, 620]);
    map.update(1 / 120, window.__three.camera);
    const wood = allSelection();
    setCamera([26, 420, 930], [26, 0, 180]);
    map.update(1 / 120, window.__three.camera);
    const highAgain = allSelection();
    map.update(1 / 120, window.__three.camera);
    const highStable = allSelection();

    return {
      sourceCount: source.count,
      sourceVisible: source.visible,
      nearMeshes: near.length,
      farMeshes: far.length,
      nearInstances: nearInventory.total,
      farInstances: farInventory.total,
      pairCountMismatch,
      sourceToNear: nearDiff,
      sourceToFar: farDiff,
      broadleafCount: broadleaf.count,
      broadleafNearMeshes: broadleafNear.length,
      broadleafFarMeshes: broadleafFar.length,
      broadleafNearInstances: inventory(broadleafNear).total,
      broadleafFarInstances: inventory(broadleafFar).total,
      broadleafSourceToNear: difference(broadleafSourceInventory.counts, inventory(broadleafNear).counts),
      broadleafSourceToFar: difference(broadleafSourceInventory.counts, inventory(broadleafFar).counts),
      broadleafPairCountMismatch: broadleafPairs.filter(([n, f]) => n.count !== f.count || !n.isInstancedMesh || !f.isInstancedMesh).length,
      broadleafNearTriangles,
      broadleafFarTriangles,
      broadleafVisible: broadleaf.visible,
      shadowFlagErrors: shadows,
      high,
      wood,
      highAgain,
      highStable,
    };
  });

  assert.equal(pageErrors.length, 0, `page errors: ${pageErrors.join('; ')}`);
  assert(report.sourceCount > 0, 'forest source is empty');
  assert.equal(report.sourceVisible, false, 'forest source must stay hidden');
  assert.equal(report.nearMeshes, report.farMeshes, 'near/far chunk count differs');
  assert.equal(report.nearInstances, report.sourceCount, 'near chunk population differs from source');
  assert.equal(report.farInstances, report.sourceCount, 'far chunk population differs from source');
  assert.deepEqual(report.sourceToNear, { missing: 0, extra: 0 }, 'near copy is not lossless');
  assert.deepEqual(report.sourceToFar, { missing: 0, extra: 0 }, 'far copy is not lossless');
  assert.equal(report.pairCountMismatch, 0, 'a near/far pair has different populations');
  assert.equal(report.shadowFlagErrors, 0, 'a chunk has wrong shadow flags');
  assert.equal(report.broadleafCount, 380, 'broadleaf population changed');
  assert.equal(report.broadleafNearMeshes, 6, 'broadleaf near chunk count changed');
  assert.equal(report.broadleafFarMeshes, 6, 'broadleaf far chunk count changed');
  assert.equal(report.broadleafNearInstances, report.broadleafCount, 'broadleaf near population differs from source');
  assert.equal(report.broadleafFarInstances, report.broadleafCount, 'broadleaf far population differs from source');
  assert.deepEqual(report.broadleafSourceToNear, { missing: 0, extra: 0 }, 'broadleaf near copy is not lossless');
  assert.deepEqual(report.broadleafSourceToFar, { missing: 0, extra: 0 }, 'broadleaf far copy is not lossless');
  assert.equal(report.broadleafPairCountMismatch, 0, 'a broadleaf LOD pair has different populations');
  assert(report.broadleafFarTriangles < report.broadleafNearTriangles * 0.5,
    'broadleaf far geometry did not halve the triangle cost');
  assert.equal(report.broadleafVisible, false, 'broadleaf source must stay hidden');
  for (const view of ['high', 'wood', 'highAgain', 'highStable']) {
    assert.equal(report[view].forest.invalid, 0, `${view} camera has an invalid forest LOD pair`);
    assert.equal(report[view].broadleaf.invalid, 0, `${view} camera has an invalid broadleaf LOD pair`);
  }
  assert(report.high.forest.farVisible > 0, 'high camera did not select a far forest chunk');
  assert(report.high.broadleaf.farVisible > 0, 'high camera did not select a far broadleaf chunk');
  assert(report.wood.forest.nearVisible > 0, 'woodland camera hid every near forest chunk');
  assert(report.wood.forest.farVisible > 0, 'woodland camera did not keep any distant forest chunk on its far mesh');
  assert(report.wood.broadleaf.nearVisible > 0, 'woodland camera hid every near broadleaf chunk');
  assert(report.highAgain.forest.farVisible > 0, 'high camera lost every far forest chunk after the woodland visit');
  assert(report.highAgain.broadleaf.farVisible > 0, 'high camera lost every far broadleaf chunk after the woodland visit');
  assert.deepEqual(report.highStable, report.highAgain, 'LOD selection oscillates at a fixed camera');

  console.log(`forest-chunk regression: PASS — ${report.sourceCount} conifers in ${report.nearMeshes} near + ${report.farMeshes} far chunks; `
    + `${report.broadleafCount} broadleaf in ${report.broadleafNearMeshes} near + ${report.broadleafFarMeshes} far chunks `
    + `(${report.broadleafNearTriangles} -> ${report.broadleafFarTriangles} tris); `
    + `high ${report.high.forest.farVisible}/${report.high.broadleaf.farVisible} far, `
    + `woodland ${report.wood.forest.farVisible}/${report.wood.broadleaf.farVisible} far`);
} finally {
  await browser.close();
  if (server) server.kill('SIGTERM');
}
