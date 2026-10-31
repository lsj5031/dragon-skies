// Evidence integrity, not visual acceptance. Original failed gates stay failed.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
const root = resolve(process.argv[2]), repo = fileURLToPath(new URL('../', import.meta.url));
const base = 'af6f6b9c25e5dcc3cc84bdb15ad693267cb34343';
const hash = b => createHash('sha256').update(b).digest('hex');
const read = p => JSON.parse(readFileSync(join(root, p)));
const git = (...args) => execFileSync('git', ['-C', repo, ...args], { maxBuffer: 64 * 1024 * 1024 });
const report = read('verified/report.json');
assert.equal(report.status, 'PASS');
assert.equal(report.captures.length, 21);
for (const [file, expected] of Object.entries(report.sourceSHA256)) {
  assert.equal(hash(readFileSync(join(repo, file))), expected, file);
}
const historical = JSON.parse(readFileSync(join(root, '../ground18/verified/report.json')));
const historicalPixels = [];
for (const c of report.captures) {
  const png = readFileSync(c.path);
  assert.equal(hash(png), c.sha256);
  assert.equal(png.subarray(1, 4).toString(), 'PNG');
  assert.equal(png.readUInt32BE(16), 1600);
  assert.equal(png.readUInt32BE(20), 900);
  assert.equal(hash(JSON.stringify(c.state)), c.stateSHA256);
  assert.equal(c.stateSHA256, report.captures.find(b => b.mode === 'baseline' && b.name === c.name).stateSHA256);
  if (c.mode === 'baseline') {
    const old = historical.captures.find(b => b.mode === 'baseline' && b.name === c.name);
    assert.equal(c.stateSHA256, old.stateSHA256);
    historicalPixels.push({ name: c.name, identical: c.sha256 === old.sha256 });
  }
}
assert.equal(report.modes.candidate.state.asset, 'grass001');
assert.equal(report.modes.candidate.state.tileMeters, 1.4);
assert.equal(report.modes.candidate.state.innerMeters, 4);
assert.equal(report.modes.candidate.state.outerMeters, 12);
const provenance = JSON.parse(readFileSync(join(repo, 'public/ground-trial/grass001/provenance.json')));
assert.equal(provenance.license, 'CC0-1.0');
assert.equal(hash(readFileSync(provenance.archive.file)), provenance.archive.sha256);
for (const d of provenance.downloads) {
  const b = readFileSync(join(repo, 'public/ground-trial/grass001', d.file));
  assert.equal(hash(b), d.sha256);
  assert.equal(b.length, d.bytes);
}
const previews = read('candidates/previews.json').previews;
assert.equal(previews.length, 3);
for (const p of previews) assert.equal(hash(readFileSync(p.file)), p.sha256);
assert.equal(read('lifecycle/report.json').status, 'PASS');
const pixels = read('pixels/report.json');
assert.equal(pixels.status, 'FAIL');
assert.equal(pixels.results.outsideDifferences, 7);
assert.equal(pixels.results.outsideMaxChannelDelta, 1);
assert.equal(pixels.results.restoredDifferences, 0);
assert.equal(pixels.results.reloadDifferences, 0);
assert.deepEqual(pixels.errors, []);
const negative = read('expected-failure/report.json');
assert.equal(negative.status, 'FAIL');
assert.match(negative.error, /'off' !== 'loaded'/);
const adapter = readFileSync(join(repo, 'src/world/ground-material-blend.js'), 'utf8');
const oldAdapter = git('show', `${base}:src/world/ground-material-blend.js`).toString();
const shader = '    material.onBeforeCompile =';
assert.equal(adapter.slice(adapter.indexOf(shader)), oldAdapter.slice(oldAdapter.indexOf(shader)));
// Every previously tracked file except these three adapters must stay exact.
const changed = new Set(['src/world/map.js', 'src/world/ground-material-blend.js', 'tools/ground-blend-lifecycle.mjs']);
const archivedFiles = git('ls-tree', '-r', '--name-only', base).toString().trim().split('\n');
const differences = git('diff', '--name-only', base, '--').toString().trim().split('\n').filter(Boolean);
for (const file of differences.filter(p => archivedFiles.includes(p))) {
  assert(changed.has(file), `Previously tracked file changed outside the three adapters: ${file}`);
}
assert.equal(git('rev-parse', 'refs/heads/main').toString().trim(), 'f1eff26e043e79b5dc6d5e4e35eb4cce38c94f25');
assert.equal(git('rev-parse', 'refs/tags/1.0').toString().trim(), '24039b57e67cf7d2cb592a51236e09bbe862c430');
const production = {};
function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else {
      assert(!/ground-trial|grass001|grass_path_2|forest_floor|ground-material-blend/.test(p));
      if (p.endsWith('.js')) assert(!/grass001|grass-path-2|uGroundDiffuse|\bgroundMaterial\b|ground-material-blend/.test(readFileSync(p, 'utf8')));
      production[p.slice(repo.length)] = hash(readFileSync(p));
    }
  }
}
walk(join(repo, 'dist'));
const sourcePaths = [...changed, 'tools/ground-blend-trial.mjs', 'tools/ground-blend-pixels.mjs', 'tools/green-ground-integrity.mjs'];
const result = { integrity: 'PASS', visualDecision: 'REJECT', base, originalPNGs: 21,
  outsidePixelGate: 'FAIL7/max1, unchanged zero threshold', historicalPixels,
  historicalWholePngGate: historicalPixels.every(p => p.identical) ? 'PASS' : 'FAIL, no masking or tolerance',
  shaderBodyUnchanged: true, archivedFilesPreserved: archivedFiles.length - changed.size,
  production, assetProvenance: provenance,
  sourceSHA256: Object.fromEntries(sourcePaths.map(p => [p, hash(readFileSync(join(repo, p)))])) };
writeFileSync(join(root, 'provenance.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ integrity: result.integrity, visualDecision: result.visualDecision,
  outsidePixelGate: result.outsidePixelGate, historicalWholePngGate: result.historicalWholePngGate,
  historicalPixels, archivedFilesPreserved: result.archivedFilesPreserved }));
