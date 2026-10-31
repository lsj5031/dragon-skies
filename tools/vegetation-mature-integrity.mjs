import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = resolve(process.argv[2]);
const base = '0c643ec3927e687c9f3b1aed151ae0a17af023cc';
const dir = resolve(root, 'src/world/assets/fir_tree_01');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const json = JSON.parse(readFileSync(resolve(dir, 'fir_tree_01_c_lod.gltf')));
const binary = readFileSync(resolve(dir, 'fir_tree_01_c_lod.bin'));
const provenance = JSON.parse(readFileSync(resolve(dir, 'PROVENANCE.json')));
const source = JSON.parse(readFileSync(resolve(out, 'acquired/fir_tree_01_1k.gltf')));
const types = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
function read(id) {
  const a = json.accessors[id], v = json.bufferViews[a.bufferView], Type = types[a.componentType];
  assert(Type && widths[a.type] && !v.byteStride && !a.sparse && v.buffer === 0);
  const start = (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
  const length = a.count * widths[a.type] * Type.BYTES_PER_ELEMENT;
  assert(start >= 0 && start + length <= binary.length);
  return new Type(binary.buffer.slice(binary.byteOffset + start, binary.byteOffset + start + length));
}
let triangles = 0;
for (const p of json.meshes[0].primitives) {
  const indices = read(p.indices), count = json.accessors[p.attributes.POSITION].count;
  assert.equal(indices.length % 3, 0);
  for (const index of indices) assert(index < count);
  triangles += indices.length / 3;
  for (const id of Object.values(p.attributes)) {
    assert.equal(json.accessors[id].count, count);
    for (const value of read(id)) assert(Number.isFinite(value));
  }
}
for (const [i, p] of json.meshes[0].primitives.entries()) {
  const actual = json.accessors[p.attributes.POSITION];
  const original = source.accessors[source.meshes[2].primitives[i].attributes.POSITION];
  assert.deepEqual(actual.min, original.min, `Primitive ${i} minimum preserved`);
  assert.deepEqual(actual.max, original.max, `Primitive ${i} maximum preserved`);
}
for (const file of provenance.files) {
  const bytes = readFileSync(resolve(out, 'acquired', file.file));
  assert.equal(bytes.length, file.bytes);
  assert.equal(hash(bytes), file.sha256);
  assert.equal(createHash('md5').update(bytes).digest('hex'), file.officialMD5);
}
assert.equal(triangles, provenance.derivative.triangles);
assert(triangles <= 150000 && triangles > 0);
assert.equal(binary.length, json.buffers[0].byteLength);
assert.equal(hash(binary), provenance.derivative.binarySHA256);
assert.equal(hash(readFileSync(resolve(dir, 'fir_tree_01_c_lod.gltf'))), provenance.derivative.gltfSHA256);
assert.equal(json.nodes.length, 1);
assert.equal(json.nodes[0].name, source.nodes[2].name);
assert(!json.nodes[0].scale && !json.nodes[0].translation);
for (const image of json.images) {
  assert(!/^(https?:|\/\/|data:)/.test(image.uri));
  const file = provenance.files.find(f => f.file === image.uri);
  assert(file);
  assert.equal(hash(readFileSync(resolve(dir, image.uri))), file.sha256);
}
for (const texture of json.textures) assert(texture.source < json.images.length);
const supplierMaterials = [0, 2, 3, 5].map(i => structuredClone(source.materials[i]));
// Only texture indices are remapped. All material properties stay supplier-authored.
const withoutIndices = value => {
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).filter(([k]) => k !== 'index').map(([k, v]) =>
    [k, Array.isArray(v) ? v : withoutIndices(v)]));
};
assert.deepEqual(json.materials.map(withoutIndices), supplierMaterials.map(withoutIndices));
const preserved = {};
const tracked = execFileSync('git', ['-C', root, 'ls-tree', '-r', '--name-only', '-z', base]).toString().split('\0').filter(Boolean);
for (const file of tracked) {
  if (file === 'src/world/map.js' || file === 'src/world/coastal-vegetation.js') continue;
  const current = readFileSync(resolve(root, file));
  const original = execFileSync('git', ['-C', root, 'show', `${base}:${file}`], { maxBuffer: 100 * 1024 * 1024 });
  assert.equal(hash(current), hash(original), `Protected file changed: ${file}`);
  preserved[file] = hash(current);
}
const tag = execFileSync('git', ['-C', root, 'rev-parse', 'refs/tags/1.0']).toString().trim();
assert.equal(tag, '24039b57e67cf7d2cb592a51236e09bbe862c430');
const treeSource = readFileSync(resolve(root, 'src/world/map.js'), 'utf8');
assert(treeSource.includes("import.meta.env.DEV && ['trial', 'source', 'mature']"));
const distFiles = [];
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = resolve(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else distFiles.push(path);
  }
}
assert(existsSync(resolve(root, 'dist')));
walk(resolve(root, 'dist'));
assert(!distFiles.some(f => /fir_tree|pine_sapling|coastal-vegetation/.test(f)));
for (const path of distFiles.filter(f => /\.(js|html)$/.test(f))) {
  const body = readFileSync(path, 'utf8');
  assert(!body.includes('fir_tree_01') && !body.includes('coastal-vegetation'));
}
const result = { status: 'PASS', triangles, binaryBytes: binary.length, binarySHA256: hash(binary),
  originalFilesVerified: provenance.files.length, localTextureFilesVerified: json.images.length,
  protectedFilesVerified: Object.keys(preserved).length, tag, preserved,
  productionFilesInspected: distFiles.length, productionVegetationPayload: false };
writeFileSync(resolve(out, 'integrity.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ ...result, preserved: `${Object.keys(preserved).length} exact file hashes in integrity.json` }));
