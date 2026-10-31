// Evidence validation is not visual acceptance. The outside-pixel gate stays FAIL.
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root=resolve(process.argv[2]), repo=fileURLToPath(new URL('../',import.meta.url));
const hash=b=>createHash('sha256').update(b).digest('hex');
const read=p=>JSON.parse(readFileSync(join(root,p)));
const report=read('verified/report.json'), historical=read('historical-before/report.json');
assert.equal(report.status,'PASS'); assert.equal(historical.status,'PASS');
const base='9de16d0c8564905a36329f439eaaa1c28144039d';
for(const [file,expected] of Object.entries(report.sourceSHA256)) assert.equal(hash(readFileSync(join(repo,file))),expected,file);
for(const [file,expected] of Object.entries(historical.sourceSHA256)) {
  assert.equal(hash(execFileSync('git',['-C',repo,'show',`${base}:${file}`])),expected,`trusted base:${file}`);
}
for(const suite of [report,historical]) {
  assert.equal(suite.captures.length,21);
  for(const c of suite.captures) {
    const b=readFileSync(c.path);
    assert.equal(hash(b),c.sha256);
    assert.equal(b.subarray(1,4).toString(),'PNG');
    assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);
    assert.equal(hash(JSON.stringify(c.state)),c.stateSHA256);
    const reference=suite.captures.find(r=>r.mode==='baseline'&&r.name===c.name);
    assert.equal(c.stateSHA256,reference.stateSHA256);
    assert.equal(c.stateSHA256,report.captures.find(r=>r.mode==='baseline'&&r.name===c.name).stateSHA256);
  }
}
const provenance=JSON.parse(readFileSync(join(repo,'public/ground-trial/forest_floor/provenance.json')));
for(const d of provenance.downloads) {
  const b=readFileSync(join(repo,'public/ground-trial/forest_floor',d.file));
  assert.equal(hash(b),d.sha256);assert.equal(b.length,d.bytes);
  assert.equal(createHash('md5').update(b).digest('hex'),d.md5);
}
const lifecycle=read('lifecycle-context-fix/report.json');assert.equal(lifecycle.status,'PASS');
const pixels=read('pixels-verified/report.json');
assert.equal(pixels.status,'FAIL');assert(pixels.results.outsideDifferences>0);
assert.equal(pixels.results.restoredDifferences,0);assert.equal(pixels.results.reloadDifferences,0);
const negative=read('expected-failure/report.json');
assert.equal(negative.status,'FAIL');assert.match(negative.error,/'off' !== 'loaded'/);
const production={};
function walk(dir) {
  for(const entry of readdirSync(dir,{withFileTypes:true})) {
    const p=join(dir,entry.name);
    if(entry.isDirectory()) walk(p);
    else {
      assert(!/ground-trial|forest_floor|ground-material-blend/.test(p));
      if(p.endsWith('.js')) assert(!/forest-floor-world-blend|uGroundDiffuse|\bgroundMaterial\b|ground-material-blend/.test(readFileSync(p,'utf8')));
      production[p.slice(repo.length)]=hash(readFileSync(p));
    }
  }
}
walk(join(repo,'dist'));
const sourcePaths=['src/world/map.js','src/world/ground-material-blend.js',
  'src/world/ground-material-trial.js','tools/ground-blend-trial.mjs',
  'tools/ground-blend-lifecycle.mjs','tools/ground-blend-pixels.mjs','tools/ground-blend-integrity.mjs'];
const result={integrity:'PASS',visualDecision:'REJECT',strictOutsidePixels:'FAIL, not relaxed',
  base,sourceSHA256:Object.fromEntries(sourcePaths.map(p=>[p,hash(readFileSync(join(repo,p)))])),
  originalPNGs:42,matchedStates:7,acquiredAssets:3,production,assetProvenance:provenance};
writeFileSync(join(root,'provenance.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({integrity:result.integrity,visualDecision:result.visualDecision,
  strictOutsidePixels:result.strictOutsidePixels,originalPNGs:42,matchedStates:7,productionFiles:Object.keys(production).length}));
