/** Strict actual fan/arm cuts. --expanded pins the rest/takeoff regression;
 * --sweep also samples settling and reopening densely with live cloth dynamics. */
import puppeteer from 'puppeteer-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { get } from 'node:http';
const args = process.argv.slice(2);
const urlArg = args.find(a => /^https?:\/\//.test(a));
const outArg = args.find(a => !a.startsWith('--') && !/^https?:\/\//.test(a));
const out = resolve(outArg ?? 'shots/fold');
const baseUrl = urlArg || 'http://127.0.0.1:5285/?q=high';
assert.equal(new URL(baseUrl).origin, 'http://127.0.0.1:5285');
mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const rows = [];
try {
  const page = await browser.newPage();
  page.on('pageerror', e => console.error('PAGE ERROR', e.stack));
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  await page.setRequestInterception(true);
  page.on('request', r => {
    if (r.url().includes('/@vite/client')) return void r.respond({ status: 200,
      contentType: 'application/javascript', body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});' });
    if (new URL(r.url()).pathname === '/favicon.ico') return void r.respond({ status: 204 });
    if (new URL(r.url()).pathname === '/src/main.js') {
      get(r.url(), {agent:false}, response => {
        let body=''; response.setEncoding('utf8');response.on('data',c=>body+=c);
        response.on('end',()=>void r.respond({status:200,contentType:'application/javascript',
          body:body.replace('renderer.compile(scene, camera);','await map.coast.ready;\nrenderer.compile(scene, camera);')}));
      }).on('error',()=>void r.abort());return;
    }
    void r.continue();
  });
  await page.goto('http://127.0.0.1:5285/courtyard35/ATTRIBUTION.md');
  await page.evaluate(async()=>{
    const base='/src/world/assets/namaqualand_boulder_02/';
    await Promise.all(['namaqualand_boulder_02_2k.gltf','namaqualand_boulder_02.bin',
      ...['diff','nor_gl','arm'].map(k=>`textures/namaqualand_boulder_02_${k}_2k.jpg`)].map(async p=>{
      const r=await fetch(base+p);if(!r.ok)throw Error(p);await r.arrayBuffer();
      if(p.endsWith('.jpg')){const im=new Image();im.src=base+p;await im.decode();}
    }));
  });
  await page.goto(`${baseUrl}${process.argv.includes('--diagnose') ? '#diagnose' : ''}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { timeout: 90000, polling: 100 });
  await page.evaluate(async () => {
    const {installPlantedStance}=await import('/src/assettrial/plantedstance43-pose.js');
    window.__plantedstance43=installPlantedStance(__dragon.instance,__three.renderer.domElement);
    __plantedstance43.setEnabled(true);
  });
  await page.evaluate(() => { window.__pause(true); window.__teleport(120, 70, 400, Math.PI); window.__key('e'); });
  const sweep = process.argv.includes('--sweep');
  const expanded = sweep || process.argv.includes('--expanded') || process.argv.includes('--diagnose');
  const phases = sweep ? [['approach', 5.5],
    ...Array.from({ length: 145 }, (_, i) => [`settle-${i}`, .1]), ['rest', 2],
    ['takeoff-start', 1 / 60], ...Array.from({ length: 89 }, (_, i) => [`sweep-${i}`, 1 / 60])]
    : expanded ? [['approach-early', 1.5], ['approach-mid', 1.5], ['approach', 2.5],
    ['perch', 14.5], ['rest', 2], ['takeoff-start', .05], ['takeoff-1', .10],
    ['takeoff-mid', .15], ['takeoff-2', .20], ['takeoff-late', .30], ['takeoff-3', .40], ['flight', .80]]
    : [['approach', 5.5], ['perch', 14.5], ['takeoff-1', .15], ['takeoff-2', .35], ['takeoff-3', .7]];
  for (const [name, dt] of phases) {
    if (name === (expanded ? 'takeoff-start' : 'takeoff-1')) await page.evaluate(() => window.__key('e'));
    const row = await page.evaluate(({ name, dt }) => {
      const renderer = __three.renderer, render = renderer.render;
      renderer.render = () => {};
      try { window.__setTime(window.__setTime(0) + dt); }
      finally { renderer.render = render; }
      const d = window.__dragon.instance, T = window.__three.THREE;
      const triangles = membrane => {
        const geo = membrane.geometry;
        const faces = [];
        for (let i = 0; i < geo.index.count; i += 3) {
          const p = [0, 1, 2].map(k => new T.Vector3().fromBufferAttribute(geo.attributes.position, geo.index.getX(i + k)));
          faces.push({ p, box: new T.Box3().setFromPoints(p),
            panel: Math.floor(geo.index.getX(i) / membrane.spans / membrane.cols) });
        }
        return faces;
      };
      const ray = new T.Ray(), dir = new T.Vector3(), hit = new T.Vector3(), bary = new T.Vector3();
      const cuts = (a, b) => {
        for (let e = 0; e < 3; e++) {
          const length = dir.subVectors(a[(e + 1) % 3], a[e]).length();
          if (length < 1e-7) continue;
          ray.set(a[e], dir.divideScalar(length));
          if (!ray.intersectTriangle(...b, false, hit)) continue;
          const distance = hit.distanceTo(a[e]);
          T.Triangle.getBarycoord(hit, ...b, bary);
          if (distance > 1e-5 && distance < length - 1e-5 && Math.min(bary.x, bary.y, bary.z) > 1e-4) return true;
        }
        return false;
      };
      const intersect = () => d.wings.map(w => {
        const fan = triangles(w.mem), arm = triangles(w.memArm);
        let count = 0;
        const panels = {};
        const pos = w.mem.geometry.attributes.position, base = (w.mem.totalCols - 1) * w.mem.spans;
        const hinge = new T.Line3(new T.Vector3().fromBufferAttribute(pos, base),
          new T.Vector3().fromBufferAttribute(pos, base + w.mem.spans - 1));
        const closest = new T.Vector3();
        let maxHingeDistance = 0;
        for (const a of fan) for (const b of arm) {
          if (a.box.intersectsBox(b.box) && (cuts(a.p, b.p) || cuts(b.p, a.p))) {
            count++;
            panels[a.panel] = (panels[a.panel] ?? 0) + 1;
            hinge.closestPointToPoint(hit, true, closest);
            maxHingeDistance = Math.max(maxHingeDistance, closest.distanceTo(hit));
          }
        }
        return { count, panels, maxHingeDistance };
      });
      const intersections = intersect();
      const geometry = d.wings.map((w, s) => {
        const jw = d.rig.j.wings[s];
        return [w.mem, w.memArm].map((mem, patch) => {
          const pos = mem.geometry.attributes.position, ribs = patch ? jw.armRibs : jw.ribPoints;
          let minDomain = Infinity, area = 0, maxBow = 0, maxLag = 0;
          const point = new T.Vector3(), neutral = new T.Vector3();
          for (let i = 0; i < pos.count; i++) {
            point.fromBufferAttribute(pos, i);
            minDomain = Math.min(minDomain, point.clone().sub(jw.wrist).dot(jw.hingeNormal) * (patch ? -1 : 1));
            maxLag = Math.max(maxLag, point.distanceTo(new T.Vector3().fromArray(mem._cur, i * 3)));
            const c = Math.floor(i / mem.spans), k = i % mem.spans;
            const a = Math.min(mem.ribs - 1, Math.floor(c / mem.cols)), b = Math.min(a + 1, mem.ribs - 1);
            const t = c % mem.cols / mem.cols, ease = t * t * (3 - 2 * t);
            if (patch || a === 4) {
              neutral.lerpVectors(ribs[a][k], ribs[b][k], ease);
              maxBow = Math.max(maxBow, neutral.distanceTo(new T.Vector3().fromArray(mem._cur, i * 3)));
            }
          }
          for (const { p } of triangles(mem)) area += new T.Triangle(...p).getArea();
          return { vertices: pos.count, faces: mem.geometry.index.count / 3, minDomain, area, maxBow, maxLag };
        });
      });
      let diagnostic;
      if ((name === 'takeoff-mid' || intersections.some(n => n.count > 0)) && location.hash === '#diagnose') {
        const saved = d.wings.flatMap(w => [w.mem, w.memArm]).map(mem => ({
          mem, update: mem.update, prev: mem._prev, cur: mem._cur.slice(),
          pos: mem.geometry.attributes.position.array.slice(),
        }));
        try {
          d.repose(0);
          const noLag = intersect();
          for (const { mem, update } of saved) {
            mem.update = function (ribs, o) { return update.call(this, ribs, { ...o, sag: 0, ripple: 0, scallop: 0 }, 0); };
          }
          d.repose(0);
          diagnostic = { noLag, flat: intersect() };
        } finally {
          for (const { mem, update, prev, cur, pos } of saved) {
            mem.update = update;
            mem._prev = prev;
            mem._cur.set(cur);
            mem.geometry.attributes.position.array.set(pos);
            mem.geometry.attributes.position.needsUpdate = true;
            mem.geometry.computeVertexNormals();
            mem.geometry.computeBoundingSphere();
          }
        }
      }
      window.__view('three', 14);
      return { name, fold: d.controls.wingFold, intersections, geometry, diagnostic };
    }, { name, dt });
    rows.push(row);
    console.log(JSON.stringify(row));
    if (!sweep || ['approach', 'rest', 'takeoff-start', 'sweep-17', 'sweep-29', 'sweep-88'].includes(name)
      || row.intersections.some(n => n.count > 0)) await page.screenshot({ path: `${out}/${name}.png` });
  }
  writeFileSync(`${out}/results.json`, JSON.stringify(rows, null, 2));
  assert(rows.every(r => r.intersections.every(n => n.count === 0)), 'fan and arm webs must not pierce each other');
  assert(rows.every(r => r.geometry.flat().every(g => g.minDomain > -1e-6 && g.area > .01
    && g.vertices > 200 && g.faces > 400)), 'both complete actual sheets retain their material domains and area');
  assert([0, 1].every(p => rows.some(r => r.geometry.every(w => w[p].maxBow > .005 && w[p].maxLag > 1e-7))),
    'both sheets retain actual billow and dynamic lag');
} finally { await browser.close(); }
