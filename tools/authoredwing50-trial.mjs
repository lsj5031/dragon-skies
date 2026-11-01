import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { launch, open } from './atrium36-browser.mjs';

assert.equal(process.env.ORIGIN, 'http://127.0.0.1:5301');
const out = resolve(process.argv[2]); mkdirSync(out, { recursive: true });
const hash = b => createHash('sha256').update(b).digest('hex');
const report = { status: 'RUNNING', captures: [], checks: [], errors: [], sources: {},
  renderer: 'Headless Chrome / SwiftShader. No GPU, FPS, safety or CG acceptance.',
  start: new Date().toISOString() };
for (const path of ['src/main.js','src/assettrial/authoredwing50.js','tools/authoredwing50-extract.py',
  'tools/authoredwing50-trial.mjs','public/authoredwing50/wings.json',
  'public/dragon32-cethiel/dragon.dae','public/dragon32-cethiel/dragon.png',
  'src/dragon/dragon.js','src/dragon/flight.js','src/dragon/anatomy.js','src/world/collision.js'])
  report.sources[path] = hash(readFileSync(new URL('../'+path, import.meta.url)));
let progress = Date.now();
function save(stage) {
  progress = Date.now(); report.stage = stage;
  writeFileSync(resolve(out,'trial-report.json'),JSON.stringify(report,null,2)); console.log(stage);
}
const browser = await launch();
const child = browser.process();
let closing;
const close = () => closing ??= (async () => {
  const guard = setTimeout(() => child?.kill('SIGTERM'), 5000);
  try { await browser.close(); } finally { clearTimeout(guard); }
})();
const watchdog = setInterval(() => {
  if (Date.now()-progress > 480000) { report.watchdog = '8 minute stale'; save('STALE'); void close(); }
},1000);
const bound = setTimeout(() => { report.bound = '20 minute hard limit'; save('BOUND'); void close(); },1200000);
function check(name, value) { assert(value,name); report.checks.push(name); save(name); }
async function state(page) {
  return page.evaluate(async () => {
    const d = __dragon.instance, t = window.__authoredWing50, T = __three.THREE;
    const digest = async v => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
      new TextEncoder().encode(JSON.stringify(v))))).map(x=>x.toString(16).padStart(2,'0')).join('');
    const meshes = [], bodyMaterials = [], wingMaterials = [];
    d.group.traverse(o => { if(o.isMesh) meshes.push({ name:o.name, visible:o.visible,
      positions:Array.from(o.geometry.attributes.position.array),
      indices:o.geometry.index && Array.from(o.geometry.index.array),
      position:o.position.toArray(),q:o.quaternion.toArray() }); });
    d.group.traverse(o => {
      if(!o.isMesh)return;
      const materials=[o.material].flat().map(m=>({uuid:m.uuid,visible:m.visible,
        shader:m.onBeforeCompile.toString(),key:m.customProgramCacheKey(),data:m.toJSON()}));
      if(/^(membrane|leading|tendon|finger\d|wingclaw|fingerclaw)/.test(o.name))wingMaterials.push([o.name,materials]);
      else bodyMaterials.push([o.name,materials]);
    });
    const lights = [];
    __three.scene.traverse(o => { if(o.isLight) lights.push([o.type,o.color.toArray(),o.intensity,o.position.toArray()]); });
    const p = new T.Vector3(), bounds = [];
    t?.group.updateMatrixWorld(true);
    t?.group.traverse(o => {
      if(!o.isMesh) return;
      const points = [];
      for(let i=0;i<o.geometry.attributes.position.count;i++) {
        p.fromBufferAttribute(o.geometry.attributes.position,i).applyMatrix4(o.matrixWorld);
        points.push(p.toArray());
      }
      bounds.push({name:o.name,triangles:points.length/3,points});
    });
    return { trial: t?.state ?? null, time:__setTime(0), perched:d.flight.perched,
      root:d.group.position.toArray(),q:d.group.quaternion.toArray(),controls:{...d.controls},
      originalVisible:d.group.visible, originalMeshSHA256:await digest(meshes),
      bodyMaterialSHA256:await digest(bodyMaterials),wingMaterialSHA256:await digest(wingMaterials),
      originalMeshCount:meshes.length, originalHiddenMeshes:meshes.filter(m=>!m.visible).length,
      collisionTriangles:__world.collision.triCount, coast:__world.map.coast.state.status,
      camera:{p:__three.camera.position.toArray(),q:__three.camera.quaternion.toArray(),fov:__three.camera.fov},
      lights, imported:bounds, takeoffOffset:window.__50Takeoff===undefined?null:__setTime(0)-window.__50Takeoff };
  });
}
async function capture(page,name) {
  const s = await state(page), path=resolve(out,name+'.png');
  await page.screenshot({path});
  const bytes=readFileSync(path);
  assert.equal(bytes.readUInt32BE(16),1600);assert.equal(bytes.readUInt32BE(20),900);
  report.captures.push({name,state:s,sha256:hash(bytes)});save(name);return s;
}
try {
  const page = await open(browser,'/src/assettrial/combinedflow46.html?q=high&contact=posed&advance=contact&exact=limb&fold=compact&wingAsset=cethiel');
  await page.waitForFunction('window.__combinedflow46Ready',{polling:100,timeout:90000});
  page.on('pageerror',e=>report.errors.push(e.message));
  await page.evaluate(async()=>{ await __authoredWing50.ready; });
  check('licensed closed wing asset loaded', (await state(page)).trial.status==='loaded');
  await page.evaluate(() => {
    window.__50TrustedE=[];
    addEventListener('keydown',e=>{if(e.key==='e')__50TrustedE.push(e.isTrusted);});
  });
  await page.keyboard.press('e');
  await page.evaluate(() => {
    const renderer=__three.renderer,render=renderer.render;renderer.render=()=>{};
    try {__setTime(__setTime(0)+12);} finally {renderer.render=render;}
    __cam();
  });
  check('real E input reaches natural rest', (await state(page)).perched);
  check('rest uses actual authored submeshes', (await state(page)).trial.showing);
  for (const [phase,steps] of [['rest',0],['takeoff-012',14],['takeoff-035',28],
    ['takeoff-070',42],['takeoff-120',60]]) {
    if(phase==='takeoff-012') {
      await page.keyboard.press('e');
      await page.evaluate(()=>{window.__50Takeoff=__setTime(0);});
    }
    if(steps) await page.evaluate(steps=>{
      const renderer=__three.renderer,render=renderer.render;renderer.render=()=>{};
      try {__setTime(__setTime(0)+(steps-.5)/120);} finally {renderer.render=render;}
    },steps);
    for(const view of ['side','back']) {
      await page.evaluate(view=>{__authoredWing50.setEnabled(false);__view(view,11,38);},view);
      const a=await capture(page,`original-${phase}-${view}`);
      await page.evaluate(()=>{__authoredWing50.setEnabled(true);__cam();});
      const b=await capture(page,`candidate-${phase}-${view}`);
      for(const key of ['time','perched','root','q','controls','originalVisible','originalMeshSHA256',
        'originalMeshCount','originalHiddenMeshes','bodyMaterialSHA256','collisionTriangles','camera','lights'])
        assert.deepEqual(b[key],a[key],`${key}: matched ${phase}/${view}`);
      assert.equal(b.originalHiddenMeshes,0);
      if(!b.trial.showing)assert.equal(b.wingMaterialSHA256,a.wingMaterialSHA256,'original flight shader/material identity');
      if(phase!=='rest') {
        const expected={'takeoff-012':14/120,'takeoff-035':.35,'takeoff-070':.7,'takeoff-120':1.2}[phase];
        assert(Math.abs(b.takeoffOffset-expected)<1e-9,'exact fixed-step takeoff time');
      }
    }
  }
  check('all matched body geometry cameras lights controls and original collision cover unchanged',true);
  assert.deepEqual(await page.evaluate(()=>__50TrustedE),[true,true]);
  check('takeoff retains original flight mesh', report.captures.filter(c=>c.name.startsWith('candidate-takeoff'))
    .every(c=>!c.state.trial.showing));
  report.lifecycle=await page.evaluate(()=>{
    const t=__authoredWing50,d=__dragon.instance,resources=new Set();
    t.group.traverse(o=>{if(o.geometry)resources.add(o.geometry);if(o.material){resources.add(o.material);if(o.material.map)resources.add(o.material.map);}});
    const counts=new Map([...resources].map(r=>[r,0]));
    for(const r of counts.keys())r.addEventListener('dispose',()=>counts.set(r,counts.get(r)+1));
    const before=d.group.children.filter(o=>o.isMesh).map(o=>o.material);
    t.group.removeFromParent();t.dispose();t.setEnabled(true);
    return {counts:[...counts.values()],state:t.state,bodyVisible:d.group.visible,
      removed:!document.getElementById('authoredwing50-status'),parent:!!t.group.parent,
      restoredMaterials:d.group.children.filter(o=>o.isMesh).every(o=>[o.material].flat().every(m=>m.visible))};
  });
  check('removal restores original and disposes owned imported resources exactly once',
    report.lifecycle.counts.every(x=>x===1)&&report.lifecycle.bodyVisible&&report.lifecycle.removed&&
    !report.lifecycle.parent&&report.lifecycle.restoredMaterials);
  await page.close();
  const defaults=await open(browser,'/?q=high');
  check('default OFF actual game has no trial owner',!(await state(defaults)).trial);
  await defaults.close();
  check('no uncaught browser errors',report.errors.length===0);
  report.status='PASS';save('PASS');
} catch(error) {
  report.status='FAIL';report.error=error.stack;save('FAIL');throw error;
} finally {clearInterval(watchdog);clearTimeout(bound);await close();}
