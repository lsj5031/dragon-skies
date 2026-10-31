// Provenance validation only. A passing validator does not accept this material.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
const root = resolve(process.argv[2]), repo = fileURLToPath(new URL('../', import.meta.url));
const hash = b => createHash('sha256').update(b).digest('hex');
const read = p => JSON.parse(readFileSync(join(root, p)));
const git = (...args) => execFileSync('git', ['-C', repo, ...args]);
const base = 'e1414e105086de6d7e094513fc1a4266758c6fbc';
const report = read('verified/report.json');
assert.equal(report.status, 'PASS');
assert.equal(report.captures.length, 21);
for (const [file, expected] of Object.entries(report.sourceSHA256)) {
  assert.equal(hash(readFileSync(join(repo, file))), expected, file);
}
for (const c of report.captures) {
  const png = readFileSync(c.path);
  assert.equal(hash(png), c.sha256);
  assert.equal(png.subarray(1, 4).toString(), 'PNG');
  assert.equal(png.readUInt32BE(16), 1600);
  assert.equal(png.readUInt32BE(20), 900);
  assert.equal(hash(JSON.stringify(c.state)), c.stateSHA256);
  assert.equal(c.stateSHA256, report.captures.find(b => b.mode === 'baseline' && b.name === c.name).stateSHA256);
}
assert.equal(report.modes.candidate.state.asset, 'grass_path_2');
assert.equal(report.modes.candidate.state.tileMeters, 1);
const historical = JSON.parse(readFileSync(join(root, '../ground17/verified/report.json')));
const historicalPixels = [];
for (const c of report.captures.filter(c => c.mode === 'baseline')) {
  const old = historical.captures.find(b => b.mode === 'baseline' && b.name === c.name);
  historicalPixels.push({ name: c.name, identical: c.sha256 === old.sha256 });
  assert.equal(c.stateSHA256, old.stateSHA256);
}
const provenance = JSON.parse(readFileSync(join(repo, 'public/ground-trial/grass_path_2/provenance.json')));
for (const d of provenance.downloads) {
  const b = readFileSync(join(repo, 'public/ground-trial/grass_path_2', d.file));
  assert.equal(hash(b), d.sha256);
  assert.equal(b.length, d.bytes);
  assert.equal(createHash('md5').update(b).digest('hex'), d.md5);
}
for (const rows of read('candidates/downloads.json')) for (const d of rows) {
  assert(!d.error);
  assert.equal(hash(readFileSync(d.file)), d.sha256);
}
assert.equal(read('lifecycle/report.json').status, 'PASS');
assert.equal(read('primary-runtime.json').status, 'PASS');
const pixels = read('pixels/report.json');
assert.equal(pixels.status, 'FAIL');
assert(pixels.results.outsideDifferences > 0);
assert.equal(pixels.results.restoredDifferences, 0);
assert.equal(pixels.results.reloadDifferences, 0);
const negative = read('expected-failure/report.json');
assert.equal(negative.status, 'FAIL');
assert.match(negative.error, /'off' !== 'loaded'/);
// The shader, radii and old failed evidence are not a new tuning assignment.
const adapter = readFileSync(join(repo, 'src/world/ground-material-blend.js'), 'utf8');
const oldAdapter = git('show', `${base}:src/world/ground-material-blend.js`).toString();
assert.equal(adapter.slice(adapter.indexOf('    material.onBeforeCompile =')), oldAdapter.slice(oldAdapter.indexOf('    material.onBeforeCompile =')));
for (const file of ['tools/ground-blend-integrity.mjs', 'tools/ground-material-trial.mjs',
  'src/world/ground-material-trial.js', 'public/ground-trial/forest_floor/provenance.json']) {
  assert.equal(hash(readFileSync(join(repo, file))), hash(git('show', `${base}:${file}`)), `historical evidence untouched: ${file}`);
}
assert.equal(git('rev-parse', 'refs/heads/main').toString().trim(), 'f1eff26e043e79b5dc6d5e4e35eb4cce38c94f25');
assert.equal(git('rev-parse', 'refs/tags/1.0').toString().trim(), '24039b57e67cf7d2cb592a51236e09bbe862c430');
const production = {};
function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else {
      assert(!/ground-trial|grass_path_2|forest_floor|ground-material-blend/.test(p));
      if (p.endsWith('.js')) assert(!/grass-path-2|uGroundDiffuse|\bgroundMaterial\b|ground-material-blend/.test(readFileSync(p, 'utf8')));
      production[p.slice(repo.length)] = hash(readFileSync(p));
    }
  }
}
walk(join(repo, 'dist'));
const sourcePaths = ['src/world/map.js', 'src/world/ground-material-blend.js',
  'tools/ground-blend-trial.mjs', 'tools/ground-blend-lifecycle.mjs',
  'tools/ground-blend-pixels.mjs', 'tools/grass-ground-integrity.mjs'];
const result = { integrity: 'PASS', visualDecision: 'REJECT', outsidePixelGate: 'FAIL, unchanged zero threshold',
  historicalWholePngGate: historicalPixels.every(p => p.identical) ? 'PASS' : 'FAIL, no masking or tolerance',
  historicalPixels, base, originalPNGs: 21, production, assetProvenance: provenance,
  sourceSHA256: Object.fromEntries(sourcePaths.map(p => [p, hash(readFileSync(join(repo, p)))])) };
writeFileSync(join(root, 'provenance.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ integrity: result.integrity, visualDecision: result.visualDecision,
  outsidePixelGate: result.outsidePixelGate, historicalWholePngGate: result.historicalWholePngGate }));
