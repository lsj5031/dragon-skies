import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
const root=resolve(import.meta.dirname,'..'),out=resolve(process.argv[2]);
const rows=[];
for(const [tool,dir,arg,file] of [
 ['trial','lifecycle-profile',null,'candidate.json'],
 ['placement','placement',null,'placement.json'],
 ['native','native-failures','failures','native-failures.json'],
 ['native','native-late','late','late-decode.json'],
 ['existing','ground-failures','failures','failures.json'],
 ['existing','baseline-late','late-decode','late-decode.json']
]){
 const start=Date.now(),args=[resolve(root,`tools/woodlandedge72-${tool}.mjs`),resolve(out,dir),...(arg?[arg]:[])];
 const r=spawnSync(process.execPath,args,{cwd:root,timeout:120000,encoding:'utf8'});
 const row={tool,dir,status:r.status,signal:r.signal,elapsedMs:Date.now()-start,output:r.stdout,stderr:r.stderr};
 rows.push(row);writeFileSync(resolve(out,'tests.json'),JSON.stringify(rows,null,2));
 console.log(dir,r.status);
 // Fail closed: do not launch another browser if a suite or cleanup failed.
 assert.equal(r.status,0,dir+': '+r.stdout+r.stderr);
 const d=JSON.parse(readFileSync(resolve(out,dir,file)));assert.equal(d.pass,true,dir);
 const ledger=readFileSync(resolve(out,'browser-processes.jsonl'),'utf8').trim().split('\n').map(s=>JSON.parse(s));
 for(const launch of ledger.filter(e=>e.event==='launch')){
  assert(ledger.some(e=>e.event==='exit'&&e.pid===launch.pid&&e.code===0&&!e.signal),`Missing clean owned browser exit ${launch.pid}`);
  try{process.kill(launch.pid,0);assert.fail(`Owned browser ${launch.pid} remains alive`);}catch(e){if(e.code!=='ESRCH')throw e;}
 }
}
writeFileSync(resolve(out,'browser-done.json'),JSON.stringify({pass:true,utc:new Date().toISOString(),suites:rows.length,meaning:'Every owned browser launch has a terminal exit record and PID absence proof'},null,2));
