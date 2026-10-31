import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const base = new URL('../public/courtyard35/', import.meta.url);
const obj = new OBJLoader().parse(readFileSync(new URL('original/sponza.obj', base), 'utf8'));
const mtl = readFileSync(new URL('original/sponza.mtl', base), 'utf8').replaceAll('\\', '/');
const g = { asset: { version: '2.0', generator: 'courtyard35 maintained Three.js OBJLoader 0.180.0; local conversion', copyright: 'Frank Meinl / Crytek 2010; Morgan McGuire archive corrections; CC BY 3.0 per archive' }, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [], textures: [], images: [], samplers: [{ wrapS: 10497, wrapT: 10497 }], accessors: [], bufferViews: [], buffers: [{ uri: 'sponza.bin', byteLength: 0 }] };
const materials = new Map(), textureMap = new Map();
const texture = uri => {
  if (!textureMap.has(uri)) {
    const i = g.images.length;
    readFileSync(new URL(uri, base));
    g.images.push({ uri });
    g.textures.push({ source: i, sampler: 0 }); textureMap.set(uri, i);
  }
  return { index: textureMap.get(uri) };
};
for (const block of mtl.split(/^newmtl /m).slice(1)) {
  const name = block.split(/\r?\n/)[0].trim();
  const diffuse = block.match(/^\s*map_Kd\s+(.+)$/m)?.[1].trim();
  const kd = block.match(/^\s*Kd\s+(.+)$/m)?.[1].trim().split(/\s+/).map(Number) ?? [1, 1, 1];
  const alpha = /^\s*map_d\s+/m.test(block);
  const mat = { name, pbrMetallicRoughness: { baseColorFactor: [...kd, 1], metallicFactor: 0, roughnessFactor: .9, ...(diffuse ? { baseColorTexture: texture(alpha ? `textures/${name}-base-alpha.png` : 'original/' + diffuse) } : {}) }, ...(alpha ? { alphaMode: 'MASK', alphaCutoff: .5, doubleSided: true } : {}) };
  materials.set(name, g.materials.length); g.materials.push(mat);
}
const chunks = [];
let offset = 0, triangles = 0;
function attribute(a, type) {
  const b = Buffer.from(a.array.buffer, a.array.byteOffset, a.array.byteLength);
  const padded = Buffer.alloc(Math.ceil(b.length / 4) * 4); b.copy(padded);
  const view = g.bufferViews.length; g.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: b.length, target: 34962 });
  chunks.push(padded); offset += padded.length;
  const accessor = { bufferView: view, componentType: 5126, count: a.count, type };
  if (type === 'VEC3') {
    accessor.min = [Infinity, Infinity, Infinity]; accessor.max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
      accessor.min[k] = Math.min(accessor.min[k], a.array[i * 3 + k]);
      accessor.max[k] = Math.max(accessor.max[k], a.array[i * 3 + k]);
    }
  }
  const index = g.accessors.length; g.accessors.push(accessor); return index;
}
obj.traverse(o => {
  if (!o.isMesh) return;
  const geometry = o.geometry, attributes = {};
  // OBJ texture V starts at the bottom; glTF starts at the top and its loader
  // deliberately disables texture.flipY. Preserve the author's image mapping.
  const uv = geometry.attributes.uv;
  if (uv) for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  for (const [name, semantic, type] of [['position', 'POSITION', 'VEC3'], ['normal', 'NORMAL', 'VEC3'], ['uv', 'TEXCOORD_0', 'VEC2']])
    if (geometry.attributes[name]) attributes[semantic] = attribute(geometry.attributes[name], type);
  const groups = geometry.groups.length ? geometry.groups : [{ start: 0, count: geometry.attributes.position.count, materialIndex: 0 }];
  const primitives = groups.map(group => {
    const attrs = {};
    for (const [semantic, i] of Object.entries(attributes)) {
      const original = g.accessors[i], clone = { ...original, byteOffset: group.start * (semantic === 'TEXCOORD_0' ? 8 : 12), count: group.count };
      attrs[semantic] = g.accessors.length; g.accessors.push(clone);
    }
    triangles += group.count / 3;
    const material = [o.material].flat()[group.materialIndex];
    if (!materials.has(material.name)) throw Error('Missing material ' + material.name);
    return { attributes: attrs, material: materials.get(material.name) };
  });
  const mesh = g.meshes.length; g.meshes.push({ name: o.name, primitives });
  g.scenes[0].nodes.push(g.nodes.length); g.nodes.push({ mesh, name: o.name });
});
g.buffers[0].byteLength = offset;
writeFileSync(new URL('sponza.bin', base), Buffer.concat(chunks));
writeFileSync(new URL('sponza.gltf', base), JSON.stringify(g));
const p = JSON.parse(readFileSync(new URL('PROVENANCE.json', base)));
p.conversion = { triangles, meshes: g.meshes.length, materials: g.materials.length, textures: g.images, changes: 'OBJLoader preserves positions/normals; OBJ UV converted to glTF top-left image origin with (u, 1-v); MTL Kd/map_Kd to PBR base color; original map_d explicitly packed into derived RGBA base-color PNGs; metallic 0 roughness 0.9; source bump/specular maps retained but not wired (no direct core glTF equivalence).' };
p.derived = ['sponza.bin', 'sponza.gltf', ...g.images.map(i => i.uri).filter(p => !p.startsWith('original/'))].map(path => { const b = readFileSync(new URL(path, base)); return { path, bytes: b.length, sha256: createHash('sha256').update(b).digest('hex') }; });
writeFileSync(new URL('PROVENANCE.json', base), JSON.stringify(p, null, 2));
console.log(p.conversion, p.derived);
