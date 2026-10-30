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

  const openState = await page.evaluate(async () => {
    const d = window.__dragon.instance;
    const { renderer, scene, camera } = window.__three;
    window.__pose({ jaw: 1, neckPitch: 0.4, neckYaw: -0.35, headPitch: 0.25, headYaw: -0.2 });
    renderer.render(scene, camera);
    const openJaw = d.jawPivot.rotation.x;
    const headPos1 = d.headGroup.position.toArray();
    const headQuat1 = d.headGroup.quaternion.toArray();

    // Verify repeated loadHeadAsset disposes old head geometries and reuses shared materials/textures
    const memBefore = { ...renderer.info.memory };
    const reloadRes = await d.loadHeadAsset('/shots/dragon-head-export.glb');
    window.__pose({ jaw: 1, neckPitch: 0.4, neckYaw: -0.35, headPitch: 0.25, headYaw: -0.2 });
    renderer.render(scene, camera);
    const memAfter = { ...renderer.info.memory };

    // Verify pre-attach validation rejects a corrupt candidate (NaN vertex position) without mutating active head
    const activeHead = d.headGroup;
    const activeJaw = d.jawPivot;
    const badRoot = activeHead.clone(true);
    let corruptedMesh = null;
    badRoot.traverse((m) => {
      if (!corruptedMesh && m.isMesh) {
        m.geometry = m.geometry.clone();
        m.geometry.attributes.position.array[0] = Number.NaN;
        corruptedMesh = m.name;
      }
    });
    let rejectedError = null;
    try {
      d.attachHeadGroup(badRoot, 'bad://nan');
    } catch (err) {
      rejectedError = err?.message || String(err);
    }
    const activeHeadUnchanged = d.headGroup === activeHead && d.jawPivot === activeJaw;

    return {
      openJaw,
      headPos1,
      headQuat1,
      reloadStatus: reloadRes.status,
      memBefore,
      memAfter,
      rejectedError,
      activeHeadUnchanged,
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
      error: d.headAssetError,
      headTris,
      jawAngle: d.jawPivot.rotation.x,
    };
  });
  if (outDir) await page.screenshot({ path: `${outDir}/03-head-fallback-missing.png` });

  // 3. Graceful fallback on corrupt data URI + bounded timeout check
  await page.goto(`${baseUrl}/?q=high&head=data:application/octet-stream;base64,bm90LWEtZ2xi&cam=head`, {
    waitUntil: 'domcontentloaded',
  });
  await page.waitForFunction('window.__ready === true', { timeout: 20000 });
  const corruptFallback = await page.evaluate(async () => {
    const d = window.__dragon.instance;
    const corruptStatus = d.headAssetStatus;
    const corruptError = d.headAssetError;
    const hasJawPivot = Boolean(d.jawPivot && d.jawPivot.parent === d.headGroup);

    // Test bounded AbortController timeout against a stalled fetch
    const origFetch = window.fetch;
    window.fetch = (_url, opts) => new Promise((_resolve, reject) => {
      opts?.signal?.addEventListener('abort', () => {
        const e = new Error('The operation was aborted.');
        e.name = 'AbortError';
        reject(e);
      });
    });
    let timeoutRes;
    try {
      timeoutRes = await d.loadHeadAsset('/stalled-head.glb', { timeoutMs: 120 });
    } finally {
      window.fetch = origFetch;
    }

    return {
      status: corruptStatus,
      error: corruptError,
      hasJawPivot,
      timeoutStatus: timeoutRes?.status,
      timeoutError: d.headAssetError,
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
  assert.equal(openState.reloadStatus, 'loaded', 'repeated loadHeadAsset succeeds');
  assert.equal(openState.memAfter.geometries, openState.memBefore.geometries, 'repeated loadHeadAsset disposes old head geometries (zero geometry leak)');
  assert.equal(openState.memAfter.textures, openState.memBefore.textures, 'repeated loadHeadAsset reuses head textures (zero texture leak)');
  assert.equal(openState.activeHeadUnchanged, true, 'corrupt NaN mesh candidate is rejected before mutating active headGroup/jawPivot');
  assert(openState.rejectedError && openState.rejectedError.includes('non-finite'), 'rejected candidate reports descriptive non-finite coordinate error');
  assert.equal(missingFallback.status, 'fallback', 'missing .glb URL falls back cleanly to procedural head');
  assert(
    missingFallback.error && (missingFallback.error.includes('404') || missingFallback.error.includes('invalid glTF/GLB header')),
    'missing .glb fallback preserves diagnostic reason in headAssetError'
  );
  assert.equal(missingFallback.headTris, 35064, 'procedural fallback head remains intact');
  assert.equal(corruptFallback.status, 'fallback', 'corrupt .glb data falls back cleanly to procedural head');
  assert(corruptFallback.error && corruptFallback.error.includes('invalid'), 'corrupt .glb fallback preserves header diagnostic in headAssetError');
  assert.equal(corruptFallback.hasJawPivot, true, 'procedural fallback jawPivot remains bound');
  assert.equal(corruptFallback.timeoutStatus, 'fallback', 'stalled fetch aborts cleanly after timeoutMs and falls back');
  assert(corruptFallback.timeoutError && corruptFallback.timeoutError.includes('Timed out after 120ms'), 'timeout fallback preserves timeout diagnostic in headAssetError');
} finally {
  await browser.close();
  if (!hadDevGlb) rmSync(devGlbPath, { force: true });
  if (!outDir) rmSync(tmpDir, { recursive: true, force: true });
}
