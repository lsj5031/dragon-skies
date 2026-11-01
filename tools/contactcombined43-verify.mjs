import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const out = resolve(process.argv[2]), report = JSON.parse(readFileSync(resolve(out,'transition.json')));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
assert.equal(report.status,'PASS','mechanical combined gates, not strict-root acceptance');
assert.equal(report.strictRoot.status,'FAIL');
assert.equal(report.strictRoot.threshold,3.39);
for (const capture of report.captures) {
  const bytes=readFileSync(capture.path);
  assert.equal(bytes.readUInt32BE(16),1600);
  assert.equal(bytes.readUInt32BE(20),900);
  assert.equal(hash(bytes),capture.sha256);
}
for (const [path,sha] of Object.entries(report.sources))
  assert.equal(hash(readFileSync(resolve(root,path))),sha,path);
execFileSync('git',['-C',root,'diff','373f89175c88d64740cd9b4deef59481e33c5d9b','--exit-code','--',
  'src/dragon','src/main.js','src/assettrial/framing39.js','src/assettrial/characterlook41-materials.js',
  'public','reference'],{stdio:'pipe'});
const result={status:'PASS',captures:report.captures.length,dimensions:[1600,900],
  sourceHashes:Object.keys(report.sources).length,protectedTrackedFilesMatchBase:true,
  strictRoot:report.strictRoot,readiness:report.readiness,stepMovement:report.stepMovement,
  scope:'Mechanical evidence integrity only; no CG, nonlinear safety, GPU/FPS or release award.'};
writeFileSync(resolve(out,'integrity.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result));
