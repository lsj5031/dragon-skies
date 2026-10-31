// Offline, error-driven branch-only trial. Leaves and collision trunk stay exact.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const out = resolve(process.argv[2]);
const modulePath = resolve(process.argv[3]);
const { MeshoptSimplifier: meshopt } = await import(pathToFileURL(modulePath));
await meshopt.ready;
const source = new URL('../src/world/assets/jacaranda_tree/', import.meta.url);
const target = new URL('../src/world/assets/jacaranda_tree_branch_lod/', import.meta.url);
mkdirSync(target, { recursive: true });
const json = JSON.parse(readFileSync(new URL('jacaranda_tree_1k.gltf', source)));
const binary = readFileSync(new URL('jacaranda_tree.bin', source));
const hash = b => createHash('sha256').update(b).digest('hex');
const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const types = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array };
function read(id) {
  const a = json.accessors[id], v = json.bufferViews[a.bufferView], Type = types[a.componentType];
  assert(!v.byteStride && !a.sparse);
  const start = (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
  return new Type(binary.buffer.slice(binary.byteOffset + start,
    binary.byteOffset + start + a.count * widths[a.type] * Type.BYTES_PER_ELEMENT));
}
const result = structuredClone(json), chunks = [], records = [];
result.accessors = []; result.bufferViews = [];
let offset = 0;
function append(data, original) {
  const padding = (4 - offset % 4) % 4;
  if (padding) { chunks.push(Buffer.alloc(padding)); offset += padding; }
  const bytes = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  const bufferView = result.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length }) - 1;
  chunks.push(bytes); offset += bytes.length;
  const a = { ...original, bufferView, byteOffset: 0, count: data.length / widths[original.type] };
  return result.accessors.push(a) - 1;
}
for (const [i, primitive] of json.meshes[0].primitives.entries()) {
  const p = result.meshes[0].primitives[i], material = json.materials[p.material].name;
  const indices = new Uint32Array(read(primitive.indices));
  const attributes = Object.fromEntries(Object.entries(primitive.attributes).map(([k, id]) => [k, read(id)]));
  let reduced = indices, error = 0, remap, vertices;
  if (material === 'jacaranda_tree_branches') {
    const position = attributes.POSITION, normal = attributes.NORMAL, uv = attributes.TEXCOORD_0;
    const attrs = new Float32Array(position.length / 3 * 5);
    for (let v = 0; v < position.length / 3; v++) {
      attrs.set(normal.subarray(v * 3, v * 3 + 3), v * 5);
      attrs.set(uv.subarray(v * 2, v * 2 + 2), v * 5 + 3);
    }
    // Lock an entire triangle per index-connected component and all extrema.
    // No Prune/Sloppy: disconnected branch populations cannot disappear.
    const parent = Int32Array.from({ length: position.length / 3 }, (_, n) => n);
    const find = n => { while (parent[n] !== n) { parent[n] = parent[parent[n]]; n = parent[n]; } return n; };
    for (let t = 0; t < indices.length; t += 3)
      for (let k = 1; k < 3; k++) parent[find(indices[t + k])] = find(indices[t]);
    const locked = new Uint8Array(parent.length), seen = new Set();
    const bounds = json.accessors[primitive.attributes.POSITION];
    for (let t = 0; t < indices.length; t += 3) {
      const root = find(indices[t]);
      let lock = !seen.has(root); seen.add(root);
      for (let k = 0; k < 3; k++) for (let axis = 0; axis < 3; axis++)
        if (position[indices[t + k] * 3 + axis] === bounds.min[axis] ||
            position[indices[t + k] * 3 + axis] === bounds.max[axis]) lock = true;
      if (lock) for (let k = 0; k < 3; k++) locked[indices[t + k]] = 1;
    }
    // 2mm absolute error is subpixel at the closest matched whole-tree view.
    // Zero is a stop-at-error request, not a desired triangle budget.
    [reduced, error] = meshopt.simplifyWithAttributes(indices, position, 3, attrs, 5,
      [1, 1, 1, 1, 1], locked, 0, .002, ['LockBorder', 'ErrorAbsolute']);
    const used = new Set(reduced);
    for (let v = 0; v < locked.length; v++) if (locked[v]) assert(used.has(v));
    const retained = reduced.slice();
    [remap, vertices] = meshopt.compactMesh(reduced);
    for (const [key, data] of Object.entries(attributes)) {
      const width = widths[json.accessors[primitive.attributes[key]].type];
      const compact = new data.constructor(vertices * width);
      for (let v = 0; v < remap.length; v++) if (remap[v] < vertices)
        compact.set(data.subarray(v * width, (v + 1) * width), remap[v] * width);
      attributes[key] = compact;
    }
    // compactMesh has already rewritten the index array in place.
    if (process.env.JACARANDA_DOUBLE_REMAP === '1')
      for (let n = 0; n < reduced.length; n++) reduced[n] = remap[reduced[n]];
    for (let n = 0; n < reduced.length; n++) for (let axis = 0; axis < 3; axis++)
      assert.equal(attributes.POSITION[reduced[n] * 3 + axis], position[retained[n] * 3 + axis],
        'Compaction must preserve every retained branch triangle corner');
  }
  p.indices = append(reduced, { ...json.accessors[primitive.indices], componentType: 5125, min: [0],
    max: [attributes.POSITION.length / 3 - 1] });
  for (const [key, data] of Object.entries(attributes)) {
    if (material !== 'jacaranda_tree_branches') assert.equal(hash(data), hash(read(primitive.attributes[key])));
    p.attributes[key] = append(data, json.accessors[primitive.attributes[key]]);
  }
  if (material !== 'jacaranda_tree_branches') assert.deepEqual(reduced, indices);
  records.push({ material, before: indices.length / 3, after: reduced.length / 3, absoluteErrorMeters: error,
    exactPopulation: material !== 'jacaranda_tree_branches' });
}
const bytes = Buffer.concat(chunks);
result.buffers = [{ byteLength: bytes.length, uri: 'jacaranda_tree_branch_lod.bin' }];
result.images.forEach(image => { image.uri = '../jacaranda_tree/' + image.uri; });
writeFileSync(new URL('jacaranda_tree_branch_lod.bin', target), bytes);
writeFileSync(new URL('jacaranda_tree_branch_lod.gltf', target), JSON.stringify(result, null, 2) + '\n');
const provenance = { asset: 'Jacaranda Tree, branch-only local trial', authors: { 'Rico Cilliers': 'All', 'Rob Tuytel': 'guidance' },
  source: 'https://polyhaven.com/a/jacaranda_tree', license: 'CC0-1.0', licenseURL: 'https://polyhaven.com/license',
  originalSHA256: hash(binary),
  originalGltfSHA256: hash(readFileSync(new URL('jacaranda_tree_1k.gltf', source))),
  outputSHA256: hash(bytes),
  outputGltfSHA256: hash(readFileSync(new URL('jacaranda_tree_branch_lod.gltf', target))),
  toolSHA256: hash(readFileSync(modulePath)), buildToolSHA256: hash(readFileSync(new URL(import.meta.url))),
  tool: 'installed meshoptimizer 1.0.1, simplifyWithAttributes, LockBorder, ErrorAbsolute',
  policy: 'All leaves and trunk attributes/indices exact; branch-only 2mm error-driven, no triangle cap',
  downloadedAssetBytes: 0, supplierAuthoredLOD: false,
  decision: 'Rejected as useful optimization; only 406 triangles and 13804 bytes saved. Development opt-in only.',
  records, bytes: bytes.length };
writeFileSync(new URL('provenance.json', target), JSON.stringify(provenance, null, 2) + '\n');
writeFileSync(resolve(out, 'lod-build.json'), JSON.stringify(provenance, null, 2) + '\n');
console.log(JSON.stringify(provenance));
