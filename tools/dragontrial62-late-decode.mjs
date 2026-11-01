import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { launch } from './atrium36-browser.mjs';

const browser = await launch();
const report = { checks: [], renderer: 'Headless SwiftShader, not GPU/FPS evidence' };
let guard;
try {
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:5327/src/assettrial/dragontrial62.html', {waitUntil:'networkidle0'});
  await page.waitForFunction('window.__hero62');
  report.decode = await page.evaluate(async () => {
    const {createHeroTrial62} = await import('/src/assettrial/dragontrial62-loader.js');
    const h=__hero62, originalDecode=window.createImageBitmap;
    let enter, release;
    const entered=new Promise(r=>enter=r), gate=new Promise(r=>release=r);
    const counts=[];
    window.createImageBitmap=async(...args)=>{
      const bitmap=await originalDecode(...args);
      const close=bitmap.close.bind(bitmap), index=counts.push(0)-1;
      bitmap.close=()=>{counts[index]++;close();};
      enter();await gate;return bitmap;
    };
    const t=createHeroTrial62({scene:h.scene,original:h.baseline,renderer:h.renderer,asset:'guiea'});
    await entered;t.dispose();
    const settled=await Promise.race([t.ready.then(()=>true),new Promise(r=>setTimeout(()=>r(false),1000))]);
    release();
    const deadline=performance.now()+3000;
    while(!counts.every(n=>n===1) && performance.now()<deadline)
      await new Promise(r=>setTimeout(r,10));
    window.createImageBitmap=originalDecode;
    return {settled,counts,status:t.state.status,originalVisible:h.baseline.visible,parent:!!t.group.parent};
  });
  assert(report.decode.settled && report.decode.counts.length===1 &&
    report.decode.counts.every(n=>n===1) && report.decode.originalVisible && !report.decode.parent);
  report.checks.push('real late ImageBitmap cancellation settles ready and closes exactly once');
  await page.evaluate(() => __hero62.load('mattbas'));
  await page.evaluate(() => {
    const ext=__hero62.renderer.getContext().getExtension('WEBGL_lose_context');
    if(!ext)throw Error('No actual context-loss extension');
    ext.loseContext();
  });
  await page.waitForFunction('__hero62.trial.state.status === "disposed"');
  assert(await page.evaluate(() => __hero62.baseline.visible && !__hero62.trial.group.parent));
  report.checks.push('actual WEBGL_lose_context restores original ownership and disposes trial');
  report.pass=true;
} catch(error) {report.pass=false;report.failure=error.stack;throw error;}
finally {
  writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');
  guard=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);
  try{await browser.close();}finally{clearTimeout(guard);}
}
console.log(JSON.stringify(report));
