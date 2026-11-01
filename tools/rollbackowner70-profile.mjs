import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';

export function instrumentCollision(body){
 for(const name of ['projectPosedBody','protectObject']){
  const pattern=new RegExp('(  const '+name+' = \\([^\\n]*\\) => \\{)');
  if(!pattern.test(body))throw Error('Missing diagnostic owner '+name);
  body=body.replace(pattern,'$1 const __clock=performance.now();'+
   (name==='protectObject'?'const __owner=restored?"restored":pendingPoses.has(f)?"proposal":"accepted";':'')+'try {');
  const begin=body.indexOf('  const '+name+' = '),stop=body.indexOf('\n  };',begin);
  body=body.slice(0,stop)+'\n    } finally { globalThis.__rollbackRecord("'+name+'"'+
   (name==='protectObject'?'+":"+__owner':'')+',performance.now()-__clock); }'+body.slice(stop);
 }
 const replace=(from,to)=>{
  if(!body.includes(from))throw Error('Missing diagnostic boundary '+from);
  body=body.replace(from,to);
 };
 replace('    const responseInput =',
  '    const __responseClock=performance.now();\n    const responseInput =');
 replace('    let pushes = 0, bodyPushes = 0;',
  '    if(responseInput)globalThis.__rollbackRecord(reuseResponse?"response-hit":"response-miss",performance.now()-__responseClock);\n    let pushes = 0, bodyPushes = 0;');
 replace('    let solidSweepBlocked = false, newCoverHistory = 0, blockedCover = null;',
  '    if(restored)globalThis.__rollbackRecord("restored-solid-response-including-key",performance.now()-__responseClock);\n    const __sweepClock=performance.now();\n    let solidSweepBlocked = false, newCoverHistory = 0, blockedCover = null;');
 replace('    const transaction = pendingPoses.get(f);',
  '    if(restored)globalThis.__rollbackRecord("restored-final-sweep",performance.now()-__sweepClock);\n    const transaction = pendingPoses.get(f);');
 return 'globalThis.__rollbackRecord=(name,ms)=>{const phase=globalThis.__s52?.phase??"setup";const all=globalThis.__rollbackTimes??={};const row=all[phase]??={};const v=row[name]??={calls:0,ms:0};v.calls++;v.ms+=ms;if(name==="protectObject:proposal"&&v.calls%16===0)console.log("COLLISION_COUNTS "+JSON.stringify({phase,times:all,at:performance.now()}));};\n'+body;
}

const target=new URL('./atrium36-browser.mjs',import.meta.url).href;
registerHooks({load(url,context,nextLoad){
 if(url!==target)return nextLoad(url,context);
 let source=readFileSync(new URL('./atrium36-browser.mjs',import.meta.url),'utf8')
  .replace('{appendFileSync}', '{appendFileSync,writeFileSync}');
 source="import {instrumentCollision} from './rollbackowner70-profile.mjs';\n"+source;
 const start=source.indexOf('    if (process.env.COLLISION_COUNTS &&');
 const end=source.indexOf("    if (r.url().includes('/@vite/client'))",start);
 source=source.slice(0,start)+`
    if (new URL(r.url()).pathname === '/src/world/collision.js') {
      const body=instrumentCollision(await (await fetch(r.url())).text());
      if(process.env.ROLLBACK_PROFILE_SOURCE)writeFileSync(process.env.ROLLBACK_PROFILE_SOURCE,body);
      return void r.respond({status:200,contentType:'application/javascript',body});
    }
`+source.slice(end);
 source=source.replace('  return puppeteer.launch(', '  const browser=await puppeteer.launch(');
 const launchEnd=source.indexOf('\n}\nexport async function open');
 source=source.slice(0,launchEnd)+`
  if(process.env.BUDGET_WINDOW_MS)setTimeout(()=>void browser.close(),Number(process.env.BUDGET_WINDOW_MS)).unref();
  return browser;`+source.slice(launchEnd);
 return {format:'module',shortCircuit:true,source};
}});
