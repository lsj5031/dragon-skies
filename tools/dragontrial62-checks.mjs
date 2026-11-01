import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { launch } from './atrium36-browser.mjs';

const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const hash = b => createHash('sha256').update(b).digest('hex');
const report = { viewport: [1600, 900], checks: [], captures: [], errors: [],
  renderer: 'Headless Chrome / SwiftShader, no GPU/FPS evidence', sources: {} };
for (const p of ['src/main.js','src/dragon/dragon.js','src/dragon/flight.js',
  'src/world/collision.js','src/assettrial/dragontrial62-loader.js','src/assettrial/dragontrial62.js'])
  report.sources[p] = hash(readFileSync(new URL('../' + p, import.meta.url)));
let progress = Date.now();
function save(stage) {
  progress = Date.now();
  writeFileSync(resolve(out, 'checks.json'), JSON.stringify(report, null, 2));
  console.log(stage);
}
function check(name, value) { assert(value, name); report.checks.push(name); save(name); }
const browser = await launch();
let closing;
function close() {
  return closing ??= (async () => {
    const guard = setTimeout(() => browser.process()?.kill('SIGTERM'), 5000);
    try { await browser.close(); } finally { clearTimeout(guard); }
  })();
}
const stale = setInterval(() => { if (Date.now() - progress > 480000) void close(); }, 1000);
const total = setTimeout(() => void close(), 1200000);
async function capture(page, name) {
  const s = await page.evaluate(() => {
    const h = __hero62;
    const skin = [];
    h.trial?.group.traverse(o => {
      if (!o.isSkinnedMesh) return;
      o.skeleton.update();
      for (let i = 0; i < o.geometry.attributes.position.count; i += 17)
        skin.push(...o.getVertexPosition(i, new o.position.constructor()).toArray());
    });
    return {
      camera: [h.camera.position.toArray(), h.camera.quaternion.toArray(), h.camera.projectionMatrix.toArray()],
      lights: h.scene.children.filter(o => o.isLight).map(o => [o.type,o.color.toArray(),o.intensity,o.position.toArray()]),
      time: h.time, orbit: h.orbit, controls: h.dragon.controls,
      body: Array.from(h.dragon.bodyMesh.geometry.attributes.position.array),
      baselineMatrix: h.baseline.matrixWorld.toArray(), skin,
      trial: h.trial?.state, originalVisible: h.baseline.visible,
      renderer: [h.renderer.toneMapping,h.renderer.outputColorSpace,h.renderer.getPixelRatio()],
    };
  });
  s.body = hash(JSON.stringify(s.body)); s.skin = hash(JSON.stringify(s.skin));
  if (s.trial?.warmAtlas) {
    writeFileSync(resolve(out, 'mattbas-warm-atlas.png'), Buffer.from(s.trial.warmAtlas.split(',')[1], 'base64'));
    s.trial = { ...s.trial, warmAtlas: 'mattbas-warm-atlas.png' };
  }
  const file = resolve(out, name + '.png');
  await page.screenshot({ path: file });
  const bytes = readFileSync(file);
  assert.equal(bytes.readUInt32BE(16), 1600); assert.equal(bytes.readUInt32BE(20), 900);
  report.captures.push({ name, file, bytes: bytes.length, sha256: hash(bytes), state: s });
  save(name); return s;
}
function matched(a, b) {
  const keys = ['camera','lights','time','orbit','controls','body','baselineMatrix','renderer'];
  return keys.every(k => JSON.stringify(a[k]) === JSON.stringify(b[k]));
}
try {
  const page = await browser.newPage();
  await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
  page.on('pageerror', e => report.errors.push(e.message));
  await page.goto('http://127.0.0.1:5327/src/assettrial/dragontrial62.html', {waitUntil:'networkidle0'});
  await page.waitForFunction('window.__hero62');
  check('default off, original present, no candidate network request', await page.evaluate(() =>
    !__hero62.trial && __hero62.baseline.visible && !performance.getEntriesByType('resource').some(r =>
      ['/assetreplacement52/','/dragontrial62/'].some(p => new URL(r.name).pathname.startsWith(p)))));
  await capture(page, 'default-original');
  await page.click('#load');
  await page.waitForFunction('__hero62.trial?.state.status !== "loading"');
  const first = await page.evaluate(() => __hero62.trial.state);
  report.mattbas = first;
  check('real MattBas skinned geometry, PBR atlas and exact authored flight', first.status === 'loaded' &&
    first.inventory.reduce((n,m)=>n+m.triangles,0) === 2698 &&
    first.inventory.some(m=>m.bones===65 && m.material==='MeshStandardMaterial' && m.texture[0]===16) &&
    first.clips.some(c=>c.name==='Flying-loop' && c.tracks===195));
  for (const asset of ['mattbas','guiea']) {
    if (asset === 'guiea') {
      await page.select('#asset', asset); await page.click('#load');
      await page.waitForFunction('__hero62.trial?.state.status !== "loading"');
      report.guiea = await page.evaluate(() => __hero62.trial.state);
      check('new downloaded GuieA actual UV mesh and 1024x512 atlas', report.guiea.status === 'loaded' &&
        report.guiea.inventory[0].triangles === 2252 && report.guiea.inventory[0].texture[0] === 1024 &&
        report.guiea.inventory[0].texture[1] === 512 && report.guiea.inventory[0].bones === 0);
    }
    for (const view of ['body','face','wings']) {
      await page.select('#view',view);
      await page.evaluate(() => __hero62.setState({t:.75,angle:0,showing:false}));
      const a = await capture(page, asset + '-original-' + view);
      await page.click('#toggle');
      const b = await capture(page, asset + '-asset-' + view);
      check('identical baseline camera lights time geometry ' + asset + '/' + view, matched(a,b));
    }
  }
  await page.evaluate(() => __hero62.load('mattbas'));
  check('programmatic asset load keeps native selector truthful', await page.$eval('#asset', e => e.value) === 'mattbas');
  for (let i=0;i<5;i++) {
    await page.evaluate(i => __hero62.setState({t:i*.2,angle:i*.14,view:'body',showing:false}), i);
    const a = await capture(page,'orbit-original-'+i);
    await page.click('#toggle');
    const b = await capture(page,'orbit-mattbas-'+i);
    check('matched ordered authored flight/orbit '+i,matched(a,b));
  }
  check('authored flight changes actual skinned vertices',
    report.captures.find(c=>c.name==='orbit-mattbas-0').state.skin !==
    report.captures.find(c=>c.name==='orbit-mattbas-4').state.skin);
  const beforePlay = await page.evaluate(() => __hero62.time);
  await page.click('#play');
  await page.waitForFunction(t => __hero62.time > t + .1, {}, beforePlay);
  await page.click('#play');
  const pausedTime = await page.evaluate(() => __hero62.time);
  check('real pause remains stopped across rendered frames', await page.evaluate(async t => {
    await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame);
    return __hero62.time === t;
  }, pausedTime));
  check('real play/pause button advances authored sample time', pausedTime > beforePlay);
  await page.click('#play'); await page.click('#dispose');
  check('native disposal restores original and truthful play label', await page.evaluate(() =>
    __hero62.baseline.visible && __hero62.trial.state.status === 'disposed' &&
    document.querySelector('#play').textContent === 'Play authored motion / orbit'));
  await page.click('#load');
  await page.waitForFunction('__hero62.trial?.state.status === "loaded"');
  const lifecycle = await page.evaluate(async () => {
    const h=__hero62, t=h.trial, resources=new Set(), counts=new Map();
    t.group.traverse(o=>{
      if(o.geometry)resources.add(o.geometry);
      if(o.skeleton?.boneTexture)resources.add(o.skeleton.boneTexture);
      for(const m of [o.material].flat().filter(Boolean)){
        resources.add(m); for(const v of Object.values(m))if(v?.isTexture)resources.add(v);
      }
    });
    for(const r of resources){counts.set(r,0);r.addEventListener('dispose',()=>counts.set(r,counts.get(r)+1));}
    t.group.removeFromParent();t.dispose();
    const removal=h.baseline.visible && !t.group.parent && [...counts.values()].every(n=>n===1);
    await h.load('guiea'); const reload=h.trial.state.status==='loaded';
    h.renderer.domElement.dispatchEvent(new Event('webglcontextlost'));
    const context=h.trial.state.status==='disposed' && h.baseline.visible;
    const {createHeroTrial62}=await import('/src/assettrial/dragontrial62-loader.js');
    const next=createHeroTrial62({scene:h.scene,original:h.baseline,renderer:h.renderer});
    next.dispose();await next.ready;
    return {removal,reload,context,cancel:next.state.status==='disposed' && h.baseline.visible,counts:[...counts.values()]};
  });
  report.lifecycle=lifecycle;
  for(const k of ['removal','reload','context','cancel'])check('lifecycle '+k,lifecycle[k]);
  await page.setRequestInterception(true);
  for(const mode of ['http','decode','timeout']) {
    const pending=[];
    const fault=r=>{
      if(r.url().endsWith('/assetreplacement52/dragon.glb')){
        if(mode==='timeout'){pending.push(r);return;}
        void r.respond({status:mode==='http'?404:200,body:'invalid glb'});return;
      }
      void r.continue();
    };
    page.on('request',fault);
    const result=await page.evaluate(async()=>{
      const h=__hero62;await h.load('mattbas');
      return {status:h.trial.state.status,error:h.trial.state.error,visible:h.baseline.visible,parent:!!h.trial.group.parent};
    });
    report[mode]=result;
    for(const r of pending)await r.abort().catch(()=>{});
    page.off('request',fault);
    check('failure '+mode+' restores original and removes group', result.status==='fallback' && result.visible && !result.parent);
  }
  check('no uncaught page errors',report.errors.length===0);
  await page.close();report.pass=true;save('PASS');
} catch(error) {report.pass=false;report.failure=error.stack;save('FAIL');throw error;}
finally{clearInterval(stale);clearTimeout(total);await close();}
