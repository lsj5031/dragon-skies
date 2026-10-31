// Focused actual-game partial/decode failure, reload and cancellation checks.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const out = resolve(process.argv[2]); mkdirSync(out, { recursive: true });
const port = process.env.GROUND_PORT || '5231';
const asset = process.env.GROUND_ASSET || 'forest_floor';
const cacheKey = `${asset === 'grass001' ? 'grass001' : asset === 'forest_floor' ? 'forest-floor' : 'grass-path-2'}-world-blend-v1`;
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'],
});
let failure = '';
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  await page.setRequestInterception(true);
  page.on('request', r => {
    if (r.url().includes('/@vite/client')) return r.respond({ status: 200, contentType: 'application/javascript',
      body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
    if (r.url().includes('/ground-trial/') && r.url().includes('_nor_gl_')) {
      if (failure === 'partial') return r.abort();
      if (failure === 'decode') return r.respond({ status: 200, contentType: 'image/jpeg', body: 'not an image' });
      if (failure === 'cancel') return setTimeout(() => r.continue().catch(() => {}), 1500);
    }
    return r.continue();
  });
  await page.goto(`http://127.0.0.1:${port}/?q=high`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { timeout: 90000, polling: 100 });
  const results = {};
  const errors=[], consoleMessages=[]; page.on('pageerror',e=>errors.push(String(e))); page.on('console',m=>{consoleMessages.push([m.type(),m.text()]);if(m.type()==='error' && m.text().includes('THREE.WebGLProgram')) errors.push(m.text());});
  for (failure of ['partial', 'decode', 'cancel', 'reload']) {
    results[failure] = await page.evaluate(async ({failure, asset, cacheKey}) => {
      const { createGroundMaterialBlend } = await import('/src/world/ground-material-blend.js');
      const { THREE } = __three, t = __world.map.terrain, original = t.material;
      const resources = [], counts = new Map();
      const load = THREE.TextureLoader.prototype.loadAsync;
      THREE.TextureLoader.prototype.loadAsync = async function (...args) {
        const texture = await load.apply(this, args);
        resources.push(texture); counts.set(texture, 0);
        texture.addEventListener('dispose', () => counts.set(texture, counts.get(texture) + 1));
        return texture;
      };
      const trial = createGroundMaterialBlend(t, asset), began = performance.now();
      if (failure === 'cancel') { trial.dispose(); trial.dispose(); }
      try {
        const state = await trial.ready;
        const settleMs = performance.now() - began;
        const status = state.status;
        const {renderer,scene,camera}=__three;
        let compiled, recompiled, restored;
        if(status==='loaded') {
          renderer.render(scene,camera);
          compiled = renderer.info.programs.filter(p=>p.cacheKey.includes(cacheKey)).map(p=>p.id);
          const material=t.material, hook=material.onBeforeCompile, key=material.customProgramCacheKey;
          material.defines={...material.defines,GROUND_RECOMPILE_TEST:1};
          material.needsUpdate=true;
          await renderer.compileAsync(scene,camera);
          renderer.render(scene,camera);
          recompiled = renderer.info.programs.filter(p=>p.cacheKey.includes('GROUND_RECOMPILE_TEST')).map(p=>p.id);
          restored=material.onBeforeCompile===hook && material.customProgramCacheKey===key;
          if(!compiled.length || !recompiled.length || !restored) throw Error('Ground shader recompilation did not preserve adapter');
        }
        trial.dispose(); trial.dispose();
        renderer.render(scene,camera);
        await new Promise(r => setTimeout(r, 1800));
        return { status, settleMs, compiled, recompiled, restored, glError:renderer.getContext().getError(), decoded: resources.length, disposeCounts: [...counts.values()],
          materialRestored: t.material === original, groups: t.geometry.groups.length, uv: !!t.geometry.attributes.uv };
      } finally { THREE.TextureLoader.prototype.loadAsync = load; }
    }, {failure, asset, cacheKey});
    const r = results[failure];
    assert.equal(r.status, failure === 'reload' ? 'loaded' : failure === 'cancel' ? 'disposed' : 'fallback');
    if (['partial','decode'].includes(failure)) assert.equal(r.decoded, 2);
    if (failure === 'reload') assert.equal(r.decoded, 3);
    assert(r.disposeCounts.every(n => n === 1));
    assert(r.materialRestored); assert.equal(r.groups, 0); assert.equal(r.uv, false);
    assert.equal(r.glError,0,'original terrain re-renders without geometry changes');
  }
  results.contextRestoration = await page.evaluate(async ({asset, cacheKey}) => {
    const {createGroundMaterialBlend}=await import('/src/world/ground-material-blend.js');
    const t=__world.map.terrain, original=t.material, {renderer,scene,camera}=__three;
    const trial=createGroundMaterialBlend(t, asset); await trial.ready;
    renderer.render(scene,camera);
    const canvas=renderer.domElement, gl=renderer.getContext(), extension=gl.getExtension('WEBGL_lose_context');
    if(!extension) throw Error('Context-loss extension unavailable');
    const event = name => new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error(name+' timed out')),5000);
      canvas.addEventListener(name,()=>{clearTimeout(timer);resolve();},{once:true});
    });
    const lost=event('webglcontextlost'); extension.loseContext(); await lost;
    const restored=event('webglcontextrestored');
    // Restore from a later task, after the context-lost event has completed.
    setTimeout(()=>extension.restoreContext(),100);
    await restored;
    renderer.render(scene,camera);
    const cancelledOnLoss=trial.state.status==='disposed' && t.material===original;
    const fresh=createGroundMaterialBlend(t, asset); await fresh.ready; renderer.render(scene,camera);
    const program=renderer.info.programs.some(p=>p.cacheKey.includes(cacheKey));
    const errorAfterRestore=renderer.getContext().getError();
    fresh.dispose(); renderer.render(scene,camera);
    return {program,cancelledOnLoss,errorAfterRestore,errorAfterDispose:renderer.getContext().getError(),
      materialRestored:t.material===original,uv:!!t.geometry.attributes.uv,groups:t.geometry.groups.length};
  }, {asset, cacheKey});
  writeFileSync(resolve(out,'report.json'), JSON.stringify({status:'RUNNING',results,consoleMessages},null,2)+'\n');
  assert(results.contextRestoration.program);
  assert(results.contextRestoration.cancelledOnLoss);
  assert(results.contextRestoration.materialRestored);
  assert.equal(results.contextRestoration.errorAfterRestore,0);
  assert.equal(results.contextRestoration.errorAfterDispose,0);
  assert.deepEqual(errors,[]);
  writeFileSync(resolve(out,'report.json'), JSON.stringify({ status:'PASS',results },null,2)+'\n');
  console.log(JSON.stringify({status:'PASS',results}));
} finally { await browser.close(); }
