import assert from 'node:assert/strict';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const root = new URL('..', import.meta.url).pathname;
const load = body => import(`data:text/javascript;base64,${Buffer.from(body.replace(
  "'three'", JSON.stringify(import.meta.resolve('three')))).toString('base64')}`);
const base = await load(execFileSync('git', ['-C', root, 'show',
  'fcbb9ec9be06ecddb9364e1cbccee9f0c439f74b:src/world/collision.js'], { encoding: 'utf8' }));
const source = readFileSync(new URL('../src/world/collision.js', import.meta.url), 'utf8');
const current = await load(source);
function parentTransform(api, terrain = false, geometryChange = false) {
  const parent = new THREE.Group();
  const mesh = new THREE.Mesh(terrain ?
    new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2) : new THREE.BoxGeometry(4, 4, 4));
  parent.add(mesh);
  const initial = api.createCollision(terrain ? { terrain: mesh } : { sources: [mesh] });
  initial.nearest(new THREE.Vector3(0, 0, 0), 4); // warm cached buckets
  parent.position.set(48, 12, -48);
  if (geometryChange) mesh.geometry.translate(0, 4, 0);
  // Do not manually repair matrixWorld: the registration API owns world baking.
  const index = api.createCollision(terrain ? { terrain: mesh } : { sources: [mesh] });
  const y = geometryChange ? 16 : 12;
  return { observed: terrain ? index.contactHeight(48, -48) :
    index.insideAbove(new THREE.Vector3(48, y, -48)),
    expected: terrain ? y : true,
    stale: terrain ? initial.contactHeight(48, -48) :
      initial.insideAbove(new THREE.Vector3(48, 12, -48)) };
}
const red = [parentTransform(base), parentTransform(base, true),
  parentTransform(base, false, true), parentTransform(base, true, true)];
assert(red.every(r => r.observed !== r.expected), 'trusted base must reproduce ancestor invalidation failure');
const green = [parentTransform(current), parentTransform(current, true),
  parentTransform(current, false, true), parentTransform(current, true, true)];
assert(green.every(r => r.observed === r.expected), 'registration must update ancestors before baking');
assert(green.every(r => r.stale !== r.expected), 'old immutable index is the stale negative control');
const mesh = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4));
const stale = current.createCollision({ sources: [mesh] });
stale.nearest(new THREE.Vector3(0, 0, 0), 4);
mesh.geometry.translate(24, 8, -24); // complete closed geometry, no torn seam
mesh.position.set(24, 4, -24);
const rebuilt = current.createCollision({ sources: [mesh] });
const fresh = new THREE.Mesh(mesh.geometry.clone());
fresh.position.copy(mesh.position);
const reference = current.createCollision({ sources: [fresh] });
const witnesses = [[48, 12, -48], [50.1, 12, -48], [0, 0, 0]];
const rows = witnesses.map(p => {
  const v = new THREE.Vector3(...p), a = v.clone(), b = v.clone();
  assert.equal(rebuilt.insideAbove(v), reference.insideAbove(v));
  assert.equal(rebuilt.nearest(v, 4), reference.nearest(v, 4));
  assert.deepEqual(rebuilt.projectSphere(a, .8)?.toArray(), reference.projectSphere(b, .8)?.toArray());
  assert.deepEqual(a.toArray(), b.toArray());
  return { point: p, inside: rebuilt.insideAbove(v), staleInside: stale.insideAbove(v) };
});
assert(rows[0].inside && !rows[0].staleInside);
assert.equal(rebuilt.triCount, 12);
// A deliberate version-blind cache must fail the closed-geometry edit check.
// This tests the existing geometry invalidation contract, not a new promise
// that immutable indexes watch arbitrary live edits.
const mutantSource = source.replace('data.version, p.count', '0, p.count');
assert.notEqual(mutantSource, source);
const mutant = await load(mutantSource);
const edited = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4));
mutant.createCollision({ sources: [edited] }).nearest(new THREE.Vector3(), 4);
edited.geometry.translate(24, 0, 0);
const versionBlind = mutant.createCollision({ sources: [edited] });
assert.equal(versionBlind.insideAbove(new THREE.Vector3(24, 0, 0)), false);
assert.equal(current.createCollision({ sources: [edited] })
  .insideAbove(new THREE.Vector3(24, 0, 0)), true);
// Finite open surfaces still collide and support only their actual footprint.
const plane = new THREE.Mesh(new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2));
const open = current.createCollision({ sources: [plane] });
assert.equal(open.insideAbove(new THREE.Vector3(0, -1, 0)), false);
assert.equal(open.contactHeight(0, 0), 0);
assert.equal(open.contactHeight(20, 0), -Infinity);
assert(open.nearest(new THREE.Vector3(0, .1, 0), .2) >= 0);
console.log(JSON.stringify({ passed: true, red, green, rows,
  geometryVersionBlindMutationKilled: true,
  finiteOpenSurface: true, triangles: rebuilt.triCount }, (k, v) =>
  typeof v === 'number' && !Number.isFinite(v) ? String(v) : v, 2));
