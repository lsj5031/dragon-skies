import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const root=new URL('../',import.meta.url), out=resolve(process.argv[2]);
const report=JSON.parse(readFileSync(resolve(out,'shadowfootprint47.json')));
const hash=b=>createHash('sha256').update(b).digest('hex');
assert.equal(report.status,'PAIRED_AND_BOUNDED_MOTION_PASS_STRICT_ROOT_FAIL');
assert.deepEqual(report.errors,[]);
for(const [p,expected] of Object.entries(report.sources)) {
  const bytes=readFileSync(new URL(p,root)); assert.equal(hash(bytes),expected,p);
  writeFileSync(resolve(out,p.replaceAll('/','__')),bytes);
}
assert.equal(report.captures.length,13);
for(const c of report.captures) {
  const bytes=readFileSync(c.path);
  assert.equal(hash(bytes),c.sha256,c.name);
  assert.equal(bytes.readUInt32BE(16),1600); assert.equal(bytes.readUInt32BE(20),900);
}
const [before,after,restored]=report.captures;
assert.equal(before.sha256,restored.sha256);
for(let i=3;i<report.captures.length;i+=2) {
  const a=report.captures[i].state,b=report.captures[i+1].state;
  for(const k of ['geometry','time','root','controls','camera','lights','feet','minimum','triangles','plane'])
    assert.deepEqual(a[k],b[k],k);
  assert(b.owner.enabled&&b.owner.coverage.inside);
  assert.deepEqual(b.shadow.camera,after.state.shadow.camera);
  assert.deepEqual(a.costs.memory,b.costs.memory,'paired actual resource counts');
  assert.equal(a.costs.programs,b.costs.programs,'paired programs');
}
for(const c of report.captures.slice(0,3)) {
  assert.equal(c.state.costs.render.calls,359);
  assert.equal(c.state.costs.render.triangles,3343936);
}
for(const c of report.captures.slice(0,3)) {
  assert.equal(c.state.costs.memory.geometries,637);
  assert.equal(c.state.costs.memory.textures,35);
  assert.equal(c.state.costs.programs,65);
}
assert(before.state.rootClearance<3.39,'historical strict failure remains');
assert.deepEqual(after.state.shadow.mapSize,[2048,2048]);
assert(after.state.shadow.texelYMetres>before.state.shadow.texelYMetres,
  'retain detected Y sampling regression, not an acceptance');
if(process.argv[3]) {
  const p=resolve(process.argv[3],'browser-lifecycle.json');
  const lifecycle=JSON.parse(readFileSync(p)); assert.equal(lifecycle.status,'PASS');
  assert.equal(lifecycle['no-shadow-pass'].scene,'loaded');
  assert.equal(lifecycle['failed-scene-load'].scene,'fallback');
  for(const [p,h] of Object.entries(lifecycle.sources))
    assert.equal(hash(readFileSync(new URL(p,root))),h,p);
  assert(lifecycle.ownership.duplicateRejected&&lifecycle.ownership.renderRestored);
}
const diff=execFileSync('git',['diff','b816bfddec7f739578fa66a42b4364d8cc11aaab','--',
  'src','public','index.html','package.json','package-lock.json','tools'],{cwd:root,encoding:'utf8'});
assert.equal(diff,'','preserve all tracked source/assets/old assertions');
const verdict={integrity:'PASS',candidate:'REJECTED_SAMPLING_REGRESSION',accepted:false,
  reason:'Conservative complete fixture fit worsens Y sampling; no grounded-read acceptance.',
  originals:report.captures.length,baselineTexelMetres:[before.state.shadow.texelMetres,before.state.shadow.texelYMetres],
  candidateTexelMetres:[after.state.shadow.texelMetres,after.state.shadow.texelYMetres],
  strictRootGate:3.39,strictRootResult:'FAIL',rootClearance:before.state.rootClearance,
  historicalNegatives:'strict3.39rootFAIL/dense244/membrane/open negatives unchanged',
  renderer:'headless Chrome SwiftShader; not GPU/FPS',unchangedTrackedBase:'b816bfddec7f739578fa66a42b4364d8cc11aaab'};
writeFileSync(resolve(out,'verdict.json'),JSON.stringify(verdict,null,2)+'\n');
console.log(JSON.stringify(verdict,null,2));
