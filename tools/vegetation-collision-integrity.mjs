import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('../', import.meta.url)), out = resolve(process.argv[2]);
const base = 'dbce140e9b37de88aa5eb90c06f9ff567ab13990';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const allowed = new Set(['src/world/map.js', 'src/world/coastal-vegetation.js', 'tools/vegetation-mature-checks.mjs']);
const protectedHashes = {};
const files = execFileSync('git', ['-C', root, 'ls-tree', '-r', '--name-only', base]).toString().trim().split('\n');
for (const file of files) {
  if (allowed.has(file)) continue;
  const original = execFileSync('git', ['-C', root, 'show', `${base}:${file}`], { maxBuffer: 100 * 1024 * 1024 });
  const current = readFileSync(resolve(root, file));
  assert.equal(hash(current), hash(original), file);
  protectedHashes[file] = hash(current);
}
const dir = resolve(root, 'src/world/assets/fir_tree_01');
const gltf = JSON.parse(readFileSync(resolve(dir, 'fir_tree_01_c_lod.gltf')));
const binary = readFileSync(resolve(dir, 'fir_tree_01_c_lod.bin'));
const trunk = gltf.meshes[0].primitives.find(p => gltf.materials[p.material].name === 'fir_tree_01_trunk_c');
assert(trunk && !trunk.attributes.TEXCOORD_0, 'Preserve source UV limitation');
assert.equal(gltf.accessors[trunk.indices].count / 3, 12000);
const array = (id, Type, width) => {
  const a = gltf.accessors[id], v = gltf.bufferViews[a.bufferView], start = (v.byteOffset || 0) + (a.byteOffset || 0);
  return new Type(binary.buffer.slice(binary.byteOffset + start, binary.byteOffset + start + a.count * width * Type.BYTES_PER_ELEMENT));
};
const p = array(trunk.attributes.POSITION, Float32Array, 3), idx = array(trunk.indices, Uint32Array, 1);
const vertices = new Map(), welded = [];
for (let i = 0; i < p.length; i += 3) {
  const key = [...p.slice(i, i + 3)].map(x => Math.round(x * 1e5)).join(',');
  if (!vertices.has(key)) vertices.set(key, vertices.size);
  welded.push(vertices.get(key));
}
const edges = new Map();
for (let i = 0; i < idx.length; i += 3) for (let j = 0; j < 3; j++) {
  const a = welded[idx[i + j]], b = welded[idx[i + (j + 1) % 3]], key = a < b ? `${a},${b}` : `${b},${a}`;
  edges.set(key, (edges.get(key) || 0) + 1);
}
const topology = { weldedVertices: vertices.size, edges: edges.size,
  boundaryEdges: [...edges.values()].filter(n => n === 1).length, nonmanifoldEdges: [...edges.values()].filter(n => n > 2).length };
const dist = [];
function walk(path) { for (const e of readdirSync(path, { withFileTypes: true })) e.isDirectory() ? walk(resolve(path, e.name)) : dist.push(resolve(path, e.name)); }
walk(resolve(root, 'dist'));
for (const file of dist) {
  assert(!/fir_tree|pine_sapling|coastal-vegetation/.test(file));
  if (/\.(js|html)$/.test(file)) assert(!/fir_tree_01|coastal-vegetation|vegetationReady/.test(readFileSync(file, 'utf8')));
}
const tag = execFileSync('git', ['-C', root, 'rev-parse', '1.0']).toString().trim();
assert.equal(tag, '24039b57e67cf7d2cb592a51236e09bbe862c430');
const result = { status: 'PASS', base, tag, protectedHashes, topology, trunkTriangles: 12000,
  trunkBounds: gltf.accessors[trunk.attributes.POSITION], productionFilesInspected: dist.length };
writeFileSync(resolve(out, 'integrity.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ status: result.status, protectedFiles: Object.keys(protectedHashes).length, topology, productionFiles: dist.length, tag }));
