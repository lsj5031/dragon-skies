import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, basename } from 'node:path';

const out = resolve(process.argv[2]);
const load = name => JSON.parse(readFileSync(resolve(out, name, 'report.json')));
const before = load('final-before'), after = load('final-after');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
assert.equal(before.status, 'PASS'); assert.equal(after.status, 'PASS');
assert.equal(before.cases.length, 5); assert.equal(after.cases.length, 5);
assert.deepEqual(after.asset, before.asset);
assert.deepEqual(after.sources, before.sources);
assert.deepEqual(after.geometry, before.geometry);
assert.equal(before.captures.length, 25); assert.equal(after.captures.length, 25);
const captures = [];
for (let i = 0; i < before.captures.length; i++) {
  const a = before.captures[i], b = after.captures[i];
  assert.equal(basename(a.path), basename(b.path));
  assert.deepEqual(b.state, a.state, 'Exact same camera, clock, controls and actor state');
  for (const c of [a, b]) {
    const bytes = readFileSync(c.path);
    assert.equal(bytes.readUInt32BE(16), 1600); assert.equal(bytes.readUInt32BE(20), 900);
    assert.equal(hash(bytes), c.sha256);
  }
  captures.push({ name: basename(a.path), before: a.sha256, after: b.sha256,
    byteEqual: a.sha256 === b.sha256, stateSHA256: hash(JSON.stringify(a.state)) });
}
const stripCPU = value => {
  if (Array.isArray(value)) return value.map(stripCPU);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value)
    .filter(([key]) => !['ms', 'buildMs', 'solveMs'].includes(key)).map(([key, v]) => [key, stripCPU(v)]));
  return value;
};
assert.deepEqual(stripCPU(after.cases), stripCPU(before.cases), 'Every actual flight/contact record remains identical');
const report = { status: 'PASS', exactStatePairs: captures.length,
  byteEqualPNGpairs: captures.filter(c => c.byteEqual).length, captures,
  sourceSHA256: after.sources, asset: after.asset };
writeFileSync(resolve(out, 'comparison.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ status: report.status, exactStatePairs: report.exactStatePairs,
  byteEqualPNGpairs: report.byteEqualPNGpairs }));
