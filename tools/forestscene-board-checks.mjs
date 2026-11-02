import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {launch} from './woodlanddepth71-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});const report={checks:[],errors:[],requests:[]},save=()=>writeFileSync(resolve(out,'checks.json'),JSON.stringify(report,null,2)),browser=await launch();
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:1100,deviceScaleFactor:1});
 page.on('pageerror',e=>report.errors.push(e.message));page.on('request',r=>report.requests.push(r.url()));
 await page.goto('http://127.0.0.1:5351/src/assettrial/forestscene-board.html',{waitUntil:'networkidle0'});
 assert(!report.requests.some(url=>url.includes('/forestscene-board/')));assert.equal(await page.$eval('#status',e=>e.textContent),'OFF, no asset request');report.checks.push('defaultOFF no asset requests');
 await page.click('#load');await page.waitForFunction('window.__forestSceneBoard?.loaded',{timeout:20000});
 const proof=await page.evaluate(()=>({proof:__forestSceneBoard.proof,images:[...document.images].map(i=>({src:i.src,width:i.naturalWidth,height:i.naturalHeight,complete:i.complete})),cards:document.querySelectorAll('article').length,text:document.body.textContent}));
 assert.equal(proof.cards,2);assert(proof.images.every(i=>i.complete&&i.width===1920&&i.height===1080));report.checks.push('two exact local decoded1920x1080new previews');
 for(const candidate of proof.proof.candidates){
  const b=readFileSync(new URL('../public/forestscene-board/'+candidate.preview,import.meta.url));assert.equal(b.length,candidate.previewBytes);assert.equal(createHash('sha256').update(b).digest('hex'),candidate.previewSHA256);assert.equal(candidate.license,'CC-BY-4.0');assert(proof.text.includes(candidate.author)&&proof.text.includes('Model archive not acquired'));
 }
 report.checks.push('preview bytes/hash/source/author/license exact and archive absence disclosed');
 assert.equal(proof.proof.newCompleteScene.archiveSHA1,'28f70adfe38f8fe6c82b5f16561dd865072881da');report.checks.push('complete scene provenance exact');
 const count=await page.$$eval('article',a=>a.length);await page.$eval('#load',e=>e.click());assert.equal(await page.$$eval('article',a=>a.length),count);report.checks.push('repeat load idempotent');
 await page.screenshot({path:resolve(out,'board-original.png'),fullPage:true});
 for(let i=0;i<2;i++){await page.$eval('article:nth-child('+(i+1)+') img',e=>e.scrollIntoView());await page.screenshot({path:resolve(out,'candidate-'+i+'-viewport.png')});}
 assert(report.requests.every(url=>url.startsWith('http://127.0.0.1:5351/')||url.startsWith('ws://127.0.0.1:5351/')));report.checks.push('no external runtime request, no game loaded');
 assert.equal(report.errors.length,0);report.pass=true;report.provenance=proof.proof;
}catch(error){report.pass=false;report.error=error.stack;process.exitCode=1;}
finally{await browser.close();save();console.log(JSON.stringify({pass:report.pass,error:report.error,checks:report.checks}));}
process.exit(process.exitCode??0);
