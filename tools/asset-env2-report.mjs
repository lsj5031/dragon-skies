import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, relative } from 'node:path';

const root = resolve(import.meta.dirname, '..'), out = resolve(process.argv[2]);
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const files = folder => readdirSync(folder).flatMap(name => {
  const path = resolve(folder, name);
  return statSync(path).isDirectory() ? files(path) : [path];
});
const record = path => ({ path: relative(root, path), bytes: statSync(path).size, sha256: hash(path) });
const provenance = JSON.parse(readFileSync(resolve(root, 'src/world/assets/namaqualand_boulder_02/PROVENANCE.json')));
const assets = files(resolve(root, 'src/world/assets/namaqualand_boulder_02')).map(record);
for (const d of provenance.downloads) {
  const path = resolve(root, 'src/world/assets/namaqualand_boulder_02', d.path);
  if (hash(path) !== d.sha256) throw new Error(`Source fingerprint mismatch: ${d.path}`);
}
const production = files(resolve(root, 'dist')).map(record);
if (production.some(f => /coast_rocks_02|fir_tree|preview|thumbnail|asset-trial-env1/.test(f.path)))
  throw new Error('Unselected trial material leaked into production');
const sources = [
  'README.md', 'package.json', 'src/world/coastal-boulders.js', 'src/world/map.js',
  'src/world/collision.js', 'tools/build.mjs', 'tools/asset-env2-game.mjs',
  'tools/asset-env2-checks.mjs', 'tools/asset-env2-report.mjs',
].map(p => record(resolve(root, p)));
const images = files(out).filter(p => /\.(png|jpe?g)$/.test(p)).map(path => ({
  path: relative(out, path), bytes: statSync(path).size, sha256: hash(path),
}));
const reports = files(out).filter(p => /game-report\.json$|checks\.json$|production-smoke\.json$/.test(p)).map(path => ({
  path: relative(out, path), sha256: hash(path), report: JSON.parse(readFileSync(path)),
}));
const manifest = {
  status: 'implemented; validation reports and preserved failures attached',
  baseCommit: 'e0f7cda2ab631ab1ed771281dc47504a9cd69a01',
  source: provenance.page, license: provenance.license, authors: provenance.authors,
  licensePage: provenance.licensePage, legal: provenance.licenseLegal,
  downloads: provenance.downloads, assets, sources, images, reports, production,
  productionBytes: production.reduce((n, f) => n + f.bytes, 0),
  inspected: [
    'pass1/baseline-near.png', 'pass1/candidate-near.png', 'pass1/candidate-detail.png',
    'pass1/candidate-orbit.png', 'pass1/candidate-far.png', 'pass1/flight-head-on-5.png',
    'pass2/candidate-near.png', 'pass2/candidate-detail.png', 'pass2/candidate-orbit.png',
    'pass2/flight-head-on-23.png',
  ],
  costs: {
    placements: 3, trianglesPerPlacement: 97964, totalPlacedTriangles: 293892,
    sharedGeometryBytes: 2297768, sharedTextureRgba8MipEstimateBytes: 67108864,
    collisionRawTriangleRecordEstimateBytes: 293892 * 20 * 8,
    memoryEstimateExcludes: 'JS objects/indexes, decode copies, IBL, render targets, world and driver overhead',
  },
  gaps: [
    'No authored LOD, texture/mesh compression, sustained FPS or mobile benchmark.',
    'Exact high-detail collision is CPU/memory-expensive near contacts; no performance equivalence claim.',
    'Open source underside is buried, not watertight. Burial measured for these three fixed placements only.',
    'Solid response uses the existing post-pose resolver, not continuous nonlinear full-rig solid collision.',
    'Warm scan remains more brown/detailed than procedural trees; image inspection is not aesthetic equivalence.',
    'Disposal is terminal scene-resource disposal; no live collision-unregistration API is added.',
  ],
};
writeFileSync(resolve(out, 'evidence-manifest.json'), JSON.stringify(manifest, null, 2));
console.log(JSON.stringify({ assets: assets.length, sources: sources.length, images: images.length, reports: reports.length, productionBytes: manifest.productionBytes }));
