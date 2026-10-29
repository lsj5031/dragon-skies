/** Membrane hot-path regression: moving geometry and mutable palette behavior. */
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Membrane } from '../src/dragon/parts.js';

const membrane = new Membrane({ ribs: 2, spans: 4, cols: 3 });
const ribs = [0, 1].map(x => Array.from({ length: 4 }, (_, z) => new THREE.Vector3(x, 0, z)));
const options = { cNear: new THREE.Color('#fbead2'), cFar: new THREE.Color('#eaba7f'),
  cEdge: new THREE.Color('#a3622b'), cVein: new THREE.Color('#c07f43'),
  cDeep: new THREE.Color('#d69a55'), sag: 0.2, billow: new THREE.Vector3(0, -1, 0) };
membrane.update(ribs, options, 0);
const color = membrane.geo.attributes.color;
const colors = color.array.slice(), version = color.version;
const before = membrane.geo.attributes.position.array.slice();
for (const p of ribs[1]) p.y += 1;
membrane.update(ribs, options, 1 / 60);
assert.notDeepEqual(membrane.geo.attributes.position.array, before, 'live wing motion');
assert.deepEqual(color.array, colors, 'pose cannot change painted wash');
assert.equal(color.version, version, 'unchanged palette needs no upload');
options.cNear.set('#ffc080');
membrane.update(ribs, options, 0);
assert.notDeepEqual(color.array, colors, 'in-place palette edits remain visible');
const fresh = new Membrane({ ribs: 2, spans: 4, cols: 3 });
fresh.update(ribs, options, 0);
assert.deepEqual(color.array, fresh.geo.attributes.color.array, 'cached and uncached paint agree');
assert.deepEqual(membrane.geo.attributes.normal.array, fresh.geo.attributes.normal.array, 'live normals unchanged');
for (const mesh of [membrane, fresh]) mesh.geo.dispose();
// Actual rods carry the dark bone; the sheet itself must not duplicate it
// with a broad brown wash, particularly once the webs compress at rest.
const painted = new Membrane({ ribs: 2, spans: 8, cols: 8 });
const flat = [0, 1].map(x => Array.from({ length: 8 }, (_, z) => new THREE.Vector3(x, 0, z)));
painted.update(flat, options, 0);
const rgb = painted.geo.attributes.color;
const luminance = i => rgb.getX(i) * 0.2126 + rgb.getY(i) * 0.7152 + rgb.getZ(i) * 0.0722;
assert(luminance(4) / luminance(4 * 8 + 4) > 0.70, 'bone-adjacent sheet keeps a cream wash, not a broad dark band');
painted.geo.dispose();
// Stress both material domains and both mirrored wings. Large inward bows
// must remain lively without crossing the hinge; rotating/translating that
// hinge must not leave lagged cloth behind in the other sheet's domain.
for (const side of [1, -1]) for (const domain of [1, -1]) {
  const sheet = new Membrane({ ribs: 2, spans: 9, cols: 8 });
  const hinge = { wrist: new THREE.Vector3(), hingeNormal: new THREE.Vector3(side, 0, 0),
    hingeAxis: new THREE.Vector3(0, 0, 1), hingeTangent: new THREE.Vector3(0, side, 0) };
  const grid = [.01, .03].map(x => Array.from({ length: 9 }, (_, z) =>
    new THREE.Vector3(x * side * domain, 0, z / 8)));
  const o = { ...options, sag: .3, ripple: .1, lagLambda: .1, hinge, hingeSide: domain,
    billow: new THREE.Vector3(-side * domain, -.5, 0).normalize() };
  const verify = () => {
    const pos = sheet.geo.attributes.position;
    let bow = 0, lag = 0;
    for (let i = 0; i < pos.count; i++) {
      const p = new THREE.Vector3().fromBufferAttribute(pos, i);
      assert(p.clone().sub(hinge.wrist).dot(hinge.hingeNormal) * domain > -1e-6,
        'full cloth stays in its material domain');
      lag = Math.max(lag, p.distanceTo(new THREE.Vector3().fromArray(sheet._cur, i * 3)));
      const c = Math.floor(i / 9), k = i % 9, t = c / 8, ease = t * t * (3 - 2 * t);
      bow = Math.max(bow, p.distanceTo(grid[0][k].clone().lerp(grid[1][k], ease)));
      if (c % 8 === 0 || k === 0 || k === 8)
        assert(p.distanceTo(new THREE.Vector3().fromArray(sheet._cur, i * 3)) < 1e-7, 'bones/edges remain pinned');
    }
    assert(bow > .05, 'domain separation cannot flatten or remove billow');
    return lag;
  };
  sheet.update(grid, o, 0);
  verify();
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);
  hinge.wrist.set(20, -10, 5);
  for (const key of ['hingeNormal', 'hingeAxis', 'hingeTangent']) hinge[key].applyQuaternion(q);
  for (const [r, rib] of grid.entries()) for (const p of rib) {
    p.y += r * .2;
    p.applyQuaternion(q).add(hinge.wrist);
  }
  o.billow.applyQuaternion(q);
  sheet.update(grid, o, 1 / 60);
  assert(verify() > .001, 'material-frame transport preserves nonzero dynamic lag');
  sheet.geo.dispose();
}
console.log('PASS membrane motion, paint reuse, palette invalidation, fresh-render parity');
