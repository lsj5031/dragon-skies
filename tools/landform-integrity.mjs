import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const repo = fileURLToPath(new URL('../', import.meta.url)), out = resolve(process.argv[2]);
const base = '317f5098bf92629f4eb4c32a552463a737f61c88';
const hash = b => createHash('sha256').update(b).digest('hex');
const json = p => JSON.parse(readFileSync(p));
const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' }).trim();
const report = json(join(out, 'evidence/report.json'));
assert.equal(report.status, 'PASS');
assert.equal(report.captures.length, 14);
const lifecycle = json(join(out, 'lifecycle/report.json'));
assert.equal(lifecycle.status, 'PASS');
assert.equal(lifecycle.modes['texture-abort'].status, 'fallback');
assert.equal(lifecycle.modes['missing-collision'].collisionTriangles, 0);
assert.equal(lifecycle.modes['missing-collision'].regressionGateRejected, true);
assert.equal(lifecycle.modes.context.after, 'disposed');
assert.equal(lifecycle.modes.context.collision, report.modes.baseline.collision);
assert(lifecycle.modes.context.counts.every(n => n === 1));
for (const [p, sha] of Object.entries(report.sourceSHA256)) assert.equal(hash(readFileSync(join(repo, p))), sha, p);
for (const c of report.captures) {
  const b = readFileSync(c.path);
  assert.equal(hash(b), c.sha256);
  assert.equal(b.readUInt32BE(16), 1600); assert.equal(b.readUInt32BE(20), 900);
  assert.equal(hash(JSON.stringify(c.state)), c.stateSHA256);
  assert.equal(c.stateSHA256, report.captures.find(v => v.mode === 'baseline' && v.name === c.name).stateSHA256);
}
const provenance = json(join(repo, 'public/asset-trial-env1/PROVENANCE.json'));
assert.equal(provenance.license, 'CC0-1.0');
const assets = {};
for (const f of provenance.candidates.find(c => c.id === 'coast_rocks_02').downloads) {
  const path = join('public/asset-trial-env1/coast_rocks_02', f.path.includes('/textures/') ? 'textures' : '', basename(f.path));
  const bytes = readFileSync(join(repo, path));
  assert.equal(hash(bytes), f.sha256); assert.equal(bytes.length, f.bytes);
  assets[path] = { bytes: bytes.length, sha256: f.sha256, url: f.url };
}
const gates = {};
for (const p of ['tools/ground-blend-pixels.mjs', 'tools/open-coast-habitat-trial.mjs',
  'tools/coastal-vignette-trial.mjs', 'tools/foldtest.mjs', 'src/world/collision.js',
  'src/dragon/dragon.js', 'src/main.js']) {
  const current = readFileSync(join(repo, p));
  assert.equal(hash(current), hash(execFileSync('git', ['-C', repo, 'show', `${base}:${p}`])));
  gates[p] = hash(current);
}
const prior = '/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/biome20/pixels/report.json';
const pixels = json(prior);
assert.equal(pixels.status, 'FAIL');
assert.equal(pixels.results.outsideDifferences, 7);
assert.equal(pixels.results.outsideMaxChannelDelta, 1);
const refs = { main: git('rev-parse', 'refs/heads/main'), tag1: git('rev-parse', 'refs/tags/1.0') };
assert.equal(refs.main, 'f1eff26e043e79b5dc6d5e4e35eb4cce38c94f25');
assert.equal(refs.tag1, '24039b57e67cf7d2cb592a51236e09bbe862c430');
const scoped = ['src/world/map.js', 'src/world/landform-trial.js',
  'tools/landform-trial.mjs', 'tools/landform-lifecycle.mjs', 'tools/landform-integrity.mjs',
  'tools/landform-trial.md'];
const changed = git('diff', '--name-only', base, '--').split('\n').filter(Boolean);
assert(changed.every(p => scoped.includes(p)));
const production = {};
function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else {
      assert(!/coast_rocks_02|landform-trial|asset-trial-env1/.test(p));
      if (p.endsWith('.js')) assert(!/landformReady|sceneAsset|authored-landform|__world|__three/.test(readFileSync(p, 'utf8')));
      production[p.slice(repo.length)] = hash(readFileSync(p));
    }
  }
}
walk(join(repo, 'dist'));
writeFileSync(join(out, 'provenance.json'), JSON.stringify({
  status: 'PASS', base, headAtValidation: git('rev-parse', 'HEAD'), branch: git('branch', '--show-current'),
  refs, assets, gates, production, changed,
  sourceSHA256: Object.fromEntries(scoped.map(p => [p, hash(readFileSync(join(repo, p)))])),
  lifecycleSHA256: hash(readFileSync(join(out, 'lifecycle/report.json'))),
  priorStrictPixels: { status: 'FAIL', outsidePixels: 7,
    maxChannelDelta: 1, threshold: 0, path: prior, sha256: hash(readFileSync(prior)) },
  originals: report.captures.map(({ mode, name, sha256, stateSHA256 }) => ({ mode, name, sha256, stateSHA256 })),
}, null, 2) + '\n');
console.log('PASS complete source asset hashes, original PNG/state hashes, protected refs/gates and production exclusion');
