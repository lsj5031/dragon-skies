import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const facility=new URL('contactvisual42-fold.mjs',import.meta.url);
let source=readFileSync(facility,'utf8')
 .replace("from 'puppeteer-core'",`from ${JSON.stringify(import.meta.resolve('puppeteer-core'))}`)
 .replaceAll('5283','5299')
 .replace("const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');",
  `const root=${JSON.stringify(resolve(new URL('..',import.meta.url).pathname))};`);
// Same physics, cuts, thresholds and historical assertions. Skip redundant
// offscreen draws only; every original screenshot still draws the real scene.
source=source.replace("await page.waitForFunction('window.__ready');",`
 await page.waitForFunction('window.__ready',{polling:100,timeout:90000});
 await page.evaluate(()=>{const r=__three.renderer,draw=r.render.bind(r);window.__historyDraw=()=>draw(__three.scene,__three.camera);r.render=()=>{};});
 const capture=async options=>{await page.evaluate(()=>__historyDraw());return page.screenshot(options);};
`).replaceAll('await page.screenshot(', 'await capture(');
source=source.replace('const transportReads = [];',`
 const watchdog=setTimeout(()=>browser.process()?.kill('SIGTERM'),480000);watchdog.unref();
 const transportReads = [];
`).replace('await browser.close();','clearTimeout(watchdog);await browser.close();');
writeFileSync(resolve(out,'executed-history.mjs'),source);
process.env.ORIGIN='http://127.0.0.1:5299';
process.argv=['node','history',out,'--historical'];
let expectedFailure=false;
try{await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));}
catch(error){
 writeFileSync(resolve(out,'caught-error.txt'),error.stack);
 const report=JSON.parse(readFileSync(resolve(out,'report.json'),'utf8'));
 if(!report.rows.some(r=>r.name==='takeoff-mid'))throw error;
 const mid=report.rows.find(r=>r.name==='takeoff-mid');
 assert.deepEqual(mid?.intersections,[392,373]);
 assert.equal(report.rows.length,12);assert.equal(report.errors.length,0);
 assert.match(error.message,/full sheets do not cross/);
 expectedFailure=true;
 writeFileSync(resolve(out,'expected-failure.json'),JSON.stringify({expectedFailure:true,historicalCuts:mid.intersections,error:error.message},null,2));
}
assert(expectedFailure,'Historical gate must remain red');
