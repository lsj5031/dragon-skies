import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..'),out=resolve(process.argv[2]),runs=[];
// Browser suites never overlap. Each existing harness closes its browser before
// the next child starts; the ledger records actual owned Chrome exit events.
const suites=[
 ['woodlanddepth71-placement.mjs','placement',null],
 ['woodlanddepth71-existing.mjs','failures','failures'],
 ['woodlanddepth71-native.mjs','native-failures','failures'],
 ['woodlanddepth71-native.mjs','native-late','late'],
 ['woodlanddepth71-existing.mjs','baseline-late','late-decode']
].filter(([,folder])=>process.argv[3]!=='resume'||folder!=='placement');
for(const [script,folder,mode] of suites){
 const args=[resolve(root,'tools',script),resolve(out,folder)];if(mode)args.push(mode);
 const result=spawnSync(process.execPath,args,
  {cwd:root,encoding:'utf8',timeout:120000,maxBuffer:1024*1024,killSignal:'SIGTERM'});
 writeFileSync(resolve(out,folder+'.log'),(result.stdout??'')+(result.stderr??''));
 runs.push({script,folder,mode,status:result.status,signal:result.signal,error:result.error?.message});
 console.log(JSON.stringify(runs.at(-1)));
 if(result.status!==0)break;
}
const events=readFileSync(resolve(out,'browser-processes.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
const pids=[...new Set(events.filter(e=>e.event==='launch').map(e=>e.pid))];
const alive=pid=>{try{process.kill(pid,0);return true;}catch(e){if(e.code==='ESRCH')return false;throw e;}};
const children=pids.map(pid=>({pid,exit:events.find(e=>e.pid===pid&&e.event==='exit'),alive:alive(pid)}));
// Fail closed on a remaining PID. Never signal a PID from an old ledger without
// fresh process-identity proof, since a terminated child's PID could be reused.
let pass=runs.length===suites.length&&runs.every(r=>r.status===0)&&children.every(c=>!c.alive&&c.exit);
const reports={};
for(const [name,file] of Object.entries({candidate:'candidate-final/candidate.json',
 placement:'placement/placement.json',travel:'travel/travel.json',
 failures:'failures/failures.json',nativeFailures:'native-failures/native-failures.json',
 nativeLate:'native-late/late-decode.json',baselineLate:'baseline-late/late-decode.json'})){
 try{const r=JSON.parse(readFileSync(resolve(out,file)));reports[name]={pass:r.pass,checks:r.checks.length};
  if(!r.pass)pass=false;
 }catch(e){reports[name]={pass:false,error:e.message};pass=false;}
}
const done={pass,utc:new Date().toISOString(),runs,children,reports,
 mode:'Sequential headless SwiftShader. Candidate suites completed and closed before ledger-instrumented suites; no native GUI/GPU/FPS claim.'};
writeFileSync(resolve(out,'browser-done.json'),JSON.stringify(done,null,2)+'\n');
console.log(JSON.stringify({pass,reports,children}));
assert(pass,'All sequential browser checks and owned child exits must pass before build/commit');
