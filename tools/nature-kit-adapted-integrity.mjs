import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const repo = fileURLToPath(new URL('../', import.meta.url)), out = resolve(process.argv[2]);
const base = '969e0deaba23d8bbb834a7d342ba223bf30256ac';
const hash = b => createHash('sha256').update(b).digest('hex');
const json = p => JSON.parse(readFileSync(p));
const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' }).trim();
const report = json(join(out, 'evidence/report.json'));
const lifecycle = json(join(out, 'lifecycle/report.json'));
assert.equal(report.status, 'PASS');
assert.equal(lifecycle.status, 'PASS');
const replay = json(join(out, 'replay-diff.json'));
assert.equal(replay.status, 'FAIL', 'strict current replay failure must remain explicit');
assert.equal(replay.stateEqual, 14);
assert.equal(replay.pngByteEqual, 12);
const order = json(join(out, '../order-diagnostic/report.json'));
assert(order.reproducesBothOriginals, 'retain controlled historical tree-edge reproduction');
assert.equal(report.captures.length, 14);
assert.equal(lifecycle.modes['model-abort'].status, 'fallback');
assert.equal(lifecycle.modes['missing-collision'].collisionTriangles, 0);
assert(lifecycle.modes['missing-collision'].regressionGateRejected);
assert.equal(lifecycle.modes.context.after, 'disposed');
assert.equal(lifecycle.modes.context.collision, report.modes.baseline.collision);
assert(lifecycle.modes.context.counts.every(n => n === 1));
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
assert(provenance.models.every(m => m.animations === 0 && m.skins === 0));
assert(/Creative Commons Zero, CC0/.test(readFileSync(join(root, 'License.txt'), 'utf8')));
const zip = readFileSync(join(root, 'kenney_nature-kit.zip'));
assert.equal(zip.readUInt32LE(0), 0x04034b50);
assert.equal(hash(zip), provenance.archive.sha256);
assert.equal(zip.length, provenance.archive.bytes);
assert(provenance.archive.headers['Content-Type'].startsWith('application/zip'));
const assets = {};
for (const f of provenance.models) {
  const bytes = readFileSync(join(root, f.path));
  assert.equal(hash(bytes), f.sha256);
  assert.equal(bytes.length, f.bytes);
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF');
  assert.equal(bytes.readUInt32LE(4), 2);
  assets[f.path] = f.sha256;
}
const protectedSources = ['tools/ground-blend-pixels.mjs', 'tools/foldtest.mjs',
  'tools/open-coast-habitat-trial.mjs', 'tools/coastal-vignette-trial.mjs',
  'src/world/landform-trial.js', 'src/world/collision.js', 'src/dragon/dragon.js', 'src/main.js',
  'src/world/nature-kit-trial.js', 'tools/nature-kit-trial.mjs', 'tools/nature-kit-lifecycle.mjs',
  'tools/nature-kit-integrity.mjs', 'tools/nature-kit-trial.md', 'README.md', 'HANDOFF.md'];
const gates = {};
for (const p of protectedSources) {
  const bytes = readFileSync(join(repo, p));
  assert.equal(hash(bytes), hash(execFileSync('git', ['-C', repo, 'show', `${base}:${p}`])));
  gates[p] = hash(bytes);
}
const prior = '/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/biome20/pixels/report.json';
const pixels = json(prior);
assert.equal(pixels.status, 'FAIL');
assert.equal(pixels.results.outsideDifferences, 7);
assert.equal(pixels.results.outsideMaxChannelDelta, 1);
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
      assert(!/asset-trial-kit23|nature-kit|kenney_nature/.test(path));
      if (path.endsWith('.js'))
        assert(!/natureKitReady|sceneAsset|__world|__three/.test(readFileSync(path, 'utf8')));
      production[path.slice(repo.length)] = hash(readFileSync(path));
    }
  }
}
walk(join(repo, 'dist'));
const previousProduction = json('/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/kit23/verified/provenance.json').production;
assert.deepEqual(production, previousProduction, 'entire production output remains byte-identical to rejected kit23 release');
const changed = git('diff', '--name-only', base, '--').split('\n').filter(Boolean);
assert(changed.every(p => p === 'src/world/map.js' || p === 'src/world/nature-kit-adapted.js' ||
  p.startsWith('tools/nature-kit-') || p.startsWith('public/asset-trial-kit23/')));
const scoped = ['src/world/map.js', 'src/world/nature-kit-adapted.js',
  'tools/nature-kit-adapted-trial.mjs', 'tools/nature-kit-adapted-lifecycle.mjs',
  'tools/nature-kit-adapted-integrity.mjs', 'tools/nature-kit-adapted.md',
  'tools/nature-kit-replay-diff.py', 'tools/nature-kit-order-diagnostic.mjs',
  'public/asset-trial-kit23/PROVENANCE.json', 'public/asset-trial-kit23/License.txt'];
writeFileSync(join(out, 'provenance.json'), JSON.stringify({
  status: 'PASS', base, head: git('rev-parse', 'HEAD'), refs, assets, gates, production, changed,
  sourceSHA256: Object.fromEntries(scoped.map(p => [p, hash(readFileSync(join(repo, p)))])),
  reportSHA256: hash(readFileSync(join(out, 'evidence/report.json'))),
  lifecycleSHA256: hash(readFileSync(join(out, 'lifecycle/report.json'))),
  archiveSHA256: hash(zip),
  adaptation: { scale: 12, uniform: true, sourceBytesAndMaterialsUnchanged: true,
    site: [-420, 420], productionByteEqualToKit23: true },
  strictCurrentReplay: { status: replay.status, stateEqual: replay.stateEqual,
    pngByteEqual: replay.pngByteEqual, threshold: 0,
    reportSHA256: hash(readFileSync(join(out, 'replay-diff.json'))) },
  drawOrderDiagnostic: { reproducesBothOriginals: order.reproducesBothOriginals,
    reportSHA256: hash(readFileSync(join(out, '../order-diagnostic/report.json'))) },
  currentFold: { exact12phase: [0, 0], historicalExpectedFail: [392, 373], rerun: false },
  continuityNegative: { denseSteps: 244, originalBlocked: 102, gladeBlocked: 54,
    worst: ['124/124', '284/284'], gladeFourIsolated: [0,0,0,0], rerun: false },
  strictArchivedPixels: { status: 'FAIL', outside: 7, maxChannelDelta: 1, threshold: 0, sha256: hash(readFileSync(prior)) },
  originals: report.captures.map(({ mode, name, sha256, stateSHA256 }) => ({ mode, name, sha256, stateSHA256 })),
}, null, 2) + '\n');
console.log('PASS official kit hashes, paired originals, protected refs/gates and production exclusion');
