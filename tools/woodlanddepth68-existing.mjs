// Existing focused suites, original assertions, isolated port and new opt-in.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const suite=process.argv[3];assert(['checks','detail','late-decode','failures','play'].includes(suite));
const file=['failures','play'].includes(suite)?`woodlandslice66-${suite}.mjs`:`canopysource64-${suite}.mjs`;
let source=readFileSync(new URL('./'+file,import.meta.url),'utf8');
source=source.replaceAll('http://127.0.0.1:5333','http://127.0.0.1:5341')
 .replaceAll('http://127.0.0.1:5337','http://127.0.0.1:5341')
 .replace("'./atrium36-browser.mjs'",JSON.stringify(new URL('./atrium36-browser.mjs',import.meta.url).href));
if(suite==='late-decode'){
 const start=source.indexOf('      const moduleURL='),end=source.indexOf('      const proto=',start);
 assert(start>0&&end>start);
 source=source.slice(0,start)+"      const GLTFLoader=g.__canopy64GLTFLoader;\n"+
  "      if(typeof GLTFLoader!=='function')throw Error('Actual factory loader identity missing');\n"+source.slice(end);
}
if(suite==='failures')source=source.replaceAll('woodland66:true','woodland68:true');
if(suite==='play'){
 source=source.replace("page.click('#woodland')","page.click('#depth')")
  .replace(' const during=await page.evaluate(()=>{',`
 // Drain each actual software render before queuing the next. Keep all 24
 // original simulation advances and all behavior assertions; never skip draws.
 const drained=[];
 for(let i=0;i<24;i++){
  await page.evaluate(()=>{const g=__canopy64.game;g.__advanceFrame(1/12);g.__three.renderer.getContext().finish();});
  last=Date.now();drained.push(i+1);
  writeFileSync(resolve(out,'render-steps.json'),JSON.stringify({completed:drained,utc:new Date().toISOString(),meaning:'Actual rendered steps, not FPS or native GPU evidence'}));
 }
 const during=await page.evaluate(()=>{`)
  .replace('for(let i=0;i<24;i++)g.__advanceFrame(1/12);','// All 24 unchanged advances completed above, with actual render queue drained.')
  .replace(" await page.click('#play');await page.keyboard.down('a');",`
 async function ordered(name){
  const file=resolve(out,name+'.png');await page.screenshot({path:file});
  const bytes=readFileSync(file);assert.equal(bytes.readUInt32BE(16),1600);assert.equal(bytes.readUInt32BE(20),900);
  const state=await page.evaluate(()=>{const g=__canopy64.game;return {
   time:g.__setTime(0),position:g.__dragon.state.position.toArray(),heading:g.__dragon.instance.flight.heading,
   camera:[g.__three.camera.position.toArray(),g.__three.camera.quaternion.toArray()],
   collision:g.__world.collision.triCount,showing:__canopy64.trial.state.showing};});
  (report.ordered??=[]).push({name,file,sha256:createHash('sha256').update(bytes).digest('hex'),utc:new Date().toISOString(),state});
  last=Date.now();
 }
 await ordered('01-before-turn');
 await page.click('#play');await page.keyboard.down('a');`)
  .replace("});await page.keyboard.up('a');","});await page.keyboard.up('a');await ordered('02-after-turn-movement');");
}
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
