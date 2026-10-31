import assert from 'node:assert/strict';
import * as THREE from 'three';
import puppeteer from 'puppeteer-core';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createCollision } from '../src/world/collision.js';

const out = resolve(process.argv[2]);
const report = {};
const terrain = new THREE.Mesh(new THREE.PlaneGeometry(200, 200));
terrain.rotation.x = -Math.PI / 2;
terrain.position.y = -100;
const slab = new THREE.Mesh(new THREE.BoxGeometry(0.4, 20, 20));
slab.position.set(17, 2, 0);
slab.visible = false;
terrain.userData.solidAssets = { ready: Promise.resolve(slab) };
const collision = createCollision({ terrain });
assert.equal(collision.triCount, 0);
assert.equal(slab.visible, false);
await collision.assetsReady;
assert.equal(collision.triCount, 12);
assert.equal(slab.visible, true);
const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.Float32BufferAttribute([16, 2, -1, 18, 2, -1, 17, 2, 1], 3));
geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
const wing = new THREE.Mesh(geometry), dragon = new THREE.Group();
dragon.add(wing);
const f = { position: new THREE.Vector3(0, 0, 0), speed: 20, targetAlt: 2, pitch: 0, verticalSpeed: 0, state: {} };
assert.equal(collision.nearest(f.position, 3.4), -1, 'body sphere misses wing-only contact');
collision.beginStep(f);
const contact = collision.protectObject(dragon, f);
assert(contact.pushes > 0, 'actual wing triangle, not body/joint samples, must be protected');
const settled = collision.protectObject(dragon, f);
assert(settled.displacement < 0.001);
report.registration = { triangles: collision.triCount, contact, settled };

// Extract the source's actual welded boundary vertices, not its bounding box.
const bin = readFileSync(new URL('../src/world/assets/namaqualand_boulder_02/namaqualand_boulder_02.bin', import.meta.url));
const vertices = Array.from({ length: 53437 }, (_, i) => [0, 1, 2].map(j => bin.readFloatLE(i * 12 + j * 4)));
const keys = vertices.map(p => p.map(v => Math.round(v * 1e5)).join(','));
const edges = new Map();
for (let i = 0; i < 293892; i += 3) {
  const ids = [0, 1, 2].map(j => bin.readUInt16LE(1709984 + (i + j) * 2));
  for (let j = 0; j < 3; j++) {
    const a = ids[j], b = ids[(j + 1) % 3], key = [keys[a], keys[b]].sort().join('/');
    const e = edges.get(key);
    if (e) e.count++; else edges.set(key, { count: 1, a, b });
  }
}
const boundary = [...new Set([...edges.values()].filter(e => e.count === 1).flatMap(e => [e.a, e.b]))].map(i => vertices[i]);
report.topology = { boundaryEdges: [...edges.values()].filter(e => e.count === 1).length, nonmanifoldEdges: [...edges.values()].filter(e => e.count > 2).length, boundaryVertices: boundary.length };
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--enable-gpu', '--use-angle=metal'], protocolTimeout: 180000 });
try {
  const page = await browser.newPage();
  await page.evaluateOnNewDocument(() => { window.requestAnimationFrame = () => 0; });
  await page.goto(`${process.env.ORIGIN ?? 'http://127.0.0.1:5195'}/`, { waitUntil: 'networkidle0' });
  await page.waitForFunction('window.__ready', { polling: 100 });
  report.rim = await page.evaluate(async boundary => {
    __pause(true);
    await __world.collision.assetsReady;
    const { createTerrainEnvelope } = await import('/src/world/collision.js');
    const floor = createTerrainEnvelope(__world.map.terrain), v = new __three.THREE.Vector3();
    const depths = [];
    for (const rock of __world.map.coast.group.children) {
      rock.updateMatrixWorld(true);
      for (const p of boundary) {
        v.fromArray(p).applyMatrix4(rock.matrixWorld);
        depths.push(floor.floor(v, 0) - v.y);
      }
    }
    return { tested: depths.length, minimumBurial: Math.min(...depths), maximumBurial: Math.max(...depths) };
  }, boundary);
  assert(report.rim.minimumBurial > 0.1, 'all open scan edges must be below the actual rendered terrain');
  await page.setRequestInterception(true);
  page.on('request', r => {
    if (r.url().includes('namaqualand_boulder_02.bin')) setTimeout(() => r.abort().catch(() => {}), 200);
    else r.continue();
  });
  report.timeout = await page.evaluate(async () => {
    const { createCoastalBoulders } = await import('/src/world/coastal-boulders.js');
    const start = performance.now(), coast = createCoastalBoulders({ heightAt: __world.map.heightAt, timeoutMs: 25 });
    await coast.ready;
    const result = { elapsedMs: performance.now() - start, state: coast.state, placements: coast.group.children.length, visibleBeforeRegistration: coast.group.visible };
    coast.dispose();
    return result;
  });
  assert.equal(report.timeout.state.status, 'fallback');
  assert.match(report.timeout.state.error, /timed out/i);
  assert(report.timeout.elapsedMs < 500);
  assert.equal(report.timeout.placements, 3);
  assert.equal(report.timeout.visibleBeforeRegistration, false);
  console.log(JSON.stringify({ passed: true, ...report }));
} finally {
  writeFileSync(resolve(out, 'checks.json'), JSON.stringify(report, null, 2));
  await browser.close();
}
