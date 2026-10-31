/** Preserve the original and prior negatives; assess the new ordered trial separately. */
import assert from 'node:assert/strict';
import { readFileSync,writeFileSync,readdirSync,statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve,relative } from 'node:path';
const out=resolve(process.argv[2]),root=resolve(import.meta.dirname,'..');
const hash=x=>createHash('sha256').update(x).digest('hex');
const read=p=>JSON.parse(readFileSync(`${out}/${p}`));
const original=read('original-ordered/trace.json'),trial=read('trial-ordered/trace.json');
const paired=read('matched-exact/trace.json'),placement=read('placement.json'),witnesses=read('pretrial-witnesses.json');
const row=(r,n)=>r.rows.find(x=>x.name===n);
const report={pass:false,meaning:'Behavioral evidence, not CG acceptance',decision:'Parent visual review required; default OFF'};
try {
  assert.equal(original.rows.length,12);assert.equal(trial.rows.length,12);
  assert.notEqual(original.pass,true,'original scene still fails');
  assert.equal(row(original,'flight').visibility.wingWorldBlocked,29);
  assert.equal(row(original,'flight').visibility.wingSamples,124);
  assert.deepEqual(row(original,'flight').flightSweep.map(x=>x.visibility.wingWorldBlocked),[0,0,48,29]);
  assert.deepEqual(witnesses.rows.map(x=>x.hits.length),[7,6,1,0],'prior one-tree ordered failure retained');
  for (const s of witnesses.rows) for (const t of s.trees) {
    assert(Math.abs(t.matrix[12]-130.543)<.001 && Math.abs(t.matrix[14]-365.82312)<.001);
  }
  for (const r of [original,trial]) {
    assert(row(r,'approach-2').distance>=21.9);
    for (const s of [...r.rows,...row(r,'flight').flightSweep]) {
      assert.equal(s.visibility.crownSamples,284);assert.equal(s.visibility.wingSamples,124);
      assert.equal(s.visibility.worldBlocked,0);
    }
  }
  for (let i=0;i<12;i++) for (const k of ['name','time','flightTime','position','controls','perched','landing','poseHash'])
    assert.deepEqual(trial.rows[i][k],original.rows[i][k],`unchanged actual ${k}`);
  assert(paired.pass);assert.equal(paired.rows.length,15,'all12 main poses and3 intermediate flight frames');
  for (const s of paired.rows) {
    assert.deepEqual(s.before.camera,s.after.camera);assert.deepEqual(s.before.position,s.after.position);
    const ref=row(original,s.name);
    if (ref) {
      assert.equal(s.poseHash,ref.poseHash);assert.equal(s.time,ref.time);assert.deepEqual(s.camera,ref.camera);
    } else {
      const frame=row(original,'flight').flightSweep.find(x=>`flight-${String(x.fraction*100).padStart(3,'0')}`===s.name);
      assert(frame);assert.equal(s.time,frame.time);assert.deepEqual(s.camera,frame.camera);
    }
  }
  assert(placement.pass);assert.equal(placement.changedInstances.length,2);
  report.originalOrdered=row(original,'flight').flightSweep.map(x=>x.visibility);
  report.trialOrdered=row(trial,'flight').flightSweep.map(x=>x.visibility);
  report.orderedClear=report.trialOrdered.every(x=>x.wingWorldBlocked===0);
  report.twelvePosePass=trial.pass===true;
  assert(report.twelvePosePass,'existing twelve-pose gate');
  assert(report.orderedClear,'all ordered departure membrane samples clear, not endpoint only');
  report.pass=true;
  console.log(JSON.stringify(report));
} finally {
  writeFileSync(`${out}/regression.json`,JSON.stringify(report,null,2));
  const base='a0078b4d8d9d8de0e72052744c7179cbb4c4fe4a';
  const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
  const files=git('ls-files','src','public','tools').split('\n');
  const baseFiles=new Set(git('ls-tree','-r','--name-only',base,'src','public','tools').split('\n'));
  for (const f of ['glade-ordered-witnesses','glade-composition-paired','glade-composition-lifecycle','glade-composition-regression'])
    if (!files.includes(`tools/${f}.mjs`)) files.push(`tools/${f}.mjs`);
  const source=Object.fromEntries(files.map(f=>{
    const blob=baseFiles.has(f)?git('rev-parse',`${base}:${f}`):null;
    const baseSha256=blob?hash(execFileSync('git',['-C',root,'show',`${base}:${f}`],{maxBuffer:256*1024*1024})):null;
    return [f,{sha256:hash(readFileSync(`${root}/${f}`)),baseBlob:blob,baseSha256}];
  }));
  writeFileSync(`${out}/source-provenance.json`,JSON.stringify({root,base,head:git('rev-parse','HEAD'),
    branch:git('branch','--show-current'),main:git('rev-parse','main'),tag1:git('rev-parse','refs/tags/1.0'),source},null,2));
  const manifest={};
  const walk=p=>{for(const name of readdirSync(p)){const f=`${p}/${name}`;
    if(statSync(f).isDirectory())walk(f);else if(/\.(png|json|log|mjs)$/.test(f)&&!f.endsWith('/evidence-manifest.json')){
      const b=readFileSync(f);manifest[relative(out,f)]={sha256:hash(b),bytes:b.length};
      if(f.endsWith('.png'))Object.assign(manifest[relative(out,f)],{width:b.readUInt32BE(16),height:b.readUInt32BE(20)});
    }}};
  walk(out);writeFileSync(`${out}/evidence-manifest.json`,JSON.stringify(manifest,null,2));
}
