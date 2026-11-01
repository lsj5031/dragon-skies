import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const root = new URL('..', import.meta.url).pathname;
const out = resolve(process.argv[2]), captures = resolve(process.argv[3]);
const hash = b => createHash('sha256').update(b).digest('hex');
const base = 'fb094e62241c866b9d7347284d29c08a505a6d48';
const protectedPaths = ['src/main.js', 'src/dragon', 'src/world', 'src/rendering', 'public',
  'reference', 'index.html', 'package.json', 'package-lock.json', 'HANDOFF.md',
  'src/assettrial/foldsilhouette44.js', 'src/assettrial/foldsilhouette44-entry.js',
  'src/assettrial/foldsilhouette44.html', 'tools/foldtest.mjs', 'tools/contactvisual42-fold.mjs',
  'tools/posetransaction41-head.mjs'];
assert.equal(execFileSync('git', ['-C', root, 'diff', base, '--name-only', '--', ...protectedPaths],
  { encoding: 'utf8' }), '');
const production = [];
function scan(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = resolve(dir, e.name);
    if (e.isDirectory()) scan(p);
    else {
      if (/\.(html|js)$/.test(p)) {
        const s = readFileSync(p, 'utf8');
        assert(!/compactfold45|foldsilhouette44/.test(s), 'trials excluded from production');
        assert(!/window\.__(?:ready|three|world|dragon|pose|teleport|setTime)\b/.test(s));
      }
      production.push({ path: p.slice(root.length), sha256: hash(readFileSync(p)) });
    }
  }
}
scan(resolve(root, 'dist'));
const report = JSON.parse(readFileSync(resolve(captures, 'captures.json')));
assert.equal(report.status, 'PASS'); assert.equal(report.captures.length, 21);
for (const [p, sha] of Object.entries(report.sources))
  assert.equal(hash(readFileSync(resolve(root, p))), sha, p);
for (const c of report.captures) {
  const b = readFileSync(resolve(captures, c.name + '.png'));
  assert.equal(b.readUInt32BE(16), 1600); assert.equal(b.readUInt32BE(20), 900);
  assert.equal(hash(b), c.sha256);
}
for (const mode of ['baseline', 'candidate', 'fold44'])
  assert.deepEqual(report[mode + 'TrustedE'], [true, true], 'actual trusted E transition');
for (const a of report.captures.filter(c => c.name.startsWith('baseline-'))) {
  assert.equal(a.state.enabled, false, 'entry is default off');
  for (const mode of ['candidate', 'fold44']) {
    const b = report.captures.find(c => c.name === a.name.replace('baseline', mode));
    assert.equal(b.state.enabled, true);
    for (const key of ['time', 'root', 'q', 'controls', 'camera', 'head', 'topology',
      'material', 'lights', 'nonWingSHA256'])
      assert.deepEqual(b.state[key], a.state[key], `${mode}: ${key} unchanged`);
  }
}
for (const phase of ['unfold', 'flight']) {
  const a = report.captures.find(c => c.name === `baseline-${phase}-three`);
  for (const mode of ['candidate', 'fold44'])
    assert.equal(report.captures.find(c => c.name === `${mode}-${phase}-three`).sha256,
      a.sha256, 'exact unfolded image output');
}
const gateSummary = {};
for (const folder of ['exact12-default-v2', 'exact12-compact-v3', 'sweep237-compact-v3']) {
  const p = JSON.parse(readFileSync(resolve(out, folder, 'gate-provenance.json')));
  assert.equal(p.originalSha256, hash(readFileSync(resolve(root, 'tools', p.file))));
  if (p.candidate) assert.equal(p.trialSha256, hash(readFileSync(resolve(root, 'src/assettrial/compactfold45.js'))));
  const sweep = folder.startsWith('sweep');
  const r = JSON.parse(readFileSync(resolve(out, folder, sweep ? 'results.json' : 'report.json')));
  const rows = sweep ? r : r.rows;
  assert.equal(rows.length, sweep ? 237 : 12);
  assert(rows.every(row => row.intersections.every(c => (typeof c === 'number' ? c : c.count) === 0)));
  if (sweep) {
    assert(rows.every(r => r.geometry.flat().every(g => g.minDomain > -1e-6 && g.area > .01
      && g.vertices > 200 && g.faces > 400)));
    assert([0, 1].every(p => rows.some(r =>
      r.geometry.every(w => w[p].maxBow > .005 && w[p].maxLag > 1e-7))));
  } else {
    assert.equal(r.errors.length, 0);
    assert(rows.every(r => r.hidden === 0));
    assert(Math.abs(rows.find(r => r.name === 'takeoff-mid').controls.wingFold -
      .8394292560660658) < 1e-12);
  }
  gateSummary[folder] = { phases: rows.length, cuts: 0, originalSha256: p.originalSha256 };
}
const trialHash = hash(readFileSync(resolve(root, 'src/assettrial/compactfold45.js')));
for (const folder of ['head-v3', 'lifecycle-v3', 'exact12-compact-v3', 'sweep237-compact-v3'])
  assert.equal(hash(readFileSync(resolve(out, folder, 'trial-source.js'))), trialHash);
const lifecycle = JSON.parse(readFileSync(resolve(out, 'lifecycle-v3/lifecycle.json')));
for (const [k, v] of Object.entries(lifecycle)) {
  if (k === 'boundary') assert(v.every(b => b.maxDelta < 1e-4));
  else assert.equal(v, true, k);
}
const posture = JSON.parse(readFileSync(resolve(out, 'posture-v3/provenance.json')));
assert.equal(posture.trialSha256, trialHash);
assert.equal(posture.sha256, hash(readFileSync(resolve(root, 'tools/arttest.mjs'))));
const head = JSON.parse(readFileSync(resolve(out, 'head-v3/actual-head.json')));
assert.equal(head.cases.length + head.translationCases.length, 8);
assert(head.translationCases.every(c => c.safe));
const started = JSON.parse(readFileSync(resolve(out, 'active.json'))).started_at;
const firstRenderSeconds = statSync(resolve(out, 'originals-v1/baseline-rest-side.png')).mtimeMs / 1000 - started;
assert(firstRenderSeconds >= 0 && firstRenderSeconds < 480, 'first real original rendered within eight minutes');
const result = { status: 'PASS', base, protectedPaths, gateSummary, verifiedOriginals: 21,
  production, firstRenderSeconds, accepted: false, historical: '392/373 remains expected FAIL, not rerun or reclassified',
  openNegatives: ['strictoutside7max1', 'membrane', 'dense244'] };
writeFileSync(resolve(out, 'integrity.json'), JSON.stringify(result, null, 2));
writeFileSync(resolve(out, 'final-trial-source.js'), readFileSync(resolve(root, 'src/assettrial/compactfold45.js')));
console.log(JSON.stringify({ status: 'PASS', gateSummary, verifiedOriginals: 21, productionFiles: production.length }));
