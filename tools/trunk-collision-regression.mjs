import assert from 'node:assert/strict';
import * as THREE from 'three';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const original = execFileSync('git', ['-C', root, 'show',
  '9b040fc5561f64d90f895b448ed910aa9a309ff1:src/world/collision.js'], { encoding: 'utf8' });
const load = source => import(`data:text/javascript;base64,${Buffer.from(
  source.replace("'three'", JSON.stringify(import.meta.resolve('three')))).toString('base64')}`);
const old = await load(original);
let source = readFileSync(new URL('../src/world/collision.js', import.meta.url), 'utf8');
if (process.env.MUTATION === 'local-stamp')
  source = source.replace('const nearest = (p, maxDist)', 'let query = 0;\n  const nearest = (p, maxDist)');
if (process.env.MUTATION === 'stale-solid')
  source = source.replace('...o.matrixWorld.elements, cell, componentCount', 'cell, componentCount');
if (process.env.MUTATION === 'stale-terrain')
  source = source.replace('...mesh.matrixWorld.elements, cell', 'cell');
const current = await load(source);
let comparisons = 0;
const box = new THREE.Mesh(new THREE.BoxGeometry(4, 8, 6));
const other = new THREE.Mesh(new THREE.BoxGeometry(3, 7, 5));
other.position.set(5, 3, 2);
const compare = (sources, cell = 24, closed = true) => {
  const a = old.createCollision({ sources, cell }), b = current.createCollision({ sources, cell });
  assert.equal(b.triCount, a.triCount);
  assert.equal(b.componentCount, a.componentCount);
  for (const p of [new THREE.Vector3(), new THREE.Vector3(2.1, 1, 1), new THREE.Vector3(5, 3, 2),
    new THREE.Vector3(8, 2, 1), new THREE.Vector3(-8, 3, 3)]) {
    if (closed) assert.equal(b.insideAbove(p), a.insideAbove(p));
    else assert.equal(b.insideAbove(p), false, 'known open surface has no volume');
    for (const r of [.08, .8, 3.4, 4, 4.001, 24, 256]) {
      // Interleave a second index sharing the cached records. Its query stamp
      // must not suppress triangles in the first index.
      const sibling = current.createCollision({ sources, cell });
      assert.equal(sibling.nearest(p, r), a.nearest(p, r));
      assert.equal(b.nearest(p, r), a.nearest(p, r));
      if (closed) {
        const x = p.clone(), y = p.clone();
        assert.deepEqual(b.projectSphere(y, r)?.toArray(), a.projectSphere(x, r)?.toArray());
        assert.deepEqual(y.toArray(), x.toArray());
      }
      comparisons++;
    }
    if (closed) {
      const x = new THREE.Vector3(12, 2, 0), y = x.clone();
      a.clipCamera(p, x); b.clipCamera(p, y);
      assert.deepEqual(y.toArray(), x.toArray());
    }
  }
};
compare([box, other]); compare([box, other]);
compare([other, box]); compare([box, other], 12);
compare([box, other]);
box.position.set(9, 2, -3); box.rotation.y = .3; box.scale.set(2, .8, 1.2);
compare([box, other]);
const p = box.geometry.attributes.position;
for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * .5);
p.needsUpdate = true;
compare([box, other]);
box.geometry.index.array.reverse(); box.geometry.index.needsUpdate = true;
compare([box, other]);
box.geometry.setAttribute('position', p.clone());
compare([box, other]);
// A versioned edit can change welded connectivity without changing counts.
const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.Float32BufferAttribute([
  0,0,0, 1,0,0, 0,1,0, 0,0,0, -1,0,0, 0,-1,0,
], 3));
const split = new THREE.Mesh(geometry);
assert.equal(current.createCollision({ sources: [split] }).componentCount, 1);
for (let i = 3; i < 6; i++) geometry.attributes.position.setX(i, geometry.attributes.position.getX(i) + 10);
geometry.attributes.position.needsUpdate = true;
assert.equal(current.createCollision({ sources: [split] }).componentCount, 2);
compare([split], 24, false);
// Interleaved buffer versions participate in both solid and terrain stamps.
const data = new THREE.InterleavedBuffer(new Float32Array([-3,0,-3, 3,0,-3, 0,0,3]), 3);
const interleaved = new THREE.BufferGeometry();
interleaved.setAttribute('position', new THREE.InterleavedBufferAttribute(data, 3, 0));
const terrain = new THREE.Mesh(interleaved);
let envelope = current.createTerrainEnvelope(terrain);
assert.equal(envelope.floor(new THREE.Vector3(0,-10,0), 1), 1);
assert.equal(current.createTerrainEnvelope(terrain.clone(false)), envelope, 'unchanged clones reuse terrain index');
terrain.position.y = 4;
envelope = current.createTerrainEnvelope(terrain);
assert.equal(envelope.floor(new THREE.Vector3(0,-10,0), 1), 5);
data.array[1] = data.array[4] = data.array[7] = 2; data.needsUpdate = true;
envelope = current.createTerrainEnvelope(terrain);
assert.equal(envelope.floor(new THREE.Vector3(0,-10,0), 1), 7);
compare([terrain], 24, false);
data.array[1] = data.array[4] = data.array[7] = 3; data.needsUpdate = true;
compare([terrain], 24, false);
// Async additions merge without mutating any shared cached bucket.
const shared = current.createCollision({ sources: [other] });
let ready;
const ground = new THREE.Mesh(new THREE.PlaneGeometry(20,20).rotateX(-Math.PI/2));
ground.userData.solidAssets = { ready: new Promise(resolve => { ready = resolve; }) };
const asyncIndex = current.createCollision({ sources: [other], terrain: ground });
ready(box); await asyncIndex.assetsReady;
const rebuilt = current.createCollision({ sources: [other, box] });
assert.equal(shared.triCount, 12);
assert.equal(asyncIndex.triCount, 24);
assert.equal(rebuilt.triCount, 24);
for (let i = 0; i < 10; i++) {
  const q = new THREE.Vector3(6,2,0);
  assert.equal(shared.nearest(q, 4), old.createCollision({ sources: [other] }).nearest(q, 4));
  assert.equal(asyncIndex.nearest(q, 4), rebuilt.nearest(q, 4));
}
console.log(JSON.stringify({ passed: true, comparisons, cacheInvalidation: true,
  interleavedIndexes: true, asyncBucketOwnership: true, camera: true }));
