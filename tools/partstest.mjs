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
console.log('PASS membrane motion, paint reuse, palette invalidation, fresh-render parity');
