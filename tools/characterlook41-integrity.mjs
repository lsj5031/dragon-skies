import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const base = '323c4dd6028cafb6c529864e81ec39f3ceb80bf7';
const hash = b => createHash('sha256').update(b).digest('hex');
const protectedPaths = ['src/main.js', 'src/dragon', 'src/world', 'src/rendering', 'public',
  'src/assettrial/framing39.js', 'src/assettrial/atrium36.js', 'src/assettrial/courtyard35.js',
  'package.json', 'package-lock.json', 'index.html'];
assert.equal(execFileSync('git', ['-C', root, 'diff', base, '--name-only', '--', ...protectedPaths], { encoding: 'utf8' }), '');
const production = [];
function scan(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = resolve(dir, e.name);
    if (e.isDirectory()) scan(p);
    else {
      if (/\.(js|html)$/.test(p)) {
        const text = readFileSync(p, 'utf8');
        assert(!text.includes('characterlook41') && !text.includes('thickness41'));
        assert(!/window\.__(?:characterlook41|ready|three|world|dragon|advanceFrame|teleport|pose|setTime)\b/.test(text));
      }
      assert(!p.includes('/courtyard35/') && !p.includes('/assettrial/'));
      production.push({ path: p.slice(root.length), sha256: hash(readFileSync(p)) });
    }
  }
}
scan(root + 'dist');
const out = resolve(process.argv[2]);
const r = JSON.parse(readFileSync(resolve(out, 'characterlook41.json')));
assert.equal(r.status, 'PASS');
for (const [path, sha] of Object.entries(r.sources)) assert.equal(hash(readFileSync(root + path)), sha, path);
assert.equal(r.captures.length, 26);
for (const c of r.captures) {
  const bytes = readFileSync(c.path);
  assert.equal(bytes.readUInt32BE(16), 1600); assert.equal(bytes.readUInt32BE(20), 900);
  assert.equal(hash(bytes), c.sha256);
  if (c.mode === 'after') {
    const before = r.captures.find(b => b.name === c.name && b.mode === 'before');
    assert.equal(c.matchedSHA256, before.matchedSHA256);
    assert.notEqual(c.sha256, before.sha256);
  }
}
assert.equal(new Set(r.captures.filter(c => c.mode === 'after' && c.name.startsWith('phase-'))
  .map(c => c.state.matched.controls.flapPhase)).size, 8);
const current = JSON.parse(readFileSync(resolve(out, '../fold-current/report.json')));
const historical = JSON.parse(readFileSync(resolve(out, '../fold-historical/report.json')));
assert.equal(current.rows.length, 12); assert.equal(historical.rows.length, 12);
assert.equal(current.errors.length, 0); assert.equal(historical.errors.length, 0);
assert(current.rows.every(row => row.intersections.every(n => n === 0)));
assert.deepEqual(historical.rows.find(row => row.name === 'takeoff-mid').intersections, [392, 373]);
assert.equal(historical.historical, true);
const result = { status: 'PASS', protectedPaths, production, verifiedCaptures: r.captures.length,
  currentFold: '12 phases 0/0', historicalFold: '392/373 retained expected FAIL',
  noNewAsset: true, openNegatives: ['strictoutside7max1', 'membrane', 'dense244'] };
writeFileSync(resolve(out, '../integrity.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ status: result.status, verifiedCaptures: result.verifiedCaptures,
  productionFiles: production.length, currentFold: result.currentFold, historicalFold: result.historicalFold }));
