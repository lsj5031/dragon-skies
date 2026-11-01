/** Execute the existing gates unchanged except local transport/browser setup.
 * Their phase lists, intersection calculations and assertions stay intact. */
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';

const out=resolve(process.argv[2]),kind=process.argv[3],candidate=process.argv.includes('--candidate');
assert(['exact12','sweep237'].includes(kind));mkdirSync(out,{recursive:true});
const file=kind==='exact12'?'contactvisual42-fold.mjs':'foldtest.mjs';
const bytes=readFileSync(new URL(file,import.meta.url));
let source=bytes.toString();
source=source.replace("from 'puppeteer-core'",`from ${JSON.stringify(import.meta.resolve('puppeteer-core'))}`)
  .replaceAll('5283','5287')
  .replace("const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');",
    `const root = ${JSON.stringify(resolve(new URL('..',import.meta.url).pathname))};`)
  .replace("args: ['--enable-gpu', '--use-angle=metal']",
    "args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']");
if(kind==='sweep237') source=source.replace('const page = await browser.newPage();',
  'const page = await browser.newPage(); await page.setViewport({width:1600,height:900,deviceScaleFactor:1}); await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});');
source=source.replace('const page = await browser.newPage();',
  `const page = await browser.newPage();
  await page.setRequestInterception(true);
  page.on('request',r=>{
    if(r.url().includes('/@vite/client')) return void r.respond({status:200,contentType:'application/javascript',body:'export const createHotContext=()=>({on(){},accept(){},dispose(){}});'});
    void r.continue();
  });`);
source=source.replace("await page.waitForFunction('window.__ready');",
  "await page.waitForFunction('window.__ready', {polling:100});");
if(candidate) source=source.replace("await page.waitForFunction('window.__ready', {polling:100});",
  "await page.waitForFunction('window.__ready', {polling:100}); await page.evaluate(async()=>{ const {createFoldSilhouetteTrial}=await import('/src/assettrial/foldsilhouette44.js'); window.__foldsilhouette44=createFoldSilhouetteTrial(__dragon.instance); __foldsilhouette44.setEnabled(true); });");
// Keep every physics step, mesh query, assertion and original screenshot.
// Skip only redundant offscreen draws, then draw the real scene per capture.
source=source.replace("await page.waitForFunction('window.__ready', {polling:100});",
  `await page.waitForFunction('window.__ready', {polling:100});
  await page.evaluate(()=>{
    const r=__three.renderer,draw=r.render.bind(r);
    window.__foldGateRender=()=>draw(__three.scene,__three.camera);
    r.render=()=>{};
  });
  const capture=async options=>{
    await page.evaluate(()=>__foldGateRender());
    return page.screenshot(options);
  };`);
source=source.replaceAll('await page.screenshot(', 'await capture(');
source=source.replace('try {\n  const page =',
  `let progress=Date.now();
const watchdog=setInterval(()=>{if(Date.now()-progress>480000)void browser.close();},10000);watchdog.unref();
const close=browser.close.bind(browser);browser.close=()=>{clearInterval(watchdog);return close();};
try {
  const page =`);
source=source.replace('rows.push(row);','rows.push(row); progress=Date.now();');
process.env.ORIGIN='http://127.0.0.1:5287';
process.argv=['node',file,out,...(kind==='sweep237'?['http://127.0.0.1:5287/?q=high','--sweep']:[])];
writeFileSync(resolve(out,'gate-provenance.json'),JSON.stringify({file,candidate,
  originalSha256:createHash('sha256').update(bytes).digest('hex'),
  trialSha256:createHash('sha256').update(readFileSync(new URL('../src/assettrial/foldsilhouette44.js',import.meta.url))).digest('hex'),
  note:'Existing assertions/phases/screenshots unchanged; local port, deterministic RAF, SwiftShader, optional rig installation, redundant offscreen draws skipped.'},null,2));
writeFileSync(resolve(out,'executed-gate.mjs'),source);
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
