import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const out=resolve(process.argv[2]),marker=resolve(out,'../A/browser-done.json');
const started=Date.now(),deadline=JSON.parse(readFileSync(resolve(out,'active.json'))).started_at*1000+740000;
while(!existsSync(marker)&&Date.now()<deadline)await new Promise(r=>setTimeout(r,1000));
const report={marker,utc:new Date().toISOString(),waitSeconds:(Date.now()-started)/1000,released:existsSync(marker)};
if(report.released){report.receipt=JSON.parse(readFileSync(marker));if(report.receipt.pass===false)report.released=false;}
writeFileSync(resolve(out,'release.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
if(!report.released)process.exitCode=1;
