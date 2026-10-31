import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const root = new URL('../public/dragon33/', import.meta.url);
const sha = b => createHash('sha256').update(b).digest('hex');
const provenance = JSON.parse(readFileSync(new URL('PROVENANCE.json', root)));
const result = { files: [], models: [], productionExcluded: false };
for (const f of provenance.files) {
  const data = readFileSync(new URL(f.file, root));
  assert.equal(data.length, f.bytes);
  assert.equal(sha(data), f.sha256);
  result.files.push({ file: f.file, sha256: sha(data) });
  if (!f.file.endsWith('.glb')) continue;
  assert.equal(data.readUInt32LE(0), 0x46546c67);
  assert.equal(data.readUInt32LE(8), data.length);
  const jsonLength = data.readUInt32LE(12);
  const doc = JSON.parse(data.subarray(20, 20 + jsonLength));
  const binaryStart = 28 + jsonLength;
  const model = { file: f.file, asset: doc.asset, meshes: [], images: [], animations: doc.animations?.length ?? 0,
    skins: doc.skins?.length ?? 0 };
  for (const m of doc.meshes) model.meshes.push({ name: m.name, triangles:
    m.primitives.reduce((n, p) => n + doc.accessors[p.indices].count / 3, 0) });
  for (const image of doc.images) {
    assert.equal(image.uri, undefined, 'all original textures embedded');
    const view = doc.bufferViews[image.bufferView];
    const bytes = data.subarray(binaryStart + (view.byteOffset ?? 0), binaryStart + (view.byteOffset ?? 0) + view.byteLength);
    model.images.push({ mimeType: image.mimeType, bytes: bytes.length, sha256: sha(bytes) });
  }
  assert.equal(model.animations, 0); assert.equal(model.skins, 0);
  if (f.file.startsWith('Dragon')) assert.equal(model.meshes.find(m => m.name === 'Dragon').triangles, 91216);
  else assert.equal(doc.asset.extras.license.split(' ')[0], 'CC-BY-4.0');
  result.models.push(model);
}
const dist = new URL('../dist/', import.meta.url);
assert(!existsSync(new URL('dragon33/', dist)));
for (const f of readdirSync(new URL('assets/', dist))) {
  assert(!/DragonAttenuation|MosquitoInAmber|dragon33/.test(f));
  if (f.endsWith('.js')) assert(!/STATIC SCULPTURE|Sculpture trial timed out|createSculptureTrial|dragon33\/|MosquitoInAmber|DragonAttenuation/.test(
    readFileSync(new URL(`assets/${f}`, dist), 'utf8')), 'trial code absent from production');
}
result.productionExcluded = true;
if (process.argv[2]) writeFileSync(resolve(process.argv[2]), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
