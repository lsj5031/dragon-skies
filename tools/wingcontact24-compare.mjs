import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, basename } from 'node:path';

const root = resolve(process.argv[2]);
const before = JSON.parse(readFileSync(resolve(root, process.argv[3] || 'final-before', 'report.json')));
const after = JSON.parse(readFileSync(resolve(root, process.argv[4] || 'final-after', 'report.json')));
const hash = x => createHash('sha256').update(x).digest('hex');
const stripTiming = x => Array.isArray(x) ? x.map(stripTiming) : x && typeof x === 'object' ?
  Object.fromEntries(Object.entries(x).filter(([k]) => !['ms', 'buildMs', 'solveMs'].includes(k))
    .map(([k, v]) => [k, stripTiming(v)])) : x;
assert.equal(before.status, 'PASS'); assert.equal(after.status, 'PASS');
assert.equal(before.cases.length, 2); assert.equal(after.cases.length, 2);
assert.deepEqual(after.sources, before.sources);
assert.deepEqual(after.asset, before.asset);
assert.deepEqual(after.contactAsset, before.contactAsset);
assert.deepEqual(stripTiming(after.cases), stripTiming(before.cases));
assert.equal(after.captures.length, before.captures.length);
const captures = before.captures.map((a, i) => {
  const b = after.captures[i];
  assert.equal(basename(b.path), basename(a.path));
  assert.deepEqual(stripTiming(b.state), stripTiming(a.state), 'same clock, camera, lights, renderer and pose');
  for (const c of [a, b]) {
    const data = readFileSync(c.path);
    assert.equal(data.readUInt32BE(16), 1600); assert.equal(data.readUInt32BE(20), 900);
    assert.equal(hash(data), c.sha256);
    assert(!c.state.fullposed.recovering && (c.state.fullposed.displacement || 0) < .01,
      'non-mutating complete posed cover clearance, not body alone');
  }
  return { name: basename(a.path), byteEqual: a.sha256 === b.sha256,
    before: a.sha256, after: b.sha256 };
});
const result = { status: 'PASS', exactStatePairs: captures.length,
  byteEqualPairs: captures.filter(c => c.byteEqual).length, captures,
  limits: 'Bounded poses and selected-vertex segment queries, not arbitrary thin-solid continuous safety or pixel determinism.' };
writeFileSync(resolve(root, 'comparison.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result));
