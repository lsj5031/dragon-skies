import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const root = new URL('../', import.meta.url);
const hash = b => createHash('sha256').update(b).digest('hex');
const base = '16ee7e1aa539644d846e9f671d6fc10b1e3f9cd3';
const provenance = JSON.parse(readFileSync(new URL('public/assetreplacement52/PROVENANCE.json', root)));
for (const [p, v] of Object.entries(provenance.files)) {
  const bytes = readFileSync(new URL('public/assetreplacement52/' + p, root));
  assert.equal(hash(bytes), v.sha256); assert.equal(bytes.length, v.bytes);
}
assert.equal(hash(readFileSync(new URL('public/assetreplacement52/author-archive.tar.gz', root))), provenance.archiveSha256);
const b = readFileSync(new URL('public/assetreplacement52/dragon.glb', root));
assert.equal(b.toString('utf8', 0, 4), 'glTF');
const gltf = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)));
assert.equal(gltf.skins[0].joints.length, 65);
assert.equal(gltf.accessors[gltf.meshes[0].primitives[0].indices].count / 3, 2698);
assert.deepEqual(gltf.animations.map(a => a.name), ['Flying-loop', 'Idle-loop', 'Run-loop', 'Walk-loop']);
// Preserve every tracked asset and all gameplay/geometry/camera code, byte exact.
const files = execFileSync('git', ['-C', root.pathname, 'ls-tree', '-r', base], {encoding:'utf8'}).trim().split('\n');
let preserved = 0;
for (const row of files) {
  const [meta, p] = row.split('\t');
  if (p === 'src/main.js' || (!p.startsWith('src/') && !p.startsWith('public/'))) continue;
  const bytes = readFileSync(new URL(p, root));
  const blob = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
  assert.equal(blob, meta.split(' ')[2], p);
  preserved++;
}
const main = readFileSync(new URL('src/main.js', root), 'utf8');
const baseMain = execFileSync('git',['-C',root.pathname,'show',`${base}:src/main.js`],{encoding:'utf8'});
assert.equal(main.replace(/if \(import\.meta\.env\.DEV && params\.get\('dragonAsset'\) === 'whole52' && dragon\) \{[\s\S]*?\n\}\nelse if/, 'if'), baseMain);
for (const f of readdirSync(new URL('dist/assets/', root))) if (f.endsWith('.js')) {
  const text = readFileSync(new URL('dist/assets/' + f, root), 'utf8');
  for (const marker of ['whole52','__wholeDragon52','assetreplacement52','WHOLE dragon comparison']) assert(!text.includes(marker), marker);
}
assert(!existsSync(new URL('dist/assetreplacement52',root)));
let originals = 0;
if (process.argv[2]) {
  const report = JSON.parse(readFileSync(resolve(process.argv[2], 'sample-report.json')));
  assert.equal(report.pass, true);
  assert.equal(report.captures.length, 16);
  for (const capture of report.captures) {
    const png = readFileSync(capture.file);
    assert.equal(hash(png), capture.sha256);
    assert.equal(png.readUInt32BE(16), 1600);
    assert.equal(png.readUInt32BE(20), 900);
    originals++;
  }
}
console.log(JSON.stringify({pass:true,preserved,triangles:2698,bones:65,clips:4,productionExcluded:true,originals}));
