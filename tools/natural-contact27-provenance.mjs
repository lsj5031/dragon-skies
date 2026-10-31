import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';

const root = resolve(new URL('..', import.meta.url).pathname), out = resolve(process.argv[2]);
const hash = data => createHash('sha256').update(data).digest('hex');
const manifests = [
  'src/world/assets/jacaranda_tree_author_lod1/PROVENANCE.json',
  'src/world/assets/jacaranda_tree_author_material/PROVENANCE.json',
  'src/world/assets/jacaranda_tree/provenance.json',
  'src/world/assets/namaqualand_boulder_02/PROVENANCE.json',
  'src/world/assets/pine_sapling_small/provenance.json',
  'public/ground-trial/grass001/provenance.json',
];
const assets = manifests.map(path => {
  const bytes = readFileSync(resolve(root, path)), p = JSON.parse(bytes);
  assert.equal(p.license, 'CC0-1.0');
  const files = (p.files ?? p.downloads).map(f => {
    const relative = f.file ?? f.path, file = resolve(root, dirname(path), relative);
    const sha256 = hash(readFileSync(file));
    assert.equal(sha256, f.sha256, `${path}: ${relative}`);
    return { path: file, sha256 };
  });
  return { path, sha256: hash(bytes), source: p.source ?? p.sourceURL ?? p.page ?? p.pageURL,
    authors: p.authors ?? p.publisher, license: p.license, files };
});
writeFileSync(resolve(out, 'provenance.json'), JSON.stringify(assets, null, 2) + '\n');
const observerRoot = '/Users/liu/Code/wingsoffire-cg-observer26-20261101';
const copied = ['tools/player-body-observer.mjs', 'tools/player-body-observer-regression.mjs'].map(path => {
  const source = readFileSync(resolve(observerRoot, path)), local = readFileSync(resolve(root, path));
  assert(source.equals(local), 'Exact authorized observer-only copy');
  return { path, sha256: hash(local), sourceSHA: execFileSync('git', ['-C', observerRoot, 'rev-parse', 'HEAD'],
    { encoding: 'utf8' }).trim() };
});
writeFileSync(resolve(out, 'observer-provenance.json'), JSON.stringify(copied, null, 2) + '\n');
console.log(JSON.stringify({ assets: assets.length, copied }));
