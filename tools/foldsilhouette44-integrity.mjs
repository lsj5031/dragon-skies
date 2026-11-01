import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const root=new URL('..',import.meta.url).pathname,out=resolve(process.argv[2]),captures=resolve(process.argv[3]);
const hash=b=>createHash('sha256').update(b).digest('hex');
const base='8b0116b066f272283d0c337bdcdfd3482426ebd8';
const protectedPaths=['src/main.js','src/dragon','src/world','src/rendering','public','reference',
  'index.html','package.json','package-lock.json','HANDOFF.md','tools/foldtest.mjs','tools/contactvisual42-fold.mjs',
  'tools/posetransaction41-head.mjs'];
assert.equal(execFileSync('git',['-C',root,'diff',base,'--name-only','--',...protectedPaths],{encoding:'utf8'}),'');
const production=[];
function scan(dir){for(const e of readdirSync(dir,{withFileTypes:true})){
  const p=resolve(dir,e.name);if(e.isDirectory())scan(p);else{
    if(/\.(html|js)$/.test(p)){
      const s=readFileSync(p,'utf8');assert(!s.includes('foldsilhouette44'));
      assert(!/window\.__(?:ready|three|world|dragon|pose|teleport|setTime)\b/.test(s));
    }
    production.push({path:p.slice(root.length),sha256:hash(readFileSync(p))});
  }
}}
scan(resolve(root,'dist'));
const report=JSON.parse(readFileSync(resolve(captures,'captures.json')));
assert.equal(report.status,'PASS');assert.equal(report.captures.length,14);
for(const[p,sha]of Object.entries(report.sources))assert.equal(hash(readFileSync(resolve(root,p))),sha,p);
for(const c of report.captures){
  const b=readFileSync(resolve(captures,c.name+'.png'));
  assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);assert.equal(hash(b),c.sha256);
}
const gateSummary={};
for(const folder of ['exact12-default','exact12-v4','sweep237-v4']){
  const provenance=JSON.parse(readFileSync(resolve(out,folder,'gate-provenance.json')));
  assert.equal(provenance.originalSha256,hash(readFileSync(resolve(root,'tools',provenance.file))));
  assert.equal(provenance.trialSha256,hash(readFileSync(resolve(root,'src/assettrial/foldsilhouette44.js'))));
  const sweep=folder.startsWith('sweep'),r=JSON.parse(readFileSync(resolve(out,folder,sweep?'results.json':'report.json')));
  const rows=sweep?r:r.rows;assert.equal(rows.length,sweep?237:12);
  assert(rows.every(row=>row.intersections.every(c=>(typeof c==='number'?c:c.count)===0)));
  gateSummary[folder]={phases:rows.length,cuts:0};
}
const result={status:'PASS',base,protectedPaths,gateSummary,verifiedOriginals:14,production,
  historical:'392/373 retained expected FAIL, not rerun or reclassified',
  openNegatives:['strictoutside7max1','membrane','dense244'],accepted:false};
writeFileSync(resolve(out,'integrity.json'),JSON.stringify(result,null,2));
writeFileSync(resolve(out,'final-trial-source.js'),readFileSync(resolve(root,'src/assettrial/foldsilhouette44.js')));
console.log(JSON.stringify({status:result.status,gateSummary,verifiedOriginals:14,productionFiles:production.length}));
