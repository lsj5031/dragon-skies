/** Reuse unchanged real-game capture assertions, recording the executed adapter. */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
let source=readFileSync(new URL('./authoredwing50-trial.mjs',import.meta.url),'utf8')
  .replaceAll("'./atrium36-browser.mjs'",JSON.stringify(new URL('./atrium36-browser.mjs',import.meta.url).href))
  .replaceAll("new URL('../'+path, import.meta.url)","new URL('../'+path,"+JSON.stringify(import.meta.url)+")")
  .replaceAll('5301','5303')
  .replaceAll('authoredwing50','authoredmotion51')
  .replaceAll('__authoredWing50','__authoredMotion51')
  .replaceAll('wingAsset=cethiel','wingAsset=cethiel-motion')
  .replace('p.fromBufferAttribute(o.geometry.attributes.position,i).applyMatrix4(o.matrixWorld);',
    'o.getVertexPosition(i,p).applyMatrix4(o.matrixWorld);')
  .replace("['takeoff-120',60]","['takeoff-120',60],['landing',0]")
  .replace("if(phase==='takeoff-012') {",`if(phase==='landing') {
      await page.keyboard.press('e');
      await page.evaluate(()=>{
        const renderer=__three.renderer,render=renderer.render;renderer.render=()=>{};
        try {__setTime(__setTime(0)+12);} finally {renderer.render=render;}
        __cam();
      });
      check('real E returns to natural landing', (await state(page)).perched);
    }
    if(phase==='takeoff-012') {`)
  .replace("if(phase!=='rest') {","if(phase.startsWith('takeoff')) {")
  .replace('[true,true]);','[true,true,true]);')
  .replace("check('takeoff retains original flight mesh',","check('takeoff continuously retains acquired SkinnedMesh',")
  .replace('.every(c=>!c.state.trial.showing)', '.every(c=>c.state.trial.showing)')
  .replace("report.lifecycle=await page.evaluate",`for (const view of ['side','back']) {
    await page.evaluate(view=>{__authoredMotion51.setPose('rest');__view(view,11,38);},view);
    await capture(page,'author-bind-rest-'+view);
  }
  await page.evaluate(()=>{__authoredMotion51.setPose('live');__cam();});
  report.lifecycle=await page.evaluate`);
writeFileSync(resolve(out,'executed-trial.mjs'),source);
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
