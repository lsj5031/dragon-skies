import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
const root=resolve(new URL('..',import.meta.url).pathname),out=resolve(process.argv[2]);
const hash=b=>createHash('sha256').update(b).digest('hex');
const base='7583ad8ded30c667baeabc92f7fe86ea14b31992';
const report={base,branch:execFileSync('git',['-C',root,'branch','--show-current'],{encoding:'utf8'}).trim(),
  sources:{},images:[],note:'Original 1600x900 PNGs, no resizing/annotation. Headless SwiftShader, not GPU/FPS or CG acceptance.'};
assert.equal(report.branch,'cg/membraneread48-20261101');
assert.equal(execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),base);
mkdirSync(resolve(out,'source-snapshot'),{recursive:true});
for(const p of ['src/assettrial/compactfold45.js','src/assettrial/combinedflow46-entry.js',
  'tools/membraneread48-run.mjs','tools/membraneread48-owner.mjs','tools/membraneread48-self.mjs',
  'tools/membraneread48-audit.mjs','tools/membraneread48-integrity.mjs','tools/membraneread48.md',
  'src/dragon/dragon.js','src/dragon/anatomy.js','src/dragon/parts.js','src/dragon/flight.js',
  'src/main.js','src/world/collision.js','public/courtyard35/PROVENANCE.json']){
  const b=readFileSync(resolve(root,p));report.sources[p]=hash(b);
  writeFileSync(resolve(out,'source-snapshot',p.replaceAll('/','__')),b);
  if(!p.startsWith('src/assettrial/')&&!p.startsWith('tools/'))
    assert.equal(hash(execFileSync('git',['-C',root,'show',base+':'+p])),hash(b),'protected source '+p);
}
function visit(dir){
  for(const e of readdirSync(dir,{withFileTypes:true})){
    if(e.name==='source-snapshot')continue;
    const p=resolve(dir,e.name);if(e.isDirectory())visit(p);
    else if(e.name.endsWith('.png')){
      const b=readFileSync(p);assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);
      report.images.push({path:p,sha256:hash(b)});
    }
  }
}
visit(out);
const paired=JSON.parse(readFileSync(resolve(out,'paired-final/captures.json')));
assert.equal(paired.status,'PASS');assert.equal(paired.captures.length,24);
for(const c of paired.captures){
  assert.equal(c.sha256,hash(readFileSync(resolve(out,'paired-final',c.name+'.png'))));
  assert.equal(c.state.floorWitness.triangles,79088);assert.equal(c.state.floorWitness.hidden,0);
  assert(c.state.floorWitness.minimum>=0);
}
for(const [p,h]of Object.entries(paired.sources))assert.equal(hash(readFileSync(resolve(root,p))),h,p);
report.geometrySteps=[];
for(const a of paired.captures.filter(c=>c.name.startsWith('baseline'))){
  const b=paired.captures.find(c=>c.name===a.name.replace('baseline','candidate'));
  for(const key of ['time','root','q','controls','camera','head','topology','material','lights','nonWingSHA256'])
    assert.deepEqual(a.state[key],b.state[key],key);
  const same=a.state.membraneGeometry.every((g,s)=>g.sha256===b.state.membraneGeometry[s].sha256);
  if(a.name.includes('070')||a.name.includes('120'))assert(same&&a.sha256===b.sha256,'exact unfolded geometry/image');
  else assert(!same,'actual membrane geometry changed');
  report.geometrySteps.push({name:b.name,actualOffset:b.state.takeoffOffset,geometryEqual:same});
}
report.paired={captures:24,status:paired.status,minimum:Math.min(...paired.captures.map(c=>c.state.floorWitness.minimum))};
for(const mode of ['baseline','candidate']){
  const r=JSON.parse(readFileSync(resolve(out,'exact12-'+mode+'/report.json')));
  assert.equal(r.rows.length,12);assert(r.rows.every(row=>row.intersections.every(n=>n===0)));
}
const audit=JSON.parse(readFileSync(resolve(out,'audit/flow.json')));
assert.equal(audit.status,'PASS');assert(audit.checks.every(c=>c.passed));
report.audit={checks:audit.checks.length,observations:audit.observations.length,
  minimum:Math.min(...audit.observations.map(r=>r.minimum))};
const owner=JSON.parse(readFileSync(resolve(out,'owner/owner.json')));assert.equal(owner.status,'PASS');
const lifecycle=JSON.parse(readFileSync(resolve(out,'lifecycle/lifecycle.json')));
for(const [key,value]of Object.entries(lifecycle))if(key!=='boundary')assert.equal(value,true,key);
assert(lifecycle.boundary.every(b=>b.maxDelta<1e-4));
const self=JSON.parse(readFileSync(resolve(out,'self/self.json')));
for(let i=0;i<self.rows.length;i+=2)
  assert(self.rows[i+1].counts.every((n,s)=>n<=self.rows[i].counts[s]));
report.retainedSameSheetNegatives=self.rows;
report.status='PASS';writeFileSync(resolve(out,'integrity.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({status:report.status,originalPNGs:report.images.length,paired:report.paired,sources:Object.keys(report.sources).length}));
