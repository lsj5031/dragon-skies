import assert from 'node:assert/strict';
import { writeFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { launch } from './atrium36-browser.mjs';

const browser=await launch(), out=resolve(process.argv[2]), errors=[], remote=[];
let guard;
try{
  const page=await browser.newPage();
  await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:5327/'))remote.push(r.url());});
  await page.goto('http://127.0.0.1:5327/dragontrial62/board.html',{waitUntil:'networkidle0'});
  const state=await page.evaluate(()=>({
    cards:document.querySelectorAll('article').length,
    images:[...document.images].map(i=>({src:i.getAttribute('src'),loaded:i.complete&&i.naturalWidth===1600&&i.naturalHeight===900})),
    rights:[...document.querySelectorAll('article')].map(c=>/CC-BY-SA-4.0|CC0-1.0/.test(c.innerText)),
  }));
  assert(state.cards===3 && state.images.every(i=>i.loaded) && state.rights.every(Boolean));
  assert(!errors.length && !remote.length);
  await page.screenshot({path:out});
  const bytes=readFileSync(out);
  const report={pass:true,state,errors,remote,sha256:createHash('sha256').update(bytes).digest('hex'),viewport:[1600,900]};
  writeFileSync(out+'.json',JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
}finally{
  guard=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);
  try{await browser.close();}finally{clearTimeout(guard);}
}
