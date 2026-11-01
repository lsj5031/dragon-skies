import {appendFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch as originalLaunch} from './atrium36-browser.mjs';
// Record owned child identities and terminal events for recovery cleanup proof.
export async function launch(){
 const browser=await originalLaunch(),child=browser.process();
 const file=resolve(process.argv[2],'..','browser-processes.jsonl');
 const record=event=>appendFileSync(file,JSON.stringify({utc:new Date().toISOString(),
  pid:child.pid,test:process.argv[1],...event})+'\n');
 record({event:'launch'});
 child.once('exit',(code,signal)=>record({event:'exit',code,signal}));
 const close=browser.close.bind(browser);
 browser.close=async()=>{
  for(const page of await browser.pages())if(!page.isClosed())await page.close();
  await close();
 };
 return browser;
}
