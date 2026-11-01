import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { get } from 'node:http';
import { launch, open } from './atrium36-browser.mjs';

assert.equal(process.env.ORIGIN, 'http://127.0.0.1:5293');
const out = resolve(process.argv[2]); mkdirSync(out, { recursive: true });
const hash = b => createHash('sha256').update(b).digest('hex');
const report = { status: 'RUNNING', captures: [], errors: [], sources: {},
  warning: 'Headless SwiftShader, not GPU/FPS. Historical negatives remain OPEN; strict root still FAIL.' };
for (const p of ['src/assettrial/shadowfootprint47.js', 'src/assettrial/shadowfootprint47-entry.js',
  'src/assettrial/shadowfootprint47.html', 'src/assettrial/groundshadow46.js', 'src/assettrial/exactpaw45-pose.js',
  'src/assettrial/atriumlight37.js', 'src/main.js', 'src/world/collision.js',
  'src/dragon/dragon.js', 'tools/shadowfootprint47-trial.mjs']) {
  const bytes = readFileSync(new URL('../' + p, import.meta.url));
  report.sources[p] = hash(bytes);
}
const save = () => writeFileSync(resolve(out, 'shadowfootprint47.json'), JSON.stringify(report, null, 2) + '\n');
const browser = await launch(); save();
try {
  // Reuse maintained warm-asset browser facility. The same existing coast
  // readiness sequencing as exactpaw45 is applied in transport, never source.
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  page.on('pageerror', e => report.errors.push(String(e)));
  await page.setRequestInterception(true);
  page.on('request', r => {
    const path = new URL(r.url()).pathname;
    if (path === '/favicon.ico') return void r.respond({ status: 204 });
    if (path === '/@vite/client') return void r.respond({ status: 200, contentType: 'application/javascript',
      body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
    if (path === '/src/main.js') {
      get(r.url(), { agent: false }, response => {
        let body = ''; response.setEncoding('utf8'); response.on('data', c => body += c);
        response.on('end', () => {
          const observed = body.replace('renderer.compile(scene, camera);',
            'await map.coast.ready;\nrenderer.compile(scene, camera);');
          report.transportMain = hash(observed);
          writeFileSync(resolve(out, 'transport-main.js'), observed);
          void r.respond({ status: 200, contentType: 'application/javascript', body: observed });
        });
      }).on('error', () => void r.abort()); return;
    }
    void r.continue();
  });
  await page.goto(process.env.ORIGIN + '/courtyard35/ATTRIBUTION.md');
  await page.evaluate(async () => {
    const base = '/src/world/assets/namaqualand_boulder_02/';
    await Promise.all(['namaqualand_boulder_02_2k.gltf', 'namaqualand_boulder_02.bin',
      ...['diff', 'nor_gl', 'arm'].map(k => `textures/namaqualand_boulder_02_${k}_2k.jpg`)].map(async p => {
      const r = await fetch(base + p); if (!r.ok) throw Error(p); await r.arrayBuffer();
      if (p.endsWith('.jpg')) { const im = new Image(); im.src = base + p; await im.decode(); }
    }));
  });
  await page.goto(process.env.ORIGIN +
    '/src/assettrial/shadowfootprint47.html?q=high&contact=posed&advance=contact&exact=limb&atriumLight=trial&groundshadow=trial',
  { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__shadowfootprint47Ready', { polling: 100, timeout: 90000 });
  report.initial = await page.evaluate(() => ({
    owner: { ...__shadowfootprint47.state }, exact: __exactpaw45.state.enabled,
    coast: __world.map.coast.state.status, scene: __world.map.group.userData.atrium36State.status,
  }));
  assert.equal(report.initial.owner.enabled, false); assert.equal(report.initial.owner.unavailable, null);
  assert(report.initial.exact); assert.equal(report.initial.coast, 'loaded'); assert.equal(report.initial.scene, 'loaded');
  await page.keyboard.press('e');
  await page.evaluate(() => {
    const r = __three.renderer, render = r.render; r.render = () => {};
    try { __setTime(__setTime(0) + (1200 - .5) / 120); } finally { r.render = render; }
    __contactvisual42.perchView([9, 1.2, 5]);
  });
  async function capture(name, enabled, moving = false) {
    const state = await page.evaluate(async enabled => {
      __shadowfootprint47.setEnabled(enabled);
      const { renderer: r, scene, camera: c, THREE: T } = __three, d = __dragon.instance;
      r.render(scene, c);
      const rows = [], lights = [], meshes = [];
      d.group.updateMatrixWorld(true);
      d.group.traverseVisible(o => { if (o.isMesh) rows.push([o.name,
        Array.from(o.geometry.attributes.position.array), o.matrixWorld.toArray()]); });
      scene.traverse(o => {
        if (o.isLight) lights.push([o.name, o.type, o.visible, o.intensity, o.color.toArray(),
          o.position.toArray(), o.target?.position.toArray(), o.castShadow]);
        if (o.isMesh && (o.castShadow || o.receiveShadow)) meshes.push([o.name,o.castShadow,o.receiveShadow,
          (Array.isArray(o.material)?o.material:[o.material]).map(m=>[m.type,m.side,m.shadowSide,m.transparent])]);
      });
      const geometry = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
        new TextEncoder().encode(JSON.stringify(rows))))).join(',');
      const source = __world.map.group.getObjectByName('courtyard35-sponza');
      const hit = new T.Raycaster(d.flight.position.clone(), new T.Vector3(0,-1,0), 0, 100)
        .intersectObject(source,true).find(h=>h.face.normal.clone().transformDirection(h.object.matrixWorld).y>.99);
      if (!hit) throw Error('Actual authored floor required');
      const plane = new T.Plane().setFromNormalAndCoplanarPoint(
        hit.face.normal.clone().transformDirection(hit.object.matrixWorld), hit.point);
      const feet = [Infinity,Infinity,Infinity,Infinity], v = new T.Vector3();
      let minimum = Infinity, triangles = 0;
      d.group.traverseVisible(o => {
        if (!o.isMesh) return;
        const p = o.geometry.attributes.position, m = /^(?:leg|toe|footclaw)(\d)/.exec(o.name);
        triangles += (o.geometry.index?.count??p.count)/3;
        for(let i=0;i<p.count;i++) {
          const y=plane.distanceToPoint(v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld));
          minimum=Math.min(minimum,y); if(m)feet[+m[1]]=Math.min(feet[+m[1]],y);
        }
      });
      const l=__world.map.group.userData.atriumLight37.state.light, s=l.shadow, sc=s.camera;
      return { geometry, time:__setTime(0), root:d.flight.position.toArray(), perched:d.flight.perched,
        controls:{...d.controls}, camera:[c.position.toArray(),c.quaternion.toArray(),c.fov], lights,
        feet,minimum,triangles,plane:{point:hit.point.toArray(),triangle:hit.faceIndex,name:hit.object.name},
        rootClearance:__world.collision.nearest(d.flight.position,10),
        shadow:{enabled:r.shadowMap.enabled,type:r.shadowMap.type,mapSize:s.mapSize.toArray(),
          camera:[sc.left,sc.right,sc.top,sc.bottom,sc.near,sc.far],bias:s.bias,normalBias:s.normalBias,
          texelMetres:(sc.right-sc.left)/s.mapSize.x,texelYMetres:(sc.top-sc.bottom)/s.mapSize.y,depthOffsetMetres:s.bias*(sc.far-sc.near)},
        costs:{render:{...r.info.render},memory:{...r.info.memory},programs:r.info.programs.length},
        meshes,owner:{...__shadowfootprint47.state} };
    }, enabled);
    assert.equal(state.triangles,79088);
    if (!moving) {
      assert(state.perched); assert(state.minimum>=0);
      assert(state.feet.every(v=>v>=0&&v<.03));
    }
    const path=resolve(out,name+'.png'); await page.screenshot({path});
    const bytes=readFileSync(path);assert.equal(bytes.readUInt32BE(16),1600);assert.equal(bytes.readUInt32BE(20),900);
    report.captures.push({name,path,sha256:hash(bytes),state});save();
    console.log(name,JSON.stringify({feet:state.feet,shadow:state.shadow,costs:state.costs}));
  }
  await capture('before',false); await capture('after',true);
  const a=report.captures[0].state,b=report.captures[1].state;
  for(const k of ['geometry','time','root','controls','camera','lights','feet','minimum','triangles','plane'])
    assert.deepEqual(a[k],b[k],k+' unchanged');
  assert(a.rootClearance<3.39,'Strict root failure must remain visible');
  await capture('restored',false);
  assert.equal(report.captures[0].sha256,report.captures[2].sha256,'disable exact pixels');
  assert(b.owner.enabled, 'candidate fit must remain active');
  assert(b.shadow.texelMetres<a.shadow.texelMetres,'sampling improvement');
  assert.deepEqual(a.shadow.mapSize,b.shadow.mapSize,'same resolution');
  assert.equal(a.shadow.bias,b.shadow.bias); assert.equal(a.shadow.normalBias,b.shadow.normalBias);
  const fixedFit=b.shadow.camera;
  // Return to the maintained moving camera, rather than allowing the frozen
  // close perch inspection to lose the subject during a real takeoff.
  await page.evaluate(()=>__contactvisual42.restoreView());
  await page.keyboard.press('e'); await page.keyboard.down('d');
  let previous=0;
  for(const [index,seconds] of [0,.12,.35,.7,1.2].entries()) {
    await page.evaluate(delta=>{
      const r=__three.renderer,render=r.render;r.render=()=>{};
      try{__setTime(__setTime(0)+delta);}finally{r.render=render;}
    },seconds-previous); previous=seconds;
    await capture(`motion-${index}-before`,false,true);
    await capture(`motion-${index}-after`,true,true);
    const [x,y]=report.captures.slice(-2).map(v=>v.state);
    for(const k of ['geometry','time','root','controls','camera','lights','feet','minimum','triangles','plane'])
      assert.deepEqual(x[k],y[k],`motion ${index} ${k} matched`);
    assert(y.owner.enabled&&y.owner.coverage.inside,'complete caster/receiver coverage');
    assert.deepEqual(y.shadow.camera,fixedFit,'no grid resize or recenter during motion');
  }
  await page.keyboard.up('d');
  report.status='PAIRED_AND_BOUNDED_MOTION_PASS_STRICT_ROOT_FAIL';save();
  await page.close();
} catch(e) {report.status='FAIL';report.error=e.stack;save();throw e;}
finally {await browser.close();}
