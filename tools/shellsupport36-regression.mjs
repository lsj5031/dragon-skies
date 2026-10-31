import assert from 'node:assert/strict';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const root = new URL('..', import.meta.url).pathname;
const source = process.env.BASELINE === '1'
  ? execFileSync('git', ['-C', root, 'show', 'e0a9f1e:src/world/collision.js'], { encoding: 'utf8' })
  : readFileSync(new URL('../src/world/collision.js', import.meta.url), 'utf8');
const { createCollision } = await import(`data:text/javascript;base64,${Buffer.from(
  source.replace("'three'", JSON.stringify(import.meta.resolve('three')))).toString('base64')}`);
const plane = (y, x = 0) => {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2));
  mesh.position.set(x, y, 0); return mesh;
};
const floor = plane(0), roof = plane(16);
// Connect floor and roof with a wall, leaving the courtyard open on three
// sides. This is one connected architectural shell, not a closed solid.
const vertices = [];
for (const mesh of [floor, roof]) {
  mesh.updateMatrixWorld(true);
  const p = mesh.geometry.attributes.position, idx = mesh.geometry.index;
  for (let i = 0; i < idx.count; i++) vertices.push(...new THREE.Vector3()
    .fromBufferAttribute(p, idx.getX(i)).applyMatrix4(mesh.matrixWorld).toArray());
}
vertices.push(-20,0,-20, -20,16,-20, 20,16,-20,
  -20,0,-20, 20,16,-20, 20,0,-20);
const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
const shell = new THREE.Mesh(geometry), c = createCollision({ sources: [shell] });
const body = y => ({ position: new THREE.Vector3(0, y, 0), heading: 0, pitch: -.3,
  speed: 16, verticalSpeed: -4, targetAlt: y, turnRate: 0 });
let checks = 0;
const test = (name, fn) => { fn(); checks++; console.log(`PASS ${name}`); };
test('open connected courtyard is not a solid volume', () => {
  assert.equal(c.componentCount, 1);
  assert.equal(c.insideAbove(new THREE.Vector3(0, 6, 0)), false);
});
test('floor support from inside shell', () => {
  const f = body(.05), hit = c.resolve(f, 1 / 120);
  assert(hit.normal.y > .55 && !hit.inside);
  assert(Math.abs(f.position.y - 3.402) < 1e-8);
  assert(f.verticalSpeed >= 0); assert(c.nearest(f.position, 3.39) < 0);
});
test('roof above does not pull clear air upward', () => {
  const f = body(6); assert.equal(c.resolve(f, 1 / 120), null);
  assert.equal(f.position.y, 6);
});
test('roof underside still blocks upward approach', () => {
  const f = body(15.95); f.pitch = .3; f.verticalSpeed = 4;
  const hit = c.resolve(f, 1 / 120);
  assert(hit.normal.y < -.55 && !hit.inside);
  assert(Math.abs(f.position.y - 12.598) < 1e-8);
  assert(c.nearest(f.position, 3.39) < 0);
});
test('roof top still supports above it', () => {
  const f = body(16.05), hit = c.resolve(f, 1 / 120);
  assert(hit.normal.y > .55); assert(Math.abs(f.position.y - 19.402) < 1e-8);
});
test('below floor stays below, never inferred normal-up', () => {
  const f = body(-.05), hit = c.resolve(f, 1 / 120);
  assert(hit.normal.y < -.55); assert(Math.abs(f.position.y + 3.402) < 1e-8);
});
test('isolated overhang has no infinite solid column', () => {
  const overhang = createCollision({ sources: [roof] }), f = body(6);
  assert.equal(overhang.insideAbove(f.position), false);
  assert.equal(overhang.resolve(f, 1 / 120), null);
});
test('intermediate floor supports without selecting the topmost roof', () => {
  const index = createCollision({ sources: [shell, plane(8)] }), f = body(8.05);
  assert.equal(index.insideAbove(f.position), false);
  assert(index.resolve(f, 1 / 120).normal.y > .55);
  assert(Math.abs(f.position.y - 11.402) < 1e-8);
  assert(index.nearest(f.position, 3.39) < 0);
  const below = body(7.95);
  assert(index.resolve(below, 1 / 120).normal.y < -.55);
  assert(Math.abs(below.position.y - 4.598) < 1e-8);
});
test('standalone floor support and backface unchanged under winding reversal', () => {
  for (const reverse of [false, true]) {
    const mesh = plane(0);
    if (reverse) mesh.geometry.index.array.reverse();
    const index = createCollision({ sources: [mesh] });
    const above = body(.05), below = body(-.05);
    assert(index.resolve(above, 1 / 120).normal.y > .55);
    assert(index.resolve(below, 1 / 120).normal.y < -.55);
  }
});
test('closed solids retain winding-independent embedded recovery', () => {
  for (const reverse of [false, true]) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20));
    if (reverse) mesh.geometry.index.array.reverse();
    const index = createCollision({ sources: [mesh] }), f = body(7);
    assert(index.insideAbove(f.position));
    assert(index.resolve(f, 1 / 120).inside);
    assert(!index.insideAbove(f.position));
    assert(index.nearest(f.position, 3.39) < 0);
  }
});
test('cache invalidation updates closure when a box opens', () => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20));
  assert(createCollision({ sources: [mesh] }).insideAbove(new THREE.Vector3()));
  mesh.geometry.setIndex(Array.from(mesh.geometry.index.array).slice(6));
  assert.equal(createCollision({ sources: [mesh] }).insideAbove(new THREE.Vector3()), false);
});
test('open-surface exact nearest distances match an independent full scan', () => {
  const a = new THREE.Vector3(), q = new THREE.Vector3();
  const triangles = [];
  for (let i = 0; i < vertices.length; i += 9)
    triangles.push(new THREE.Triangle(...[0, 3, 6].map(j =>
      new THREE.Vector3(...vertices.slice(i + j, i + j + 3)))));
  for (let i = 0; i < 120; i++) {
    a.set((i * 13 % 61) - 30, (i * 7 % 37) - 10, (i * 19 % 61) - 30);
    for (const radius of [.08, .8, 3.4, 4, 24, 256]) {
      let nearest = radius;
      for (const triangle of triangles) {
        triangle.closestPointToPoint(a, q); nearest = Math.min(nearest, a.distanceTo(q));
      }
      const distance = c.nearest(a, radius);
      if (nearest === radius) assert.equal(distance, -1);
      else assert(Math.abs(distance - nearest) < 1e-9);
    }
  }
});
console.log(JSON.stringify({ passed: true, checks, radius: c.radius }));
