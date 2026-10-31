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
assert.equal(before.attribution, 'legacy shared flag (superseded)');
assert.equal(after.attribution, 'player identity / synchronous body call');
assert.equal(before.cases.length, 2); assert.equal(after.cases.length, 2);
assert.deepEqual(after.sources, before.sources);
assert.deepEqual(after.asset, before.asset);
assert.deepEqual(after.contactAsset, before.contactAsset);
const routes = before.cases.map((a, i) => {
  const b = after.cases[i];
  for (const key of ['spec', 'initial', 'input', 'samples', 'thinSolidCrossings',
    'maximumCapturedFullposedCorrection'])
    assert.deepEqual(stripTiming(b[key]), stripTiming(a[key]), `unchanged route ${key}`);
  assert.equal(a.trace.length, 90); assert.equal(b.trace.length, 90);
  const physicalTrace = c => c.trace.map(({ bodyContact, ...record }) => stripTiming(record));
  assert.deepEqual(physicalTrace(b), physicalTrace(a), 'only attribution changes, not body/posed response');
  for (const t of b.trace) {
    assert.deepEqual(t.body.after, t.before, 'player body result immediately precedes posed response');
    assert.equal(t.bodyContact, t.body.contact);
    assert.deepEqual(t.body.correction, t.body.after.position.map((v, j) => v - t.body.before.position[j]));
  }
  assert.equal(a.witnesses.length, [44, 34][i], 'retain superseded original counts');
  assert.equal(a.bodyContactSteps, 0);
  assert.equal(b.witnesses.length, [43, 34][i]);
  assert.equal(b.bodyContactSteps, [1, 0][i]);
  assert(b.witnesses.every(t => !t.body.contact), 'body contacts cannot be called wing-only');
  return { name: a.spec.name, steps: b.trace.length,
    superseded: { wingWitnesses: a.witnesses.length, bodyContacts: a.bodyContactSteps },
    playerScoped: { wingWitnesses: b.witnesses.length, bodyContacts: b.bodyContactSteps },
    erasedPlayerContacts: b.trace.filter(t => t.body.contact && !t.legacyBodyContact).map(t => ({
      body: t.body, posedBefore: t.before, posedAfter: t.after, response: stripTiming(t.result) })) };
});
assert.equal(routes[0].erasedPlayerContacts.length, 1, 'actual flock overwrite negative control');
assert.equal(routes[1].erasedPlayerContacts.length, 0);
assert.equal(before.captures.length, 10, 'five ordered original frames per route');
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
  return { name: basename(a.path),
    before: a.sha256, after: b.sha256 };
});
const result = { status: 'PASS', exactStatePairs: captures.length,
  captures, routes,
  limits: 'Measurement ownership fix only. Original shared attribution is superseded, not a production collision fix. ' +
    'Bounded poses and selected-vertex segment queries, not arbitrary thin-solid continuous safety, visual acceptance or pixel determinism.' };
writeFileSync(resolve(root, 'comparison.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result));
