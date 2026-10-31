import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const root = new URL('../', import.meta.url);
const hash = b => createHash('sha256').update(b).digest('hex');
const board = JSON.parse(readFileSync(new URL('public/wingasset34/PROVENANCE.json', root)));
assert.equal(board.candidates.length, 3);
assert.equal(board.research.length, 3);
let captures = 0;
for (const candidate of board.candidates) {
  assert.equal(candidate.captures.length, 7);
  for (const capture of candidate.captures) {
    const b = readFileSync(new URL(`public${capture.local}`, root));
    assert.equal(hash(b), capture.sha256);
    assert.equal(b.length, capture.bytes);
    assert.equal(b.readUInt32BE(16), 1600);
    assert.equal(b.readUInt32BE(20), 900);
    const original = board.candidates[0].captures.find(c => c.view === capture.view).state;
    for (const key of ['camera', 'lights', 'fog', 'renderer', 'controls', 'position', 'quaternion', 'geometry', 'collision'])
      assert.deepEqual(capture.state[key], original[key], `${candidate.id}/${capture.view}/${key}`);
    assert.equal(capture.state.coast.status, 'loaded');
    captures++;
  }
}
assert(board.candidates.find(c => c.id === 'stanford').facts.Wings.includes('NONE'));
assert(board.candidates.find(c => c.id === 'stanford').facts.License.includes('RESEARCH RESTRICTED'));
assert(board.candidates.find(c => c.id === 'cethiel').facts.Rig.includes('NO fly'));
for (const [path, expected] of Object.entries(board.sources)) {
  const bytes = readFileSync(new URL(path, root));
  assert.equal(hash(bytes), expected);
  assert(bytes.equals(execFileSync('git', ['-C', root.pathname, 'show', `${board.base}:${path}`])));
}
// All pre-existing tracked work, not only selected gameplay paths, is retained.
assert.equal(execFileSync('git', ['-C', root.pathname, 'diff', board.base, '--name-only', '--',
  '.', ':!src/assettrial/wingasset34.html', ':!src/assettrial/wingasset34.js',
  ':!public/wingasset34', ':!tools/wingasset34-checks.mjs', ':!tools/wingasset34-integrity.mjs',
  ':!tools/wingasset34.md'], { encoding: 'utf8' }).trim(), '');
function scan(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = new URL(entry.name + (entry.isDirectory() ? '/' : ''), dir);
    assert(!entry.name.includes('wingasset34'), `production excludes board: ${path}`);
    if (entry.isDirectory()) scan(path);
    else if (/\.(js|html)$/.test(entry.name))
      assert(!readFileSync(path, 'utf8').includes('wingasset34'), `production excludes board code: ${path}`);
  }
}
scan(new URL('dist/', root));
console.log(JSON.stringify({ pass: true, originalCaptures: captures, dimensions: [1600, 900],
  protectedSourceHashes: Object.keys(board.sources).length, priorTrackedWorkUnchanged: true,
  productionExcluded: true }));
