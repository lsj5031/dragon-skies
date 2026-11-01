import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
const root = new URL('../', import.meta.url);
const out = resolve(process.argv[2]);
const report = JSON.parse(readFileSync(resolve(out,'groundshadow46.json')));
const hash = b => createHash('sha256').update(b).digest('hex');
assert.equal(report.status,'PAIRED_RENDER_PASS_STRICT_ROOT_FAIL');
const sources = {};
for (const [p,expected] of Object.entries(report.sources)) {
  const bytes=readFileSync(new URL(p,root));
  assert.equal(hash(bytes),expected,p);
  sources[p]=expected;
  writeFileSync(resolve(out,p.replaceAll('/','__')),bytes);
}
if(process.argv[3]) {
  const lifecycleOut=resolve(process.argv[3]);
  const lifecycle=JSON.parse(readFileSync(resolve(lifecycleOut,'browser-lifecycle.json')));
  assert.equal(lifecycle.status,'PASS');
  assert.equal(lifecycle['no-shadow-pass'].scene,'loaded');
  assert.equal(lifecycle['failed-scene-load'].scene,'fallback');
  assert.deepEqual(lifecycle.context.before,lifecycle.context.values);
  assert.deepEqual(lifecycle.context.before,lifecycle.context.restoredValues);
  assert(lifecycle.context.restored.disposed&&!lifecycle.context.restored.enabled);
  const lifecycleSources={};
  for(const p of ['tools/groundshadow46-browser-lifecycle.mjs','tools/groundshadow46-lifecycle.mjs',
    'src/assettrial/groundshadow46.js','src/assettrial/groundshadow46-entry.js','tools/atrium36-browser.mjs']) {
    const bytes=readFileSync(new URL(p,root));lifecycleSources[p]=hash(bytes);
    writeFileSync(resolve(lifecycleOut,p.replaceAll('/','__')),bytes);
  }
  writeFileSync(resolve(lifecycleOut,'sources.json'),JSON.stringify(lifecycleSources,null,2)+'\n');
}
for(const c of report.captures) {
  const bytes=readFileSync(c.path);
  assert.equal(hash(bytes),c.sha256,c.name);
  assert.equal(bytes.readUInt32BE(16),1600);assert.equal(bytes.readUInt32BE(20),900);
}
const diff=execFileSync('git',['diff','5994019f405f9b9540ca4783b9fda095c30fd065','--',
  'src','public','index.html','package.json','package-lock.json','tools'],{cwd:root,encoding:'utf8'});
assert.equal(diff,'','all tracked production/prior trials/assets/tools untouched');
writeFileSync(resolve(out,'integrity.json'),JSON.stringify({
  status:'PASS',originalPNGs:report.captures.length,sources,
  unchangedTrackedSourceAgainst:'5994019f405f9b9540ca4783b9fda095c30fd065',
  note:'Only new groundshadow46 dev files are untracked; no public promotion.',
},null,2)+'\n');
console.log('PASS: original PNG hashes/dimensions, executed source hashes, preserved tracked production and prior trial files');
