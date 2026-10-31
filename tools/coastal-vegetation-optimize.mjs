// Offline derivative using the already-installed Three.js modifier.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import * as THREE from 'three';
import { SimplifyModifier } from 'three/addons/modifiers/SimplifyModifier.js';

const dir = new URL('../src/world/assets/pine_sapling_small/', import.meta.url);
const json = JSON.parse(readFileSync(new URL('pine_sapling_small_1k.gltf', dir)));
const source = readFileSync(new URL('pine_sapling_small.bin', dir));
const components = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array };
const sizes = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
function attribute(id) {
  const a = json.accessors[id], v = json.bufferViews[a.bufferView];
  if (v.byteStride) throw new Error('Interleaved source unsupported');
  const C = components[a.componentType], count = a.count * sizes[a.type];
  const bytes = source.subarray((v.byteOffset ?? 0) + (a.byteOffset ?? 0),
    (v.byteOffset ?? 0) + (a.byteOffset ?? 0) + count * C.BYTES_PER_ELEMENT);
  return new THREE.BufferAttribute(new C(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)), sizes[a.type]);
}
const derivative = structuredClone(json);
derivative.accessors = []; derivative.bufferViews = [];
const chunks = [], records = [];
let offset = 0;
function append(attr, type) {
  const pad = (4 - offset % 4) % 4;
  if (pad) { chunks.push(Buffer.alloc(pad)); offset += pad; }
  const bytes = Buffer.from(attr.array.buffer, attr.array.byteOffset, attr.array.byteLength);
  const view = derivative.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length }) - 1;
  chunks.push(bytes); offset += bytes.length;
  const accessor = { bufferView: view, componentType: attr.array instanceof Float32Array ? 5126 : attr.array instanceof Uint32Array ? 5125 : 5123,
    count: attr.count, type };
  if (type === 'VEC3') {
    accessor.min = [Infinity, Infinity, Infinity]; accessor.max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < attr.count; i++) for (let j = 0; j < 3; j++) {
      const x = attr.array[i * 3 + j];
      accessor.min[j] = Math.min(accessor.min[j], x); accessor.max[j] = Math.max(accessor.max[j], x);
    }
  }
  return derivative.accessors.push(accessor) - 1;
}
for (const [mi, mesh] of json.meshes.entries()) for (const [pi, p] of mesh.primitives.entries()) {
  const g = new THREE.BufferGeometry();
  for (const [key, name] of Object.entries({ POSITION: 'position', NORMAL: 'normal', TEXCOORD_0: 'uv' }))
    if (p.attributes[key] !== undefined) g.setAttribute(name, attribute(p.attributes[key]));
  g.setIndex(attribute(p.indices));
  const start = performance.now();
  const reduced = new SimplifyModifier().modify(g, Math.floor(g.attributes.position.count * 0.5));
  const target = derivative.meshes[mi].primitives[pi];
  target.attributes = {};
  for (const [key, name, type] of [['POSITION', 'position', 'VEC3'], ['NORMAL', 'normal', 'VEC3'], ['TEXCOORD_0', 'uv', 'VEC2']])
    if (reduced.attributes[name]) target.attributes[key] = append(reduced.attributes[name], type);
  target.indices = append(reduced.index, 'SCALAR');
  const record = { mesh: mesh.name, primitive: pi, before: g.index.count / 3, after: reduced.index.count / 3,
    milliseconds: performance.now() - start };
  records.push(record); console.log(JSON.stringify(record));
}
const buffer = Buffer.concat(chunks);
derivative.buffers = [{ uri: 'pine_sapling_small_lod.bin', byteLength: buffer.length }];
writeFileSync(new URL('pine_sapling_small_lod.bin', dir), buffer);
writeFileSync(new URL('pine_sapling_small_lod.gltf', dir), JSON.stringify(derivative));
writeFileSync(new URL('LOD.json', dir), JSON.stringify({
  tool: 'Three.js 0.180.0 SimplifyModifier', removedVertexFraction: 0.5,
  sourceSHA256: createHash('sha256').update(source).digest('hex'),
  derivativeSHA256: createHash('sha256').update(buffer).digest('hex'),
  bytes: buffer.length, records,
}, null, 2));
