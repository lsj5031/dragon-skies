import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
const hash = b => createHash('sha256').update(b).digest('hex');
const root = resolve(process.argv[2]);
const report = JSON.parse(readFileSync(resolve(root,process.argv[3] ?? 'final','report.json')));
assert.equal(report.status,'PASS');
for (const [file, expected] of Object.entries(report.sourceSHA256)) {
  assert.equal(hash(readFileSync(new URL(`../${file}`,import.meta.url))), expected, file);
}
for (const c of report.captures) {
  const b=readFileSync(c.path);
  assert.equal(hash(b),c.sha256,c.path);
  assert.equal(b.subarray(1,4).toString(),'PNG');
  assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);
  assert.equal(hash(JSON.stringify(c.state)),c.stateSHA256);
  const reference=report.captures.find(r=>r.mode==='baseline'&&r.name===c.name);
  assert.equal(c.stateSHA256,reference.stateSHA256);
}
const provenance=JSON.parse(readFileSync(new URL('../public/ground-trial/forest_floor/provenance.json',import.meta.url)));
for(const d of provenance.downloads) {
  const b=readFileSync(new URL(`../public/ground-trial/forest_floor/${d.file}`,import.meta.url));
  assert.equal(hash(b),d.sha256);
  assert.equal(createHash('md5').update(b).digest('hex'),d.md5);
  assert.equal(b.length,d.bytes);
}
const lifecycle=JSON.parse(readFileSync(resolve(root,process.argv[4] ?? 'lifecycle','report.json')));
assert.equal(lifecycle.status,'PASS');
const negative=JSON.parse(readFileSync(resolve(root,process.argv[5] ?? 'expected-failure','report.json')));
assert.equal(negative.status,'FAIL');assert.match(negative.error,/'off' !== 'loaded'/);
console.log(JSON.stringify({status:'PASS',originalPNGs:report.captures.length,pairedStateHashes:7,
  acquiredAssets:provenance.downloads.length,lifecycle:'PASS',missingSelector:'expected FAIL'}));
