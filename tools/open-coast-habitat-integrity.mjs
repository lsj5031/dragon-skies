import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const repo = fileURLToPath(new URL('../', import.meta.url)), out = resolve(process.argv[2]);
const base = '5e8f0e27b22618a621592569b3202c63b56d3b6e';
const hash = b => createHash('sha256').update(b).digest('hex');
const json = p => JSON.parse(readFileSync(p));
const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' }).trim();
const report = json(join(out, 'final/report.json'));
assert.equal(report.status, 'PASS');
assert.equal(report.captures.length, 14);
const negative = json(join(out, 'negative/report.json'));
assert.equal(negative.status, 'FAIL');
assert.match(negative.error, /natural cone-free patch/);
assert.deepEqual(negative.sourceSHA256, report.sourceSHA256);
for (const [p, sha] of Object.entries(report.sourceSHA256)) assert.equal(hash(readFileSync(join(repo, p))), sha, p);
for (const c of report.captures) {
  const b = readFileSync(c.path);
  assert.equal(hash(b), c.sha256);
  assert.equal(b.readUInt32BE(16), 1600); assert.equal(b.readUInt32BE(20), 900);
  assert.equal(hash(JSON.stringify(c.state)), c.stateSHA256);
  assert.equal(c.stateSHA256, report.captures.find(v => v.mode === 'baseline' && v.name === c.name).stateSHA256);
}
const assets = {};
for (const dir of ['public/ground-trial/grass001', 'src/world/assets/jacaranda_tree_author_lod1',
  'src/world/assets/jacaranda_tree_author_material', 'src/world/assets/jacaranda_tree',
  'src/world/assets/namaqualand_boulder_02']) {
  const p = json(join(repo, dir, dir.includes('grass001') ? 'provenance.json' : 'PROVENANCE.json'));
  assert.equal(p.license, 'CC0-1.0');
  for (const f of p.downloads ?? p.files) {
    if (dir.endsWith('/jacaranda_tree') && !f.file.startsWith('textures/')) continue;
    const path = join(dir, f.file ?? f.path), bytes = readFileSync(join(repo, path));
    assert.equal(hash(bytes), f.sha256, path); assert.equal(bytes.length, f.bytes, path);
    assets[path] = { sha256: f.sha256, bytes: f.bytes };
  }
}
const allowed = new Set(['src/world/map.js', 'src/world/coastal-boulders.js',
  'src/world/coastal-vegetation.js', 'src/world/ground-material-blend.js',
  'src/world/open-coast-habitat.js', 'tools/open-coast-habitat-trial.mjs',
  'tools/open-coast-habitat-integrity.mjs', 'tools/open-coast-habitat.md']);
const changed = git('diff', '--name-only', base, '--').split('\n').filter(Boolean);
assert(changed.every(p => allowed.has(p)));
const priorRoot = '/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/biome20';
const priorPixels = json(join(priorRoot, 'pixels/report.json'));
assert.equal(priorPixels.status, 'FAIL');
assert.equal(priorPixels.results.outsideDifferences, 7);
assert.equal(priorPixels.results.outsideMaxChannelDelta, 1);
const gates = {};
for (const p of ['tools/ground-blend-pixels.mjs', 'tools/coastal-vignette-trial.mjs',
  'tools/coastal-vignette-integrity.mjs', 'tools/foldtest.mjs', 'src/world/collision.js']) {
  const current = readFileSync(join(repo, p));
  assert.equal(hash(current), hash(execFileSync('git', ['-C', repo, 'show', `${base}:${p}`])));
  gates[p] = hash(current);
}
const refs = { main: git('rev-parse', 'refs/heads/main'), tag1: git('rev-parse', 'refs/tags/1.0') };
assert.equal(refs.main, 'f1eff26e043e79b5dc6d5e4e35eb4cce38c94f25');
assert.equal(refs.tag1, '24039b57e67cf7d2cb592a51236e09bbe862c430');
const production = {};
function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else {
      assert(!/jacaranda|grass001|ground-trial|open-coast-habitat/.test(p));
      if (p.endsWith('.js')) assert(!/open-coast-habitat|habitatReady|uGroundDiffuse|jacaranda_tree|__world|__three/.test(readFileSync(p, 'utf8')));
      production[p.slice(repo.length)] = hash(readFileSync(p));
    }
  }
}
walk(join(repo, 'dist'));
writeFileSync(join(out, 'provenance.json'), JSON.stringify({
  status: 'PASS', base, headAtValidation: git('rev-parse', 'HEAD'), branch: git('branch', '--show-current'),
  refs, assets, gates, production, changed,
  sourceSHA256: Object.fromEntries([...allowed].map(p => [p, hash(readFileSync(join(repo, p)))])),
  priorStrictPixels: { status: 'FAIL', outsidePixels: 7, maxChannelDelta: 1, threshold: 0,
    path: join(priorRoot, 'pixels/report.json'), sha256: hash(readFileSync(join(priorRoot, 'pixels/report.json'))) },
  originals: report.captures.map(({ mode, name, sha256, stateSHA256 }) => ({ mode, name, sha256, stateSHA256 })),
}, null, 2) + '\n');
console.log('PASS licensed asset/source/original hashes, strict archived failure, protected refs, production exclusion');
