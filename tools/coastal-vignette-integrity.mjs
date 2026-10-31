import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const repo = fileURLToPath(new URL('../', import.meta.url)), out = resolve(process.argv[2]);
const base = 'b872ef708af2c53f8451c15d8348e7cf4acc8172';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const json = path => JSON.parse(readFileSync(path));
const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' }).trim();
const report = json(join(out, 'verified/report.json'));
assert.equal(report.status, 'PASS');
assert.equal(report.captures.length, 14);
const assets = {};
for (const dir of ['public/ground-trial/grass001', 'src/world/assets/jacaranda_tree_author_lod1',
  'src/world/assets/jacaranda_tree_author_material', 'src/world/assets/jacaranda_tree', 'src/world/assets/namaqualand_boulder_02']) {
  const provenance = json(join(repo, dir, dir.includes('grass001') ? 'provenance.json' : 'PROVENANCE.json'));
  assert.equal(provenance.license, 'CC0-1.0');
  for (const f of provenance.downloads ?? provenance.files) {
    // Native0 geometry is retained but is not used by this authored-LOD1 scene.
    if (dir.endsWith('/jacaranda_tree') && !f.file.startsWith('textures/')) continue;
    const path = join(dir, f.file ?? f.path), bytes = readFileSync(join(repo, path));
    assert.equal(hash(bytes), f.sha256, path);
    assert.equal(bytes.length, f.bytes, path);
    assets[path] = { bytes: bytes.length, sha256: f.sha256 };
  }
}
for (const [path, expected] of Object.entries(report.sourceSHA256))
  assert.equal(hash(readFileSync(join(repo, path))), expected, path);
for (const c of report.captures) {
  const bytes = readFileSync(c.path);
  assert.equal(hash(bytes), c.sha256);
  assert.equal(bytes.readUInt32BE(16), 1600); assert.equal(bytes.readUInt32BE(20), 900);
  assert.equal(hash(JSON.stringify(c.state)), c.stateSHA256);
  assert.equal(c.stateSHA256, report.captures.find(b => b.mode === 'baseline' && b.name === c.name).stateSHA256);
}
const negative = json(join(out, 'negative/report.json'));
assert.equal(negative.status, 'FAIL');
assert.match(negative.error, /release forest unchanged/);
const pixels = json(join(out, 'pixels/report.json'));
assert.equal(pixels.status, 'FAIL');
assert.equal(pixels.results.outsideDifferences, 7);
assert.equal(pixels.results.outsideMaxChannelDelta, 1);
const allowed = new Set(['src/world/map.js', 'src/world/coastal-vegetation.js',
  'src/world/coastal-vignette.js', 'tools/coastal-vignette-trial.mjs',
  'tools/coastal-vignette-integrity.mjs', 'tools/coastal-vignette.md']);
const changed = git('diff', '--name-only', base, '--').split('\n').filter(Boolean);
assert(changed.every(p => allowed.has(p)), 'No existing gate/source outside scope changes');
const refs = { main: git('rev-parse', 'refs/heads/main'), tag1: git('rev-parse', 'refs/tags/1.0') };
assert.equal(refs.main, 'f1eff26e043e79b5dc6d5e4e35eb4cce38c94f25');
assert.equal(refs.tag1, '24039b57e67cf7d2cb592a51236e09bbe862c430');
const production = {};
function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else {
      assert(!/jacaranda|grass001|ground-trial|coastal-vignette/.test(p));
      if (p.endsWith('.js')) assert(!/coastal-vignette|grass-jacaranda|uGroundDiffuse|jacaranda_tree|__world|__three/.test(readFileSync(p, 'utf8')));
      production[p.slice(repo.length)] = hash(readFileSync(p));
    }
  }
}
walk(join(repo, 'dist'));
const manifest = { status: 'PASS', decision: 'REJECT visual coherence, no CG award', base,
  headAtValidation: git('rev-parse', 'HEAD'), branch: git('branch', '--show-current'), refs,
  changed, assets, sourceSHA256: report.sourceSHA256, production,
  strictPriorGate: 'FAIL7/max1, zero threshold unchanged',
  negativeControl: 'FAIL release forest unchanged, expected',
  originals: report.captures.map(({ mode, name, sha256, stateSHA256 }) => ({ mode, name, sha256, stateSHA256 })) };
writeFileSync(join(out, 'provenance.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(JSON.stringify({ status: manifest.status, assets: Object.keys(assets).length, originals: 14, refs }));
