import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, readdirSync, mkdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { createHash } from 'node:crypto';

const root=new URL('..',import.meta.url).pathname,out=resolve(process.argv[2]);
const base='5994019f405f9b9540ca4783b9fda095c30fd065';
const hash=b=>createHash('sha256').update(b).digest('hex');
const json=p=>JSON.parse(readFileSync(resolve(out,p)));
assert.equal(execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),base);
assert.equal(execFileSync('git',['-C',root,'branch','--show-current'],{encoding:'utf8'}).trim(),'cg/combinedflow46-20261101');
assert.equal(execFileSync('git',['-C',root,'remote'],{encoding:'utf8'}),'');
// No existing tracked source, evidence, asset, doc, or owner may change.
execFileSync('git',['-C',root,'diff','--exit-code',base,'--'],{encoding:'utf8'});
execFileSync('git',['-C',root,'diff','--check'],{encoding:'utf8'});
const natural=json('natural-matched/natural.json'),flow=json('flow-v1/flow.json'),audit=json('audit-v1/flow.json');
assert.equal(natural.runs.length,3);
assert.equal(natural.status,'FAIL','combination regression is retained, never reclassified');
assert(natural.failures.some(f=>f.message.includes('0–30mm')));
assert.equal(flow.status,'PASS');assert.equal(audit.status,'PASS');
const originals=[],sourceHashes={};
function source(p,sha){
  const b=readFileSync(resolve(root,p));assert.equal(hash(b),sha,p);
  sourceHashes[p]=sha;
  const target=resolve(out,'source-final',p);mkdirSync(dirname(target),{recursive:true});writeFileSync(target,b);
}
for(const report of [natural,flow,audit])for(const [p,sha] of Object.entries(report.sources))source(p,sha);
for(const p of ['tools/combinedflow46-audit.mjs','tools/combinedflow46-checks.mjs',
  'tools/combinedflow46-integrity.mjs','src/assettrial/combinedflow46.html',
  'tools/combinedflow46.md',
  'tools/contactvisual42-fold.mjs','tools/foldsilhouette44-gates.mjs','tools/compactfold45-run.mjs'])
  source(p,hash(readFileSync(resolve(root,p))));
function original(p,sha){
  const b=readFileSync(p);assert.equal(b.readUInt32BE(16),1600,p);assert.equal(b.readUInt32BE(20),900,p);
  assert.equal(hash(b),sha,p);originals.push({path:p,sha256:sha,width:1600,height:900});
}
for(const run of natural.runs){
  assert.deepEqual(run.trusted,[{key:'e',trusted:true},{key:'e',trusted:true}]);
  assert(run.observations.length>1200);
  assert(run.observations.every(r=>r.minimum>=0&&r.triangles===79088));
  for(const c of run.captures)original(c.path,c.sha256);
  original(run.inspection.path,run.inspection.sha256);
}
for(const report of [flow,audit])for(const c of report.captures)original(c.path,c.sha256);
for(const a of natural.runs[0].captures.filter(c=>c.state)){
  for(const run of natural.runs.slice(1)){
    const b=run.captures.find(c=>c.name===a.name);
    assert.deepEqual(a.state.camera,b.state.camera,'identical camera '+run.mode+' '+a.name);
    assert.equal(a.state.observation.time,b.state.observation.time,'identical time '+a.name);
  }
}
for(const run of natural.runs.slice(1))assert.equal(
  run.captures.find(c=>c.name==='00-entry').sha256,
  natural.runs[0].captures.find(c=>c.name==='00-entry').sha256,
  'default/unfolded entry image bytes match across modes');
const gate=json('exact12-compact-v2/report.json'),provenance=json('exact12-compact-v2/gate-provenance.json');
assert.equal(gate.rows.length,12);assert.equal(gate.errors.length,0);
assert(gate.rows.every(r=>r.hidden===0&&r.intersections.every(n=>n===0)));
assert(Math.abs(gate.rows.find(r=>r.name==='takeoff-mid').controls.wingFold-.8394292560660658)<1e-12);
assert.equal(hash(readFileSync(resolve(root,'tools',provenance.file))),provenance.originalSha256);
for(const row of gate.rows)for(const [view,data] of Object.entries(row.views??{}))
  original(resolve(out,'exact12-compact-v2',row.name+'-'+view+'.png'),data.sha256);
const shape=json('shape/shape.json');assert(shape.rejectsConflict&&shape.respectsNewOwner&&shape.records.length===6);
assert(audit.coverAudit.every(r=>r.rows.length===26&&r.rows.every(m=>m.uncovered===0&&m.version===m.coverVersion)));
assert(flow.observations.every(r=>r.minimum>=0&&r.triangles===79088&&r.hidden===0));
assert(flow.observations.some(r=>r.surface==='actual terrain triangle upper bound'));
const production=[];
function scan(dir){
  for(const e of readdirSync(dir,{withFileTypes:true})){
    const p=resolve(dir,e.name);if(e.isDirectory()){scan(p);continue;}
    const b=readFileSync(p);
    if(/\.(html|js)$/.test(p)){
      assert(!/combinedflow46|exactpaw45|compactfold45|foldsilhouette44/.test(b.toString()),p);
      assert(!/window\.__(?:ready|three|world|dragon|pose|teleport|setTime)\b/.test(b.toString()),p);
    }
    production.push({path:p.slice(root.length),sha256:hash(b)});
  }
}
scan(resolve(root,'dist'));
const started=json('active.json').started_at;
const firstOriginalSeconds=statSync(resolve(out,'natural-v1/combined-00-entry.png')).mtimeMs/1000-started;
const firstFoldedSeconds=statSync(resolve(out,'natural-v1/combined-paw-inspection.png')).mtimeMs/1000-started;
assert(firstOriginalSeconds>0&&firstOriginalSeconds<480);
assert(firstFoldedSeconds>0&&firstFoldedSeconds<480);
const report={status:'PASS',applicationStatus:'FAIL',accepted:false,base,firstOriginalSeconds,firstFoldedSeconds,
  protected:'Every existing tracked file byte-unchanged from exact base; no remotes',
  originals,sourceHashes,production,observations:{natural:natural.runs.map(r=>({mode:r.mode,count:r.observations.length,
    contact:r.contactBand,strictRoot:r.strictRoot})),flow:flow.observations.length,audit:audit.observations.length},
  failureMessages:natural.failures.map(f=>({mode:f.mode,message:f.message.split('\n')[0]})),
  historical:'3.39 root FAIL; strictoutside7max1, membrane, dense244 remain OPEN; historical392/373 expected FAIL unchanged',
  limits:'Discrete observed poses only. Headless SwiftShader is not GPU/FPS or CG acceptance. Finite-platform and nonlinear inter-step motion not proved.'};
writeFileSync(resolve(out,'integrity.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({status:'PASS',applicationStatus:report.applicationStatus,originals:originals.length,
  firstOriginalSeconds,firstFoldedSeconds,sources:Object.keys(sourceHashes).length,production:production.length}));
