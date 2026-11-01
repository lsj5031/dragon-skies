import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {resolve,relative} from 'node:path';
const root=resolve(new URL('..',import.meta.url).pathname),out=resolve(process.argv[2]);
const sha=b=>createHash('sha256').update(b).digest('hex');
const base='900649b666773339faed9329a829da9a4f4cd256';
const files=execFileSync('git',['ls-tree','-r',base],{cwd:root,encoding:'utf8'}).trim().split('\n');
let protectedFiles=0;
for(const line of files){
 const [entry,file]=line.split('\t'),original=entry.split(' ')[2];
 if(file.startsWith('src/assettrial/canopysource64'))continue;
 const current=execFileSync('git',['hash-object','--',file],{cwd:root,encoding:'utf8'}).trim();
 assert.equal(current,original,file);protectedFiles++;
}
const provenance=JSON.parse(readFileSync(resolve(root,'public/ground-trial/forest_floor/provenance.json')));
for(const d of provenance.downloads)assert.equal(sha(readFileSync(resolve(root,'public/ground-trial/forest_floor',d.file))),d.sha256);
const captures=[];
for(const dir of ['candidate','final']){
 const report=JSON.parse(readFileSync(resolve(out,dir,'candidate.json')));
 assert(report.pass);assert.equal(report.captures.length,7);
 for(const c of report.captures){
  assert.equal(sha(readFileSync(c.file)),c.sha256);
  captures.push({set:dir,name:c.name,sha256:c.sha256});
 }
}
const suites=[
 ['baseline-checks/forest-checks.json',18],['baseline-detail/detail-checks.json',5],
 ['baseline-late/late-decode.json',2],['failures/failures.json',5],['play-efficient/play.json',3]
];
for(const [file,count] of suites){
 const report=JSON.parse(readFileSync(resolve(out,file)));
 assert(report.pass,file);assert.equal(report.checks.length,count,file);
}
const source=JSON.parse(readFileSync(resolve(out,'source-verified.json')));assert(source.pass);
const walk=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(resolve(dir,e.name)):[resolve(dir,e.name)]);
const dist=walk(resolve(root,'dist'));
assert(!dist.some(p=>/forest_floor|woodlandslice66|canopysource64|forestasset63/.test(relative(resolve(root,'dist'),p))));
for(const p of dist.filter(p=>p.endsWith('.js')))assert(!/woodland66|createCanopy64|forest_floor/.test(readFileSync(p,'utf8')));
const changedSource=['canopysource64.js','canopysource64-game.js','canopysource64-entry.js','canopysource64.html']
 .map(file=>({file,sha256:sha(readFileSync(resolve(root,'src/assettrial',file)))}));
const result={pass:true,protectedFiles,groundMaps:provenance.downloads,captures,suites,changedSource,raw18PNG:source.pass,productionExcluded:true};
writeFileSync(resolve(out,'integrity.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
