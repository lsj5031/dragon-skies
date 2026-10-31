// Usage: node tools/vegetation-mature-optimize.mjs EVIDENCE_DIR MESHOPT_MODULE [VARIANT_INDEX OUTPUT_DIR ACQUIRED_DIR]
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, appendFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const out = resolve(process.argv[2]);
const { MeshoptSimplifier: simplifier } = await import(pathToFileURL(resolve(process.argv[3])));
await simplifier.ready;
const selected = Number(process.argv[4] ?? 2);
assert([0, 1, 2].includes(selected), 'Expected official A/B/C variant index');
const acquired = process.argv[6] ? resolve(process.argv[6]) : resolve(out, 'acquired');
const target = process.argv[5] ? pathToFileURL(resolve(process.argv[5]) + '/') :
  new URL('../src/world/assets/fir_tree_01/', import.meta.url);
const stem = `fir_tree_01_${'abc'[selected]}_lod`;
mkdirSync(target, { recursive: true });
const json = JSON.parse(readFileSync(resolve(acquired, 'fir_tree_01_1k.gltf')));
const binary = readFileSync(resolve(acquired, 'fir_tree_01.bin'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const log = data => {
  const line = JSON.stringify({ utc: new Date().toISOString(), ...data });
  appendFileSync(resolve(out, 'progress.jsonl'), `${line}\n`);
  console.log(line);
};
const types = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
function read(id) {
  const accessor = json.accessors[id], view = json.bufferViews[accessor.bufferView];
  assert(!view.byteStride && !accessor.sparse && view.buffer === 0);
  const Type = types[accessor.componentType];
  const start = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
  const bytes = binary.subarray(start, start + accessor.count * widths[accessor.type] * Type.BYTES_PER_ELEMENT);
  return new Type(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
}
const result = structuredClone(json);
result.nodes = [{ ...json.nodes[selected], mesh: 0 }];
delete result.nodes[0].translation; // Supplier display offset only, never scale.
result.scenes = [{ name: `Mature native-scale fir ${'ABC'[selected]}`, nodes: [0] }];
result.scene = 0;
result.meshes = [structuredClone(json.meshes[selected])];
result.accessors = []; result.bufferViews = [];
let offset = 0;
const chunks = [], records = [];
function append(array, original) {
  const pad = (4 - offset % 4) % 4;
  if (pad) { chunks.push(Buffer.alloc(pad)); offset += pad; }
  const bytes = Buffer.from(array.buffer, array.byteOffset, array.byteLength);
  const bufferView = result.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length }) - 1;
  offset += bytes.length; chunks.push(bytes);
  const a = { bufferView, componentType: original.componentType, count: array.length / widths[original.type], type: original.type };
  if (original.normalized) a.normalized = true;
  if (original.min) {
    a.min = Array(widths[a.type]).fill(Infinity); a.max = a.min.map(() => -Infinity);
    for (let i = 0; i < array.length; i++) {
      const k = i % widths[a.type];
      a.min[k] = Math.min(a.min[k], array[i]); a.max[k] = Math.max(a.max[k], array[i]);
    }
  }
  return result.accessors.push(a) - 1;
}
log({ stage: 'optimization-start', tool: 'meshoptimizer 1.0.1', selected: json.nodes[selected].name, sourceSHA256: hash(binary) });
for (const [i, primitive] of json.meshes[selected].primitives.entries()) {
  const position = read(primitive.attributes.POSITION);
  const indices = new Uint32Array(read(primitive.indices));
  const normal = read(primitive.attributes.NORMAL);
  const uv = primitive.attributes.TEXCOORD_0 === undefined ? null : read(primitive.attributes.TEXCOORD_0);
  const stride = uv ? 5 : 3;
  const attrs = new Float32Array(position.length / 3 * stride);
  for (let v = 0; v < position.length / 3; v++) {
    attrs.set(normal.subarray(v * 3, v * 3 + 3), v * stride);
    if (uv) attrs.set(uv.subarray(v * 2, v * 2 + 2), v * stride + 3);
  }
  const locked = new Uint8Array(position.length / 3);
  const bounds = json.accessors[primitive.attributes.POSITION];
  for (let v = 0; v < locked.length; v++) for (let k = 0; k < 3; k++)
    if (position[v * 3 + k] === bounds.min[k] || position[v * 3 + k] === bounds.max[k]) locked[v] = 1;
  // A locked tip can still lose its final incident triangle when its unlocked
  // neighbors collapse. Preserve those complete triangles, not isolated points.
  const extrema = locked.slice();
  for (let t = 0; t < indices.length; t += 3)
    if (extrema[indices[t]] || extrema[indices[t + 1]] || extrema[indices[t + 2]])
      for (let k = 0; k < 3; k++) locked[indices[t + k]] = 1;
  // Supplier double-sided BLEND needles draw twice in Three. Budget for both.
  const material = json.materials[primitive.material].name;
  const budget = material === 'fir_tree_01_twig' ? 65000 :
    material === 'fir_tree_01_bark' ? 5000 :
    material === 'fir_tree_01_dead_branches' ? 2000 : 12000;
  const start = performance.now();
  const [reduced, error] = simplifier.simplifyWithAttributes(indices, position, 3, attrs, stride,
    Array(stride).fill(0.1), locked, budget * 3, 0.05, ['Permissive']);
  assert(reduced.length / 3 <= budget, `Primitive ${i} did not reach budget: ${reduced.length / 3}`);
  const [remap, count] = simplifier.compactMesh(reduced);
  for (let v = 0; v < extrema.length; v++)
    if (extrema[v]) assert(remap[v] !== 0xffffffff, `Lost extremum in primitive ${i}`);
  const dest = result.meshes[0].primitives[i];
  dest.attributes = {};
  for (const [name, id] of Object.entries(primitive.attributes)) {
    const original = json.accessors[id], source = read(id), width = widths[original.type];
    const compact = new source.constructor(count * width);
    for (let v = 0; v < remap.length; v++) if (remap[v] !== 0xffffffff)
      compact.set(source.subarray(v * width, (v + 1) * width), remap[v] * width);
    dest.attributes[name] = append(compact, original);
  }
  dest.indices = append(reduced, { componentType: 5125, type: 'SCALAR' });
  const record = { primitive: i, material: json.materials[primitive.material].name,
    beforeTriangles: indices.length / 3, afterTriangles: reduced.length / 3, vertices: count,
    relativeError: error, meshoptErrorMeters: error * simplifier.getScale(position, 3),
    milliseconds: performance.now() - start };
  records.push(record); log({ stage: 'primitive-optimized', ...record });
}
// Retain only referenced supplier materials, textures and images.
const materialIds = [...new Set(result.meshes[0].primitives.map(p => p.material))];
result.materials = materialIds.map(id => structuredClone(json.materials[id]));
result.meshes[0].primitives.forEach(p => { p.material = materialIds.indexOf(p.material); });
const textureIds = [];
function textureReferences(value) {
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    if (key.endsWith('Texture') && child?.index !== undefined) {
      if (!textureIds.includes(child.index)) textureIds.push(child.index);
      child.index = textureIds.indexOf(child.index);
    } else textureReferences(child);
  }
}
result.materials.forEach(textureReferences);
result.textures = textureIds.map(id => structuredClone(json.textures[id]));
const imageIds = [...new Set(result.textures.map(t => t.source))];
result.images = imageIds.map(id => structuredClone(json.images[id]));
result.textures.forEach(t => { t.source = imageIds.indexOf(t.source); });
const buffer = Buffer.concat(chunks);
result.buffers = [{ uri: `${stem}.bin`, byteLength: buffer.length }];
const triangles = records.reduce((n, r) => n + r.afterTriangles, 0);
const mainPassTriangles = records.reduce((n, r) => n + r.afterTriangles * (r.material === 'fir_tree_01_twig' ? 2 : 1), 0);
assert(triangles <= 150000);
assert(mainPassTriangles <= 150000);
writeFileSync(new URL(`${stem}.bin`, target), buffer);
writeFileSync(new URL(`${stem}.gltf`, target), JSON.stringify(result));
for (const image of result.images) {
  const path = new URL(image.uri, target);
  mkdirSync(dirname(path.pathname), { recursive: true });
  copyFileSync(resolve(acquired, image.uri), path);
}
const provenance = JSON.parse(readFileSync(resolve(acquired, '../acquisition.json')));
provenance.derivative = { tool: 'meshoptimizer 1.0.1 (MIT)', selectedNode: json.nodes[selected].name,
  removedDisplayTranslation: json.nodes[selected].translation, scale: 1, triangles, mainPassTriangles, binaryBytes: buffer.length,
  binarySHA256: hash(buffer), gltfSHA256: hash(Buffer.from(JSON.stringify(result))), records,
  policy: 'Original attributes/materials retained at surviving vertices; extrema locked. No runtime external URLs. Dev only; non-solid trunks block release.' };
writeFileSync(new URL('PROVENANCE.json', target), JSON.stringify(provenance, null, 2) + '\n');
writeFileSync(resolve(out, 'optimization.json'), JSON.stringify(provenance.derivative, null, 2) + '\n');
log({ stage: 'optimization-complete', triangles, mainPassTriangles, bytes: buffer.length, sha256: hash(buffer) });
