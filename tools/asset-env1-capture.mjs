import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(process.argv[2]); mkdirSync(out,{recursive:true});
const hash = data=>createHash('sha256').update(data).digest('hex');
const sourcePaths = execFileSync('git',['-C',root,'ls-files','src'],{encoding:'utf8'}).trim().split('\n');
const sourceHashes = Object.fromEntries(sourcePaths.map(p=>[p,hash(readFileSync(resolve(root,p)))]));
const errors=[], warnings=[], requests=[], captures=[];
const browser = await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--enable-gpu','--use-angle=metal','--window-size=1600,900'],protocolTimeout:180000});
try {
 const page=await browser.newPage(); await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 page.on('pageerror',e=>errors.push(e.message)); page.on('console',m=>{if(['error','warn'].includes(m.type()))warnings.push(m.text());});
 page.on('request',r=>requests.push(r.url()));
 await page.goto('http://127.0.0.1:5195/tools/asset-env1/index.html',{waitUntil:'networkidle0',timeout:90000});
 if(errors.length)throw new Error(errors.join('\n'));
 await Promise.race([page.waitForFunction('window.__ready===true',{timeout:60000}),new Promise((_,reject)=>page.once('pageerror',reject))]);
 for(const view of ['near','far','orbit','detail']) {
  const matched=[];
  for(const mode of ['baseline','raw','adapted']) {
   const meta=await page.evaluate(({mode,view})=>window.assetStudy.render(mode,view,4.5),{mode,view});
   const path=resolve(out,`${mode}-${view}.png`); await page.screenshot({path});
   assert.equal(meta.shaderFailures,0); assert(meta.render.triangles>10000); assert(meta.environmentReady);
   captures.push({path,sha256:hash(readFileSync(path)),meta}); matched.push(meta);
  }
  for(const m of matched.slice(1)){assert.deepEqual(m.camera,matched[0].camera);assert.deepEqual(m.lights,matched[0].lights);assert.deepEqual(m.renderer,matched[0].renderer);}
 }
 const motion=[];
 for(const time of [0,1,2]) {
  const meta=await page.evaluate(time=>window.assetStudy.render('adapted','near',time),time);
  const path=resolve(out,`ocean-time-${time}.png`);await page.screenshot({path});
  captures.push({path,sha256:hash(readFileSync(path)),meta});motion.push(captures.at(-1).sha256);
 }
 assert(new Set(motion).size>1,'actual ocean shader animation must change visible pixels');
 assert.equal(requests.filter(url=>/^https?:/.test(url)&&!url.startsWith('http://127.0.0.1:5195/')).length,0,'no runtime remote requests');
 assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);
 console.log('PASS: 15 actual screenshots; matched cameras/lights; live GLTFLoader; no remote requests, browser errors or shader failures');
} finally {
 await browser.close();
 const tools=['tools/asset-env1/study.js','tools/asset-env1/index.html','tools/asset-env1-capture.mjs','tools/asset-env1-acquire.py'];
 writeFileSync(resolve(out,'capture-manifest.json'),JSON.stringify({baseCommit:execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),driver:'Existing Puppeteer Core + local Chrome, headless, macOS Metal',sourceHashes,trialSourceHashes:Object.fromEntries(tools.map(p=>[p,hash(readFileSync(resolve(root,p)))])),captures,errors,warnings,requests},null,2));
}
