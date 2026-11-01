import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve, join, relative } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const base = '87902ace65058960be163133266fb4e10e247465';
const hash = b => createHash('sha256').update(b).digest('hex');
const git = args => execFileSync('git', ['-C', root, ...args], {encoding:'utf8'});
const report = { checks: [], base };
assert.equal(git(['branch','--show-current']).trim(),'cg/dragontrial62-20261102');
assert.equal(git(['merge-base',base,'HEAD']).trim(),base);
const changes = git(['diff',base,'--name-status']).trim().split('\n').filter(Boolean);
assert(changes.every(line=>line.startsWith('A\t')), 'No pre-existing tracked file may change');
report.checks.push('all prepared-base tracked files preserved, including camera flight collision coastfinish61 and prior assets');
const p = join(root,'public/dragontrial62');
const provenance = JSON.parse(readFileSync(join(p,'PROVENANCE.json')));
for(const [name,expected] of Object.entries(provenance.files)){
  const bytes=readFileSync(join(p,name));
  assert.equal(bytes.length,expected.bytes,name);
  assert.equal(hash(bytes),expected.sha256,name);
}
assert.equal(hash(readFileSync(join(root,'public/assetreplacement52/dragon.glb'))),provenance.otherAsset.geometrySha256);
report.checks.push(`all ${Object.keys(provenance.files).length} local asset/receipt/preview hashes and original MattBas GLB`);
const before=hash(readFileSync(join(p,'guiea-rest.json')));
execFileSync('python3',[join(root,'tools/dragontrial62-extract.py')],{cwd:root});
assert.equal(hash(readFileSync(join(p,'guiea-rest.json'))),before);
report.checks.push('actual Blender DNA/UV extraction is byte-for-byte reproducible');
function files(dir){
  return readdirSync(dir).flatMap(n=>{const p=join(dir,n);return statSync(p).isDirectory()?files(p):[p];});
}
assert(existsSync(join(root,'dist/index.html')), 'Build must exist');
const production=files(join(root,'dist'));
assert(!production.some(p=>/dragontrial62|guiea|mattbas/i.test(relative(join(root,'dist'),p))));
assert(!production.filter(p=>p.endsWith('.js')).some(p=>/hero62|guiea-rest|dragontrial62|createHeroTrial62/.test(readFileSync(p,'utf8'))));
report.checks.push('production excludes complete isolated sample, board, acquired assets, loaders and globals');
if(process.argv[2]){
  const evidence=resolve(process.argv[2]);
  const checks=JSON.parse(readFileSync(join(evidence,'checks.json')));
  assert(checks.pass && checks.captures.length===23);
  for(const c of checks.captures){
    const b=readFileSync(c.file);
    assert.equal(hash(b),c.sha256,c.name);
    assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);
  }
  report.checks.push('all 23 original 1600x900 evidence captures rehashed, focused behavior suite passed');
}
report.pass=true;
if(process.argv[3])writeFileSync(resolve(process.argv[3]),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
