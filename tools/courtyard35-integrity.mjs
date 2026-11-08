import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const base = new URL('../public/courtyard35/', import.meta.url);
const hash = b => createHash('sha256').update(b).digest('hex');
const p = JSON.parse(readFileSync(new URL('PROVENANCE.json', base)));
const archive = new URL('../archive/courtyard35/source.zip', import.meta.url);
assert.equal(hash(readFileSync(archive)), p.archiveSHA256);
for (const f of [...p.files, ...p.derived]) {
  const b = readFileSync(new URL(f.path, base));
  assert.equal(b.length, f.bytes, f.path); assert.equal(hash(b), f.sha256, f.path);
}
const g = JSON.parse(readFileSync(new URL('sponza.gltf', base)));
let triangles = 0;
for (const mesh of g.meshes) for (const primitive of mesh.primitives) {
  const a = g.accessors[primitive.attributes.POSITION], view = g.bufferViews[a.bufferView];
  assert.equal(a.count % 3, 0); assert((a.byteOffset ?? 0) + a.count * 12 <= view.byteLength);
  triangles += a.count / 3;
}
assert.equal(triangles, 262267); assert.equal(g.images.length, 24);
assert.equal(g.materials.length, 25); assert.equal(g.meshes.length, 381);
const textures = g.images.map(i => {
  const b = readFileSync(new URL(i.uri, base));
  assert.equal(b.subarray(1, 4).toString(), 'PNG');
  return { path: i.uri, width: b.readUInt32BE(16), height: b.readUInt32BE(20), colorType: b[25], sha256: hash(b) };
});
for (const m of g.materials.filter(m => m.alphaMode === 'MASK')) {
  const image = textures[g.textures[m.pbrMetallicRoughness.baseColorTexture.index].source];
  assert.equal(image.colorType, 6, `${m.name} must retain the archive's packed alpha`);
}
const out = new URL('../.cloudflare/output/v0/workers/default/assets/', import.meta.url);
assert(existsSync(new URL('index.html', out)));
// The trial source archive is provenance only and must not ship: Workers rejects
// it at 76 MB. The trial's runtime assets stay served.
assert(!existsSync(new URL('courtyard35/source.zip', out)));
const result = { status: 'PASS', verifiedFiles: p.files.length + p.derived.length + 1, triangles, textures, releaseBundleExcludesArchive: true };
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
