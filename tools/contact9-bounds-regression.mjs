import assert from 'node:assert/strict';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const root = new URL('..', import.meta.url).pathname;
const base = execFileSync('git', ['-C', root, 'show',
  '6efe47e4cbd9097a288e87cd010167671ccb7b68:src/world/collision.js'], { encoding: 'utf8' });
const source = readFileSync(new URL('../src/world/collision.js', import.meta.url), 'utf8');
const load = body => import(`data:text/javascript;base64,${Buffer.from(
  body.replace("'three'", JSON.stringify(import.meta.resolve('three')))).toString('base64')}`);
const old = await load(base), current = await load(source);
const sparse = new THREE.Mesh(new THREE.BoxGeometry(2, 20, 3));
const dense = new THREE.Mesh(new THREE.SphereGeometry(3, 100, 64));
dense.position.set(5, 2, 4);
const overlap = new THREE.Mesh(new THREE.BoxGeometry(4, 6, 8));
overlap.position.set(2, -2, 1);
let seed = 9, comparisons = 0;
const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
const points = [];
for (let i = 0; i < 500; i++) points.push(new THREE.Vector3(
  random() * 26 - 13, random() * 40 - 20, random() * 26 - 13));
// Exact bucket boundaries, surfaces, and just inside/outside those boundaries.
for (const x of [-6, -1, 0, 1, 4, 6]) for (const e of [-1e-8, 0, 1e-8])
  points.push(new THREE.Vector3(x + e, 0, 0));
const compare = (a, b, closed = true) => {
  for (const p of points) {
    if (closed) assert.equal(b.insideAbove(p), a.insideAbove(p));
    for (const r of [.08, .8, 3.4, 4, 4.001, 24, 256]) {
      assert.equal(b.nearest(p, r), a.nearest(p, r));
      if (closed) {
        const x = p.clone(), y = p.clone();
        assert.deepEqual(b.projectSphere(y, r)?.toArray(), a.projectSphere(x, r)?.toArray());
        assert.deepEqual(y.toArray(), x.toArray());
      }
      comparisons++;
    }
  }
};
let a = old.createCollision({ sources: [sparse, dense, overlap] });
let b = current.createCollision({ sources: [sparse, dense, overlap] });
compare(a, b); // cold bucket bounds, both local grids and coarse searches
compare(a, b); // warmed bounds
// Warming a sibling must not change shared triangle query-stamp ownership.
compare(a, current.createCollision({ sources: [sparse, dense, overlap] }));
compare(a, b);
// New async buckets must replace, never extend, already-warmed arrays.
let ready;
const terrain = new THREE.Mesh(new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2));
terrain.userData.solidAssets = { ready: new Promise(resolve => { ready = resolve; }) };
const asyncIndex = current.createCollision({ sources: [sparse], terrain });
const sibling = current.createCollision({ sources: [sparse] });
const originalSparse = old.createCollision({ sources: [sparse] });
compare(originalSparse, asyncIndex);
compare(originalSparse, sibling);
ready(dense); await asyncIndex.assetsReady;
compare(old.createCollision({ sources: [sparse, dense] }), asyncIndex);
compare(originalSparse, sibling);
// Versioned geometry/transform changes must never reuse the old bounds.
dense.position.y += 12;
// Keep this transform-only case closed, with full historic projection equality.
compare(old.createCollision({ sources: [sparse, dense, overlap] }),
  current.createCollision({ sources: [sparse, dense, overlap] }));
// A coherent versioned vertex edit also preserves the welded closed shell.
const positions = dense.geometry.attributes.position;
for (let i = 0; i < positions.count; i++) positions.setX(i, positions.getX(i) * 1.1);
positions.needsUpdate = true;
compare(old.createCollision({ sources: [sparse, dense, overlap] }),
  current.createCollision({ sources: [sparse, dense, overlap] }));
dense.geometry.attributes.position.setX(0, 9);
dense.geometry.attributes.position.needsUpdate = true;
a = old.createCollision({ sources: [sparse, dense, overlap] });
b = current.createCollision({ sources: [sparse, dense, overlap] });
// Moving only the sphere's seam vertex opens its welded shell. The old oracle
// infers an infinite volume from that open surface; only distance is comparable.
// Retain every closed-solid containment/projection comparison independently.
compare(a, b, false);
compare(old.createCollision({ sources: [sparse, overlap] }),
  current.createCollision({ sources: [sparse, overlap] }));
const openSphere = current.createCollision({ sources: [dense] });
for (const p of points) assert.equal(openSphere.insideAbove(p), false);
console.log(JSON.stringify({ passed: true, comparisons, coldAndWarm: true,
  exactBoundaryQueries: true, denseAndSparse: true, asyncAndSiblingOwnership: true,
  geometryAndTransformInvalidation: true }));
