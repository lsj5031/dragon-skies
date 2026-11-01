import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..'),out=resolve(process.argv[2]);
// Failed ownership acceptance does not excuse skipping cleanup or compile proof.
// Integrity retains that failure and exits nonzero, never promotes it to PASS.
for(const file of ['matched-final/captures.json','lifecycle/candidate.json','travel/travel.json','unit/unit.json'])
 assert.equal(JSON.parse(readFileSync(resolve(out,file))).pass,true,file);
const ledger=readFileSync(resolve(out,'browser-processes.jsonl'),'utf8').trim().split('\n').map(s=>JSON.parse(s));
const live=new Set();let launched=0;
for(const e of ledger){
 if(e.event==='launch'){assert.equal(live.size,0,'Only one owned browser at a time');live.add(e.pid);launched++;}
 else if(e.event==='exit'){assert.equal(e.code,0);assert.equal(e.signal,null);assert(live.delete(e.pid));}
}
assert.equal(live.size,0);
for(const e of ledger.filter(e=>e.event==='launch')){
 try{process.kill(e.pid,0);assert.fail('Owned browser remains alive '+e.pid);}catch(error){if(error.code!=='ESRCH')throw error;}
}
writeFileSync(resolve(out,'browser-done.json'),JSON.stringify({pass:true,launched,utc:new Date().toISOString(),oneAtATime:true,cleanExits:true,pidsAbsent:true},null,2));
const start=Date.now(),build=spawnSync('npm',['run','build'],{cwd:root,encoding:'utf8',timeout:120000});
writeFileSync(resolve(out,'build.json'),JSON.stringify({pass:build.status===0,command:'npm run build',runs:1,elapsedMs:Date.now()-start,status:build.status,signal:build.signal,stdout:build.stdout,stderr:build.stderr},null,2));
assert.equal(build.status,0,build.stdout+build.stderr);
const integrity=spawnSync(process.execPath,[resolve(root,'tools/woodlandowner73-integrity.mjs'),out],{cwd:root,encoding:'utf8',timeout:60000});
console.log(integrity.stdout);console.error(integrity.stderr);assert.equal(integrity.status,0);
