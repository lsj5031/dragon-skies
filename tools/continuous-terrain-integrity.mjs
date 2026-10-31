import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const repo = fileURLToPath(new URL('../', import.meta.url)), out = resolve(process.argv[2]);
const base = '389721f1bb957710a990f74e66a58111b87ded9a';
const hash = b => createHash('sha256').update(b).digest('hex');
const json = p => JSON.parse(readFileSync(p));
const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' }).trim();
const report = json(join(out, 'evidence/report.json'));
const lifecycle = json(join(out, 'lifecycle/report.json'));
assert.equal(report.status, 'PASS');
assert.equal(lifecycle.status, 'PASS');
assert.equal(report.captures.length, 14);
assert.equal(report.modes.candidate.solidTriangles, 2314);
assert.equal(report.modes.candidate.state.collisionTriangles, 2314);
assert.equal(lifecycle.modes['model-abort'].status, 'fallback');
assert(lifecycle.modes['missing-collision'].regressionGateRejected);
assert.equal(lifecycle.modes.context.collision, report.modes.baseline.collision);
assert(lifecycle.modes.context.originalTerrainRestored);
assert.equal(lifecycle.modes.context.materialDisposals, 1);
assert(lifecycle.modes.identity.active && lifecycle.modes.identity.materialIdentity &&
  lifecycle.modes.identity.geometryIdentity && lifecycle.modes.identity.indexIdentity);
assert.equal(lifecycle.modes.identity.releaseDisposals, 0);
assert.equal(lifecycle.modes.identity.ownedDisposals, 1);
for (const [p, sha] of Object.entries(report.sourceSHA256))
  assert.equal(hash(readFileSync(join(repo, p))), sha, p);
for (const c of report.captures) {
  const bytes = readFileSync(c.path);
  assert.equal(hash(bytes), c.sha256);
  assert.equal(bytes.readUInt32BE(16), 1600);
  assert.equal(bytes.readUInt32BE(20), 900);
  assert.equal(hash(JSON.stringify(c.state)), c.stateSHA256);
  assert.equal(c.stateSHA256, report.captures.find(v => v.mode === 'baseline' && v.name === c.name).stateSHA256);
}
const root = join(repo, 'public/asset-trial-kit23');
const provenance = json(join(root, 'PROVENANCE.json'));
assert.equal(provenance.license, 'CC0-1.0');
assert.equal(provenance.models.length, 329);
assert(/Creative Commons Zero, CC0/.test(readFileSync(join(root, 'License.txt'), 'utf8')));
assert.equal(hash(readFileSync(join(root, 'kenney_nature-kit.zip'))), provenance.archive.sha256);
const assets = {};
for (const f of provenance.models) {
  const bytes = readFileSync(join(root, f.path));
  assert.equal(hash(bytes), f.sha256);
  assert.equal(bytes.length, f.bytes);
  assets[f.path] = f.sha256;
}
const gates = {};
for (const p of ['tools/ground-blend-pixels.mjs', 'tools/foldtest.mjs',
  'src/world/collision.js', 'src/dragon/dragon.js', 'src/main.js',
  'src/world/nature-kit-adapted.js', 'src/world/nature-kit-trial.js',
  'tools/nature-kit-adapted-trial.mjs', 'tools/nature-kit-adapted-lifecycle.mjs',
  'tools/nature-kit-adapted.md', 'README.md', 'HANDOFF.md']) {
  const bytes = readFileSync(join(repo, p));
  assert.equal(hash(bytes), hash(execFileSync('git', ['-C', repo, 'show', `${base}:${p}`])));
  gates[p] = hash(bytes);
}
const refs = { main: git('rev-parse', 'refs/heads/main'), tag1: git('rev-parse', 'refs/tags/1.0') };
assert.equal(refs.main, 'f1eff26e043e79b5dc6d5e4e35eb4cce38c94f25');
assert.equal(refs.tag1, '24039b57e67cf7d2cb592a51236e09bbe862c430');
assert.equal(git('cat-file', '-t', 'refs/tags/1.0'), 'tag');
const production = {};
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else {
      assert(!/asset-trial-kit23|continuous-terrain|kenney_nature/.test(path));
      if (path.endsWith('.js'))
        assert(!/natureKitReady|sceneAsset|__world|__three|continuous-terrain/.test(readFileSync(path, 'utf8')));
      production[path.slice(repo.length)] = hash(readFileSync(path));
    }
  }
}
walk(join(repo, 'dist'));
const priorRoot = '/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A';
assert.deepEqual(production, json(join(priorRoot, 'kit24/verified/provenance.json')).production);
const pixels = json(join(priorRoot, 'biome20/pixels/report.json'));
assert.equal(pixels.status, 'FAIL');
assert.equal(pixels.results.outsideDifferences, 7);
assert.equal(pixels.results.outsideMaxChannelDelta, 1);
const source = readFileSync(join(repo, 'src/world/continuous-terrain-trial.js'), 'utf8');
assert(!/ground_grass|cliff_block|terrace/.test(source));
const scoped = ['src/world/map.js', 'src/world/continuous-terrain-trial.js',
  'tools/continuous-terrain-trial.mjs', 'tools/continuous-terrain-lifecycle.mjs',
  'tools/continuous-terrain-integrity.mjs', 'tools/continuous-terrain.md'];
const changed = git('diff', '--name-only', base, '--').split('\n').filter(Boolean);
assert(changed.every(p => scoped.includes(p)), 'no unrelated tracked work changed');
writeFileSync(join(out, 'provenance.json'), JSON.stringify({
  status: 'PASS', base, head: git('rev-parse', 'HEAD'), refs, assets, gates, production,
  changed, sourceSHA256: Object.fromEntries(scoped.map(p => [p, hash(readFileSync(join(repo, p)))])),
  archiveSHA256: provenance.archive.sha256, license: provenance.license,
  productionByteEqualToKit24: true,
  reportSHA256: hash(readFileSync(join(out, 'evidence/report.json'))),
  lifecycleSHA256: hash(readFileSync(join(out, 'lifecycle/report.json'))),
  originals: report.captures.map(({ mode, name, sha256, stateSHA256 }) => ({ mode, name, sha256, stateSHA256 })),
  currentFold: { exact12phase: [0,0], historicalExpectedFail: [392,373], rerun: false },
  continuityNegative: { denseSteps: 244, originalBlocked: 102, gladeBlocked: 54,
    worst: ['124/124', '284/284'], gladeFourIsolated: [0,0,0,0], rerun: false },
  strictArchivedPixels: { status: 'FAIL', outside: 7, maxChannelDelta: 1, threshold: 0 },
  acceptance: 'not awarded; parent alone decides'
}, null, 2) + '\n');
console.log('PASS immutable licensed assets, protected refs/gates, matched originals and byte-identical production');
