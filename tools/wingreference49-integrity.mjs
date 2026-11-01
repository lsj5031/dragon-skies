import assert from 'node:assert/strict';
import { readFileSync,writeFileSync,mkdirSync,statSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
const out=resolve(process.argv[2]),hash=b=>createHash('sha256').update(b).digest('hex');
const batches=['baseline-early','baseline-late','candidate-early-v2','candidate-late'];
const report={status:'RUNNING',captures:[],sources:{},checks:[]};
try{
 for(const name of batches){
  const d=JSON.parse(readFileSync(resolve(out,name,'captures.json'),'utf8'));
  assert.equal(d.status,'PASS',name+' terminal batch');
  assert.equal(d.errors.length,0);
  for(const [p,sha256] of Object.entries(d.sources))
   assert.equal(hash(readFileSync(new URL('../'+p,import.meta.url))),sha256,'captured source unchanged: '+p);
  assert.equal(d.captures.length,name.includes('early')?8:4,name+' complete batch');
  for(const c of d.captures){
   const path=resolve(out,name,c.name+'.png'),bytes=readFileSync(path);
   assert.equal(bytes.readUInt32BE(16),1600);assert.equal(bytes.readUInt32BE(20),900);
   assert.equal(hash(bytes),c.sha256);
   assert.equal(c.state.floorWitness.hidden,0);
   assert.equal(c.state.floorWitness.triangles,79088);
   assert(c.state.floorWitness.minimum>=0);
   report.captures.push({...c,path,mtime:statSync(path).mtime.toISOString()});
  }
 }
 assert.equal(new Set(report.captures.map(c=>c.name)).size,24,'full24 obligation');
 for(const phase of ['rest','takeoff-start','unfold-012','unfold-035','unfold-070','unfold-120'])
  for(const view of ['side','back']){
   const a=report.captures.find(c=>c.name===`baseline-${phase}-${view}`);
   const b=report.captures.find(c=>c.name===`candidate-${phase}-${view}`);
   assert(a&&b,'every required state and view present');
   for(const key of ['time','root','q','controls','camera','head','topology','material','lights','nonWingSHA256'])
    assert.deepEqual(a.state[key],b.state[key],phase+'/'+view+'/'+key);
   const offset={rest:null,'takeoff-start':0,'unfold-012':14/120,'unfold-035':42/120,'unfold-070':84/120,'unfold-120':144/120}[phase];
   for(const c of [a,b])if(offset!==null)assert(Math.abs(c.state.takeoffOffset-offset)<1e-10);
   if(phase==='rest')assert(a.state.perched&&b.state.perched);
 }
 const ref=JSON.parse(readFileSync(resolve(out,'reference-final/reference.json'),'utf8'));
 assert.equal(ref.status,'PASS');assert.equal(ref.captures.length,4);
 for(const c of ref.captures)assert.equal(hash(readFileSync(resolve(out,'reference-final',c.name+'.png'))),c.sha256);
 for(const view of ['side','back'])assert.deepEqual(ref.captures.find(c=>c.name==='current-'+view).camera,ref.captures.find(c=>c.name==='authored-'+view).camera);
 for(const mode of ['baseline','candidate']){
  const d=JSON.parse(readFileSync(resolve(out,'exact12-'+mode,'report.json'),'utf8'));
  assert.equal(d.rows.length,12);assert(d.rows.every(r=>r.intersections.every(n=>n===0)));
  assert.equal(d.rows.find(r=>r.name==='takeoff-mid').controls.wingFold,.8394292560660658);
 }
 const audit=JSON.parse(readFileSync(resolve(out,'audit/flow.json'),'utf8'));
 assert.equal(audit.status,'PASS');assert(audit.checks.every(c=>c.passed));
 const historical=JSON.parse(readFileSync(resolve(out,'historical-v2/expected-failure.json'),'utf8'));
 assert(historical.expectedFailure);assert.deepEqual(historical.historicalCuts,[392,373]);
 const geometry=JSON.parse(readFileSync(resolve(out,'geometry/geometry.json'),'utf8'));
 assert.equal(geometry.status,'PASS');assert.equal(geometry.rows.length,10);
 const self=JSON.parse(readFileSync(resolve(out,'self/self.json'),'utf8'));
 assert.equal(self.rows.length,4);
 assert.deepEqual(self.rows[2].counts,[48,93]);assert.deepEqual(self.rows[3].counts,[29,85]);
 const started=JSON.parse(readFileSync(resolve(out,'active.json'),'utf8')).started_at;
 report.firstCandidateSeconds=statSync(resolve(out,'candidate-early-v2/candidate-rest-side.png')).mtimeMs/1000-started;
 assert(report.firstCandidateSeconds<480,'first actual candidate frame within8min');
 const paths=['src/assettrial/wingreference49-pose.js','src/assettrial/compactfold45.js','src/assettrial/combinedflow46-entry.js',
  'src/main.js','src/dragon/dragon.js','src/dragon/anatomy.js','src/dragon/parts.js','src/dragon/flight.js','src/world/collision.js',
  'tools/wingreference49-run.mjs','tools/wingreference49-reference.mjs','tools/wingreference49-history.mjs','tools/wingreference49-geometry.mjs','tools/wingreference49-integrity.mjs','tools/wingreference49-self.mjs',
  'public/dragon32-cethiel/PROVENANCE.json','public/dragon32-cethiel/dragon.dae','public/dragon32-cethiel/dragon.png'];
 mkdirSync(resolve(out,'source-snapshot'),{recursive:true});
 for(const p of paths){
  const bytes=readFileSync(new URL('../'+p,import.meta.url));
  const snapshot=resolve(out,'source-snapshot',p.replaceAll('/','__'));
  writeFileSync(snapshot,bytes);report.sources[p]={sha256:hash(bytes),snapshot};
 }
 report.status='PASS';console.log(JSON.stringify({status:report.status,matchedCaptures:24,firstCandidateSeconds:report.firstCandidateSeconds,sources:paths.length}));
}catch(e){report.status='FAIL';report.error=e.stack;throw e;}
finally{writeFileSync(resolve(out,'integrity.json'),JSON.stringify(report,null,2));}
