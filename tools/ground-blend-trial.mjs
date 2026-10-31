import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, appendFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';

const out = resolve(process.argv[2]);
const port = process.env.GROUND_PORT || '5231';
const selector = process.env.GROUND_SELECTOR || 'forest-floor';
mkdirSync(out, { recursive: true });
const hash = v => createHash('sha256').update(v).digest('hex');
const report = { viewport: [1600, 900], captures: [], modes: {}, checks: [] };
report.sourceSHA256=Object.fromEntries(['src/world/map.js','src/world/ground-material-blend.js','tools/ground-blend-trial.mjs'].map(p=>[p,hash(readFileSync(new URL(`../${p}`,import.meta.url)))]));
const start = Date.now(); let last = start;
function save(stage) {
  last = Date.now();
  appendFileSync(resolve(out, 'progress.jsonl'), JSON.stringify({ utc: new Date().toISOString(), stage }) + '\n');
  writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
}
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'],
});
const watchdog = setInterval(() => {
  if (Date.now() - last > 480000 || Date.now() - start > 1200000) {
    save('watchdog-failed'); void browser.close().finally(() => process.exit(1));
  }
}, 1000);
async function open(mode, failure) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  await page.setRequestInterception(true);
  page.on('request', r => {
    if (r.url().includes('/@vite/client')) return r.respond({ status: 200, contentType: 'application/javascript',
      body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
    if (failure && r.url().includes('/ground-trial/') && r.url().endsWith('.jpg')) {
      if (failure === 'abort') return r.abort();
      return setTimeout(() => r.continue().catch(() => {}), 6500);
    }
    return r.continue();
  });
  await page.goto(`http://127.0.0.1:${port}/?q=high&vegetation=mature&canopy=jacaranda&jacarandaLOD=author-material${mode === 'baseline' || process.env.GROUND_MISSING_CONTROL === '1' ? '' : `&groundMaterial=${selector}`}${mode === 'opaque-secondary' ? '&jacarandaAA=coverage&jacarandaComposite=opaque-context' : ''}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { timeout: 90000, polling: 100 });
  return page;
}
try {
  for (const mode of process.env.GROUND_MISSING_CONTROL === '1' ? ['candidate'] : ['baseline', 'candidate', 'opaque-secondary']) {
    const page = await open(mode);
    report.modes[mode] = await page.evaluate(async () => {
      __pause(true); await __world.collision.assetsReady;
      await __world.map.group.userData.vegetationReady;
      await __world.map.group.userData.groundReady;
      __setTime(4.5); __pause(true);
      __teleport(42, __ground(42, 614) + 12, 614, Math.PI);
      const t = __world.map.terrain;
      const bytes = a => Array.from(new Uint8Array(a.array.buffer, a.array.byteOffset, a.array.byteLength));
      return { state: t.userData.groundTrial?.state ?? { status: 'off' },
        geometry: { position: bytes(t.geometry.attributes.position), normal: bytes(t.geometry.attributes.normal), index: bytes(t.geometry.index) },
        collision: __world.collision.triCount,
        placements: __world.map.group.getObjectByName('coastal-vegetation-trial').userData.state.placements,
        ground: [[26,588],[42,614],[0,600]].map(([x,z]) => __ground(x,z)),
        groups: t.geometry.groups,
        materials: [t.material].flat().map(m => ({ name:m.name, type:m.type, vertexColors:m.vertexColors,
          cacheKey:m.customProgramCacheKey(), maps: Object.entries(m.userData.groundBlend ?? {}).filter(([,u])=>u.value?.isTexture).map(([k,u]) => [k,u.value.image.width,u.value.colorSpace]) })) };
    });
    const info = report.modes[mode];
    info.geometry = Object.fromEntries(Object.entries(info.geometry).map(([k,v]) => [k,hash(Buffer.from(v))]));
    assert.equal(info.state.status, mode === 'baseline' ? 'off' : 'loaded');
    if (mode !== 'baseline') {
      for (const k of ['geometry','collision','placements','ground']) assert.deepEqual(info[k], report.modes.baseline[k], k);
      assert.deepEqual(info.groups, []);
      assert.equal(info.materials.length,1);
      assert(info.materials[0].cacheKey.endsWith(`:${selector}-world-blend-v1`));
      assert.equal(info.materials[0].type, 'MeshStandardMaterial');
      assert.equal(info.materials[0].maps[0][1], 1024);
    }
    for (const [name,pos,target] of [
      ['whole',[13,29,632],[26,18.97741248135747,588]],
      ['coast',[0,41,654],[30,17,584]],
      ['treebase',[11,17,611],[26,10,588]],
      ...Array.from({length:4},(_,i)=>[`flight-${i}`,[70,44,657],[40,20,602]]),
    ]) {
      const state = await page.evaluate(({name,pos,target}) => {
        if (name === 'flight-0') __key('shift',true);
        else if (name.startsWith('flight-')) { __pause(false); __advanceFrame(.1); __pause(true); }
        __cam(pos,target);
        const { renderer, scene, camera } = __three;
        renderer.render(scene,camera);
        return { time: __setTime(0), dragon: __dragon.state.position.toArray(),
          quaternion: __dragon.instance.group.quaternion.toArray(),
          camera:[camera.position.toArray(),camera.quaternion.toArray(),camera.fov],
          lights:scene.children.filter(o=>o.isLight).map(l=>[l.type,l.color.getHexString(),l.intensity,l.position.toArray()]) };
      },{name,pos,target});
      const stateHash=hash(JSON.stringify(state));
      if(mode!=='baseline') assert.equal(stateHash,report.captures.find(c=>c.mode==='baseline'&&c.name===name).stateSHA256);
      const path=resolve(out,`${mode}-${name}.png`);
      await page.screenshot({path});
      report.captures.push({mode,name,path,state,stateSHA256:stateHash,sha256:hash(readFileSync(path))});
      save(`${mode}-${name}`);
    }
    if (mode !== 'baseline') {
      info.disposal = await page.evaluate(() => {
        const t=__world.map.terrain, trial=t.userData.groundTrial, m=t.material;
        let geometryReleases=0;
        t.geometry.addEventListener('dispose',()=>geometryReleases++);
        const resources=new Set([m,...Object.values(m.userData.groundBlend).map(u=>u.value).filter(v=>v?.isTexture)]), counts=new Map();
        for(const r of resources) { counts.set(r,0);r.addEventListener('dispose',()=>counts.set(r,counts.get(r)+1)); }
        trial.dispose();trial.dispose();
        return { counts:[...counts.values()],geometryReleases,status:trial.state.status,uv:!!t.geometry.attributes.uv,
          groups:t.geometry.groups.length,materialArray:Array.isArray(t.material),collision:__world.collision.triCount };
      });
      assert.deepEqual(info.disposal.counts,[1,1,1,1]);
      assert.equal(info.disposal.geometryReleases,0);
      assert.equal(info.disposal.uv,false);assert.equal(info.disposal.groups,0);
      assert.equal(info.disposal.collision,report.modes.baseline.collision);
    }
    await page.close();save(`complete-${mode}`);
  }
  for(const failure of ['abort','timeout','cancel']) {
    const page=await open('candidate',failure==='cancel'?'timeout':failure);
    report.modes[failure]=await page.evaluate(async failure=>{
      const t=__world.map.terrain;
      if(failure==='cancel') {
        while(!t.userData.groundTrial) await new Promise(r=>setTimeout(r,10));
        t.parent.remove(t);
        t.userData.groundTrial.dispose();
      }
      await __world.map.group.userData.groundReady;
      await new Promise(r=>setTimeout(r,7000));
      return {status:t.userData.groundTrial.state.status,uv:!!t.geometry.attributes.uv,
        groups:t.geometry.groups.length,materialArray:Array.isArray(t.material)};
    },failure);
    assert.equal(report.modes[failure].status,failure==='cancel'?'disposed':'fallback');
    assert.equal(report.modes[failure].uv,false);assert.equal(report.modes[failure].groups,0);
    assert.equal(report.modes[failure].materialArray,false);
    await page.close();save(failure);
  }
  report.checks.push('actual continuous world-distance PBR blend applied','unchanged terrain positions/normals/indices/collision/placements/height queries',
    'seven matched camera/time/state/light records','resource double-disposal exactly once','actual abort and timeout fallback','removed-during-load cancellation and no late attachment');
  for(const [path, expected] of Object.entries(report.sourceSHA256)) assert.equal(hash(readFileSync(new URL(`../${path}`,import.meta.url))),expected,'source unchanged during run');
  report.status='PASS';save('complete');console.log(JSON.stringify({status:report.status,checks:report.checks}));
} catch(e) { report.status='FAIL';report.error=e.stack;save('failure');throw e; }
finally {clearInterval(watchdog);await browser.close();}
