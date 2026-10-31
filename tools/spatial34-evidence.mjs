import './query33-evidence.mjs';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Extend, never replace, the complete behavior/image/provenance gates.
const out = resolve(process.argv[2]);
const read = path => JSON.parse(readFileSync(resolve(out, path)));
const result = read('differential.json');
result.drawReadiness = [];
for (const suite of ['natural', 'overhead']) {
  const before = read(`baseline/${suite}/draw-states.json`);
  const after = read(`candidate/${suite}/draw-states.json`);
  assert.equal(before.length, suite === 'natural' ? 24 : 20);
  assert.deepEqual(after, before, 'exact renderer/material/texture/font/light readiness at every original draw');
  result.drawReadiness.push({ suite, exactSnapshots: before.length });
}
const natural = result.suites.find(s => s.suite === 'natural');
assert(natural.after.medianMs < natural.before.medianMs, 'retain only a measured natural median gain');
assert(natural.after.p95Ms < natural.before.p95Ms, 'retain only a measured natural p95 gain');
writeFileSync(resolve(out, 'spatial34-acceptance.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify({ status: result.status, drawReadiness: result.drawReadiness,
  naturalMedianReduction: natural.medianReduction }));
