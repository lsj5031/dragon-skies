/**
 * T3.1 Tier B verification:
 *   1. Deterministic in-repo .glb export via tools/export-head.mjs (no Blender required)
 *   2. ?head=glb GLTFLoader import + DragonRig binding (headGroup + jawPivot.rotation.x)
 *   3. Graceful fallback to the procedural head on missing or corrupt .glb assets
 *
 * Run: node tools/headglbtest.mjs [url] [outDir]
 */
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { exportHeadGlb } from './export-head.mjs';

const baseUrl = process.argv[2] || 'http://127.0.0.1:5175';
const outDir = process.argv[3] ? resolve(process.argv[3]) : null;
if (outDir) mkdirSync(outDir, { recursive: true });

const tmpDir = outDir || resolve('shots/.tmp-headglb');
mkdirSync(tmpDir, { recursive: true });

const exportA = await exportHeadGlb(`${tmpDir}/dragon-head-export.glb`);
const exportB = await exportHeadGlb(`${tmpDir}/dragon-head-export-verify.glb`);
const bufA = readFileSync(exportA.outPath);
const bufB = readFileSync(exportB.outPath);
const byteIdentical = Buffer.compare(bufA, bufB) === 0;
rmSync(exportB.outPath, { force: true });

assert.equal(exportA.magic, 'glTF', 'exported binary has valid glTF magic header');
assert.equal(exportA.version, 2, 'exported binary uses glTF 2.0');
assert(byteIdentical, 'two consecutive exports produce byte-identical .glb binaries');
assert.equal(exportA.meshCount, 13, 'all 13 head sub-meshes exported');
assert.equal(exportA.totalTriangles, 35064, 'head triangle budget preserved in .glb');
assert.deepEqual(
  exportA.jawPivotPos.map((v) => Number(v.toFixed(4))),
  exportA.expectedJawPivotPos.map((v) => Number(v.toFixed(4))),
  'jawPivot remains hinged at (0, JAW_PIVOT_Y, 0.140)'
);

const devGlbPath = resolve('shots/dragon-head-export.glb');
const hadDevGlb = existsSync(devGlbPath);
writeFileSync(devGlbPath, bufA);

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--window-size=1440,900', '--enable-gpu', '--use-angle=metal'],
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));

  // 1. Valid ?head=glb load + DragonRig pose & jaw animation
  await page.goto(`${baseUrl}/?q=high&head=glb`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready === true', { timeout: 20000 });
  await new Promise((r) => setTimeout(r, 380));
  await page.keyboard.press('h');
  const loadedState = await page.evaluate(() => {
    window.__pause(true);
    window.__setTime(1);
    const d = window.__dragon.instance;
    window.__pose({ jaw: 0 });
    const closedJaw = d.jawPivot.rotation.x;
    const headPos0 = d.headGroup.position.toArray();
    let headTris = 0;
    let meshCount = 0;
    d.headGroup.traverse((m) => {
      if (!m.isMesh) return;
      meshCount++;
      const g = m.geometry;
      headTris += g.index ? g.index.count / 3 : g.attributes.position.count / 3;
    });
    return {
      status: d.headAssetStatus,
      url: d.headAssetUrl,
      headName: d.headGroup.name,
      jawName: d.jawPivot.name,
      jawParentIsHead: d.jawPivot.parent === d.headGroup,
      meshCount,
      headTris,
      closedJaw,
      headPos0,
    };
  });
  if (outDir) await page.screenshot({ path: `${outDir}/01-head-glb-loaded.png` });

  const openState = await page.evaluate(() => {
    const d = window.__dragon.instance;
    window.__pose({ jaw: 1, neckPitch: 0.4, neckYaw: -0.35, headPitch: 0.25, headYaw: -0.2 });
    if (window.__render) window.__render();
    return {
      openJaw: d.jawPivot.rotation.x,
      headPos1: d.headGroup.position.toArray(),
      headQuat1: d.headGroup.quaternion.toArray(),
    };
  });
  if (outDir) await page.screenshot({ path: `${outDir}/02-head-glb-open-jaw.png` });

  // 2. Graceful fallback on missing asset (?head=/nonexistent-head.glb)
  await page.goto(`${baseUrl}/?q=high&head=/nonexistent-head.glb`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready === true', { timeout: 20000 });
  await new Promise((r) => setTimeout(r, 380));
  await page.keyboard.press('h');
  const missingFallback = await page.evaluate(() => {
    window.__pause(true);
    window.__setTime(1);
    const d = window.__dragon.instance;
    window.__pose({ jaw: 0.6 });
    let headTris = 0;
    d.headGroup.traverse((m) => {
      if (!m.isMesh) return;
      const g = m.geometry;
      headTris += g.index ? g.index.count / 3 : g.attributes.position.count / 3;
    });
    return {
      status: d.headAssetStatus,
      headTris,
      jawAngle: d.jawPivot.rotation.x,
    };
  });
  if (outDir) await page.screenshot({ path: `${outDir}/03-head-fallback-missing.png` });

  // 3. Graceful fallback on corrupt data URI (?head=data:application/octet-stream;base64,bm90LWEtZ2xi)
  await page.goto(`${baseUrl}/?q=high&head=data:application/octet-stream;base64,bm90LWEtZ2xi&cam=head`, {
    waitUntil: 'domcontentloaded',
  });
  await page.waitForFunction('window.__ready === true', { timeout: 20000 });
  const corruptFallback = await page.evaluate(() => {
    const d = window.__dragon.instance;
    return {
      status: d.headAssetStatus,
      hasJawPivot: Boolean(d.jawPivot && d.jawPivot.parent === d.headGroup),
    };
  });

  const report = {
    export: {
      byteLength: exportA.byteLength,
      magic: exportA.magic,
      version: exportA.version,
      byteIdentical,
      meshCount: exportA.meshCount,
      totalVertices: exportA.totalVertices,
      totalTriangles: exportA.totalTriangles,
      jawPivotPos: exportA.jawPivotPos,
    },
    loadedState,
    openState,
    missingFallback,
    corruptFallback,
    errors,
  };
  if (outDir) writeFileSync(`${outDir}/results.json`, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));

  assert.equal(errors.length, 0, 'zero page errors across load and fallback paths');
  assert.equal(loadedState.status, 'loaded', '?head=glb loads exported .glb asset');
  assert.equal(loadedState.jawParentIsHead, true, 'imported jawPivot is attached to imported headGroup');
  assert.equal(loadedState.meshCount, 13, 'imported headGroup preserves all 13 named meshes');
  assert.equal(loadedState.headTris, 35064, 'imported headGroup preserves all 35,064 triangles');
  assert(openState.openJaw > loadedState.closedJaw + 0.4, 'DragonRig drives imported jawPivot.rotation.x');
  assert.notDeepEqual(openState.headPos1, loadedState.headPos0, 'DragonRig drives imported headGroup.position');
  assert.equal(missingFallback.status, 'fallback', 'missing .glb URL falls back cleanly to procedural head');
  assert.equal(missingFallback.headTris, 35064, 'procedural fallback head remains intact');
  assert.equal(corruptFallback.status, 'fallback', 'corrupt .glb data falls back cleanly to procedural head');
  assert.equal(corruptFallback.hasJawPivot, true, 'procedural fallback jawPivot remains bound');
} finally {
  await browser.close();
  if (!hadDevGlb) rmSync(devGlbPath, { force: true });
  if (!outDir) rmSync(tmpDir, { recursive: true, force: true });
}
