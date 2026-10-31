import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
const base = new URL('../public/courtyard35/', import.meta.url);
const source = new OBJLoader().parse(readFileSync(new URL('original/sponza.obj', base), 'utf8'));
const g = JSON.parse(readFileSync(new URL('sponza.gltf', base)));
const bin = readFileSync(new URL('sponza.bin', base));
const attr = i => {
  const a = g.accessors[i], v = g.bufferViews[a.bufferView];
  const size = a.type === 'VEC2' ? 2 : 3, offset = (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
  return Array.from({ length: a.count * size }, (_, n) => bin.readFloatLE(offset + n * 4));
};
const meshes = [];
source.traverse(o => { if (o.isMesh) meshes.push(o); });
assert.equal(g.meshes.length, meshes.length);
let vertices = 0, archVertices = 0, oldMappingMismatches = 0;
for (let i = 0; i < meshes.length; i++) {
  const o = meshes[i], mesh = g.meshes[i], geo = o.geometry;
  assert.equal(mesh.name, o.name);
  const groups = geo.groups.length ? geo.groups : [{ start: 0, count: geo.attributes.position.count, materialIndex: 0 }];
  assert.equal(mesh.primitives.length, groups.length);
  for (let j = 0; j < groups.length; j++) {
    const group = groups[j], p = mesh.primitives[j], m = [o.material].flat()[group.materialIndex];
    assert.equal(g.materials[p.material].name, m.name, 'original usemtl association');
    for (const [key, semantic, size] of [['position', 'POSITION', 3], ['normal', 'NORMAL', 3], ['uv', 'TEXCOORD_0', 2]]) {
      const actual = attr(p.attributes[semantic]), original = geo.attributes[key].array;
      for (let k = 0; k < actual.length; k++) {
        const value = original[group.start * size + k];
        const expected = key === 'uv' && k % 2 === 1 ? Math.fround(1 - value) : value;
        assert.equal(actual[k], expected, `${o.name}/${m.name}/${key}/${k}`);
        if (key === 'uv' && k % 2 === 1 && actual[k] !== value) oldMappingMismatches++;
      }
    }
    vertices += group.count;
    if (m.name === 'arch') archVertices += group.count;
  }
}
assert(oldMappingMismatches > 0, 'negative control distinguishes unchanged OBJ V');
assert.equal(g.extensionsUsed, undefined, 'no texture transform override');
const arch = g.materials.find(m => m.name === 'arch');
assert.deepEqual(arch.pbrMetallicRoughness.baseColorFactor, [1, 1, 1, 1]);
assert.equal(g.images[g.textures[arch.pbrMetallicRoughness.baseColorTexture.index].source].uri,
  'original/textures/sponza_arch_diff.png');
const result = { status: 'PASS', meshes: meshes.length, vertices, archVertices, oldMappingMismatches,
  verified: 'Every source position/normal/U unchanged; every V exactly float32(1-sourceV); every original usemtl association retained' };
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
