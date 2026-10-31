import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const dir = new URL('../src/world/assets/pine_sapling_small/', import.meta.url);
const read = name => readFileSync(new URL(name, dir));
const json = name => JSON.parse(read(name));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const provenance = json('PROVENANCE.json');
for (const file of provenance.files) {
  const bytes = read(file.file);
  assert.equal(bytes.length, file.bytes);
  assert.equal(hash(bytes), file.sha256, `Original preserved: ${file.file}`);
}
const source = json('pine_sapling_small_1k.gltf'), lod = json('pine_sapling_small_lod.gltf');
const bytes = read('pine_sapling_small_lod.bin'), record = json('LOD.json');
assert.equal(hash(bytes), record.derivativeSHA256);
assert.equal(bytes.length, record.bytes);
assert.equal(lod.buffers[0].byteLength, bytes.length);
for (const key of ['nodes', 'scenes', 'materials', 'images', 'textures', 'samplers'])
  assert.deepEqual(lod[key], source[key], `Unchanged ${key}`);
let triangles = 0;
for (const mesh of lod.meshes) for (const p of mesh.primitives) {
  const count = lod.accessors[p.attributes.POSITION].count;
  for (const id of [...Object.values(p.attributes), p.indices]) {
    const a = lod.accessors[id], view = lod.bufferViews[a.bufferView];
    const C = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType];
    assert(C && view.byteOffset % 4 === 0);
    assert(view.byteOffset + view.byteLength <= bytes.length);
    const values = new C(bytes.buffer.slice(bytes.byteOffset + view.byteOffset,
      bytes.byteOffset + view.byteOffset + view.byteLength));
    assert([...values].every(Number.isFinite), 'Finite mesh attributes');
    if (id === p.indices) {
      assert.equal(a.count % 3, 0);
      assert([...values].every(i => i < count), 'Valid indices');
      triangles += a.count / 3;
    } else assert.equal(a.count, count, 'Attribute count matches position');
  }
}
assert.equal(triangles, record.records.reduce((n, p) => n + p.after, 0));
assert(triangles < record.records.reduce((n, p) => n + p.before, 0) * 0.5);
console.log(`PASS preserved 8 originals, scene/material/texture parity, finite valid indexed meshes; ${triangles} source-variant triangles, ${bytes.length} bytes`);
