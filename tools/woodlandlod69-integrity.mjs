import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root=resolve(import.meta.dirname,'..'),out=resolve(process.argv[2]);
const sha=b=>createHash('sha256').update(b).digest('hex');
const paths={candidate:'candidate/candidate.json',checks:'baseline-checks/forest-checks.json',
 detail:'baseline-detail/detail-checks.json',late:'baseline-late/late-decode.json',
 nativeLate:'native-late/late-decode.json',failures:'failures/failures.json',
 nativeFailures:'native-failures/native-failures.json',play:'play/play.json',
 boundary:'boundary/boundary.json',placement:'placement/placement.json',
 source:'source-verified.json',nativeSource:'native-source-verified.json'};
const reports={};
for(const [name,path] of Object.entries(paths)){
 const r=JSON.parse(readFileSync(resolve(out,path)));assert.equal(r.pass,true,name);reports[name]=r;
}
const counts={candidate:21,checks:18,detail:5,late:2,nativeLate:2,failures:5,nativeFailures:4,play:3,boundary:2,placement:2};
for(const [name,n] of Object.entries(counts))assert.equal(reports[name].checks.length,n,name);
const captures=[...reports.candidate.captures,...reports.boundary.captures,...reports.play.ordered,reports.play.capture];
assert.equal(captures.length,14);
for(const c of captures){
 const bytes=readFileSync(c.file);assert.equal(bytes.readUInt32BE(16),1600);assert.equal(bytes.readUInt32BE(20),900);
 assert.equal(sha(bytes),c.sha256);
}
assert.equal(reports.candidate.depth.total,3299576);
assert.equal(reports.candidate.depth.state.savedTriangles,2941480);
assert.equal(reports.candidate.depth.state.instanceMatrixBytes,10240);
assert.equal(reports.candidate.lifecycle.twig.length,9);
assert.equal(reports.nativeSource.native.triangles,54927);
assert.equal(reports.nativeSource.full.triangles,128464);
assert.deepEqual(reports.placement.states[0].placements,reports.placement.states[1].placements);
const steps=JSON.parse(readFileSync(resolve(out,'play/render-steps.json')));
assert.deepEqual(steps.completed,Array.from({length:24},(_,i)=>i+1));
assert.notDeepEqual(reports.play.ordered[0].state.position,reports.play.ordered[1].state.position);
assert(reports.play.ordered[1].state.time>reports.play.ordered[0].state.time+1.9);
const changed=execFileSync('git',['diff','--name-only','a5013cb3b6cbdbb192d0703ce25df81fb3856154'],{cwd:root,encoding:'utf8'}).trim().split('\n').filter(Boolean);
assert(changed.every(p=>p.startsWith('src/assettrial/canopysource64')||p.startsWith('tools/woodlandlod69-')||p.startsWith('public/woodlandlod69/')));
const untracked=execFileSync('git',['ls-files','--others','--exclude-standard'],{cwd:root,encoding:'utf8'}).trim().split('\n').filter(p=>p&&p!=='node_modules');
assert(untracked.every(p=>p.startsWith('tools/woodlandlod69-')||p.startsWith('public/woodlandlod69/')));
for(const asset of ['grass001','forest_floor','grass_path_2']){
 const base=resolve(root,'public/ground-trial',asset),p=JSON.parse(readFileSync(resolve(base,'provenance.json')));
 for(const f of p.downloads)assert.equal(sha(readFileSync(resolve(base,f.file))),f.sha256);
}
const walk=d=>readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(resolve(d,e.name)):[resolve(d,e.name)]);
for(const file of walk(resolve(root,'dist'))){
 assert(!/canopysource64|woodlandlod69|forest_floor|grass001|forestasset63/.test(relative(resolve(root,'dist'),file)));
 if(file.endsWith('.js'))assert(!/woodland69|createCanopy64|forest_floor/.test(readFileSync(file,'utf8')));
}
const init=JSON.parse(readFileSync(resolve(out,'active.json'))),first=reports.candidate.captures[0];
const firstSeconds=Date.parse(first.utc)/1000-init.started_at;assert(firstSeconds<480);
const report={pass:true,utc:new Date().toISOString(),checks:counts,totalChecks:Object.values(counts).reduce((s,n)=>s+n,0),
 firstSeconds,captures:captures.map(c=>({file:c.file,sha256:c.sha256})),changed,untracked,
 triangles:{baseline:6241056,native:3299576,saved:2941480,backgroundReductionPercent:100*2941480/5138560},
 assetOverhead:{extraGLBBytes:reports.nativeSource.native.bytes,extraGeometryBytes:reports.nativeSource.native.geometryBytes,
  note:'Native geometry and duplicate embedded maps additionally loaded; no memory saving claim'},
 limits:'No CG self-award, GPU/FPS, popping/shimmer or production acceptance claim. Exact12phase fold0/0 distinct from historical392/373 expectedFAIL. Original strictoutside7max1/membrane/dense244 negatives remain OPEN.'};
writeFileSync(resolve(out,'integrity.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({pass:true,firstSeconds,captures:captures.length,checks:counts,total:report.totalChecks}));
