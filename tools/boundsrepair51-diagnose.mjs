import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const root = new URL('..', import.meta.url).pathname;
const load = body => import(`data:text/javascript;base64,${Buffer.from(body.replace(
  "'three'", JSON.stringify(import.meta.resolve('three')))).toString('base64')}`);
const trusted = execFileSync('git', ['-C', root, 'show',
  'fcbb9ec9be06ecddb9364e1cbccee9f0c439f74b:src/world/collision.js'], { encoding: 'utf8' });
const historical = execFileSync('git', ['-C', root, 'show',
  '6efe47e4cbd9097a288e87cd010167671ccb7b68:src/world/collision.js'], { encoding: 'utf8' });
const modules = { trusted: await load(trusted), historical: await load(historical),
  current: await load(readFileSync(new URL('../src/world/collision.js', import.meta.url), 'utf8')) };
const rows = [];
const boundary = geometry => {
  const p = geometry.attributes.position, idx = geometry.index, edges = new Map();
  const key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 1e5)).join(',');
  for (let i = 0; i < idx.count; i += 3) for (let j = 0; j < 3; j++) {
    const a = key(idx.getX(i + j)), b = key(idx.getX(i + (j + 1) % 3));
    if (a === b) continue;
    const k = [a, b].sort().join('|');
    edges.set(k, (edges.get(k) ?? 0) + (a < b ? 1 : -1));
  }
  return [...edges].filter(([, balance]) => balance !== 0);
};
for (const mutation of ['none', 'transform', 'geometry', 'both']) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(3, 100, 64));
  mesh.position.set(5, 2, 4);
  const warm = modules.current.createCollision({ sources: [mesh] });
  warm.nearest(new THREE.Vector3(5, 2, 4), 4);
  if (['transform', 'both'].includes(mutation)) mesh.position.y += 12;
  if (['geometry', 'both'].includes(mutation)) {
    mesh.geometry.attributes.position.setX(0, 9);
    mesh.geometry.attributes.position.needsUpdate = true;
  }
  const p = mesh.position.clone();
  const values = Object.fromEntries(Object.entries(modules).map(([name, m]) => {
    const index = m.createCollision({ sources: [mesh] });
    return [name, { inside: index.insideAbove(p), nearest: index.nearest(p, 4),
      triangles: index.triCount }];
  }));
  // A fresh geometry cannot hit a module's old geometry/topology/bucket cache.
  const fresh = new THREE.Mesh(mesh.geometry.clone());
  fresh.position.copy(mesh.position);
  const uncached = modules.current.createCollision({ sources: [fresh] });
  rows.push({ mutation, point: p.toArray(), values,
    freshGeometryInside: uncached.insideAbove(p), staleSnapshotInside: warm.insideAbove(p),
    unbalancedBoundaryEdges: boundary(mesh.geometry) });
}
const sparse = new THREE.Mesh(new THREE.BoxGeometry(2, 20, 3));
const dense = new THREE.Mesh(new THREE.SphereGeometry(3, 100, 64));
const overlap = new THREE.Mesh(new THREE.BoxGeometry(4, 6, 8));
dense.position.set(5, 14, 4); overlap.position.set(2, -2, 1);
dense.geometry.attributes.position.setX(0, 9);
dense.geometry.attributes.position.needsUpdate = true;
const indexes = Object.fromEntries(Object.entries(modules).map(([name, m]) =>
  [name, m.createCollision({ sources: [sparse, dense, overlap] })]));
let seed = 9, firstOriginalMismatch;
const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
for (let i = 0; i < 500; i++) {
  const p = new THREE.Vector3(random() * 26 - 13, random() * 40 - 20, random() * 26 - 13);
  const values = Object.fromEntries(Object.entries(indexes).map(([k, c]) => [k, c.insideAbove(p)]));
  if (!firstOriginalMismatch && values.historical !== values.trusted)
    firstOriginalMismatch = { ordinal: i, point: p.toArray(), values };
}
console.log(JSON.stringify({ trustedBase: 'fcbb9ec9be06ecddb9364e1cbccee9f0c439f74b',
  rows, firstOriginalMismatch }, null, 2));
