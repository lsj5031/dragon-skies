/** Matched art-pass views and ordered live motion. URL OUT, no hidden parts. */
import puppeteer from 'puppeteer-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const url = process.argv[2] ?? 'http://127.0.0.1:5175/?q=high';
const out = resolve(process.argv[3] ?? 'shots/artpass');
mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--no-first-run'],
});
const rows = [];
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 700, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { timeout: 120000 });
  const ev = (fn, ...args) => page.evaluate(fn, ...args);
  await ev(() => window.__pause(true));
  const step = dt => ev(dt => window.__setTime(window.__setTime(0) + dt), dt);
  const key = (k, down = true) => ev((k, down) => window.__key(k, down), k, down);
  const shot = async name => {
    rows.push(await ev(name => {
      const f = window.__dragon.instance.flight;
      const d = window.__dragon.instance, T = window.__three.THREE;
      d.group.updateMatrixWorld(true);
      const body = d.bodyTube.geometry.attributes, skull = d.headGroup.children[0].geometry.attributes;
      const p = new T.Vector3(), q = new T.Vector3(), n = new T.Vector3(), c = new T.Vector3();
      const invHead = d.headGroup.getWorldQuaternion(new T.Quaternion()).invert();
      let gap = 0, normalDot = 1, colorGap = 0;
      for (let s = 0; s < d.bodyTube.sides; s++) {
        const at = (d.bodyTube.rings - 1) * d.bodyTube.sides + s;
        p.fromBufferAttribute(body.position, at).applyMatrix4(d.bodyMesh.matrixWorld);
        d.headGroup.worldToLocal(p);
        let nearest = 0, distance = Infinity;
        for (let k = 0; k < skull.position.count; k++) {
          const delta = q.fromBufferAttribute(skull.position, k).distanceToSquared(p);
          if (delta < distance) { distance = delta; nearest = k; }
        }
        gap = Math.max(gap, Math.sqrt(distance) * d.headGroup.scale.x);
        n.fromBufferAttribute(body.normal, at).applyQuaternion(d.group.quaternion).applyQuaternion(invHead);
        normalDot = Math.min(normalDot, n.dot(q.fromBufferAttribute(skull.normal, nearest)));
        c.fromBufferAttribute(body.color, at);
        colorGap = Math.max(colorGap, c.distanceTo(q.fromBufferAttribute(skull.color, nearest)));
      }
      window.__three.renderer.render(window.__three.scene, window.__three.camera);
      return { name, time: window.__setTime(0), position: f.position.toArray(),
        neck: { gap, normalDot, colorGap },
        cameraDistance: window.__three.camera.position.distanceTo(f.position),
        ndc: f.position.clone().project(window.__three.camera).toArray(),
        heading: f.heading, perched: f.perched, fold: f.controls.wingFold };
    }, name));
    await page.screenshot({ path: `${out}/${name}.png` });
  };
  await key('h');
  for (const t of [3, 7, 11]) {
    await ev(t => window.__setTime(t), t);
    await shot(`head-${t}`);
    if (t === 7) {
      await ev(() => {
        const { THREE: T } = window.__three, d = window.__dragon.instance;
        d.group.updateMatrixWorld(true);
        const cam = d.headGroup.localToWorld(new T.Vector3(-1.4, 0.65, -1.35));
        const look = d.headGroup.localToWorld(new T.Vector3(0, 0, -0.10));
        window.__cam(cam.toArray(), look.toArray());
      });
      await shot('rear-neck');
      await ev(() => { window.__three.camRig.mode = 'head'; });
    }
  }
  await ev(() => window.__teleport(120, 70, 400, Math.PI));
  await key('e');
  for (const [dt, name] of [[1.5, 'approach-1'], [4, 'approach-2'], [14.5, 'perch-chase']]) {
    await step(dt); await shot(name);
  }
  for (const [view, dist] of [['top', 14], ['side', 14], ['three', 14]]) {
    await ev((v, d) => window.__view(v, d), view, dist); await shot(`perch-${view}`);
  }
  await key('e');
  for (const [dt, name] of [[0.15, 'takeoff-1'], [0.35, 'takeoff-2'], [0.7, 'takeoff-3']]) {
    await step(dt); await ev(() => window.__view('three', 17)); await shot(name);
  }
  await ev(() => window.__teleport(60, 145, 820, Math.PI));
  await key('a');
  for (let i = 0; i < 3; i++) { await step(0.8); await shot(`bank-${i}`); }
  await key('a', false); await step(2.5);
  for (const heading of [Math.PI / 2, Math.PI]) {
    await ev(h => window.__teleport(120, 140, 350, h), heading);
    for (const action of ['f', 'r']) {
      await key(action);
      for (const [i, dt] of [[0, 0.15], [1, 0.2], [2, 0.3]]) {
        await step(dt); await ev(() => window.__view('side', 19));
        await shot(`${action}-${heading.toFixed(2)}-${i}`);
      }
      await key(action, false); await step(1.2);
    }
  }
  writeFileSync(`${out}/trace.json`, JSON.stringify({ rows, errors }, null, 2));
  const approach = rows.find(r => r.name === 'approach-2');
  assert(rows.every(r => r.neck.gap < 0.00001 && r.neck.normalDot > 0.999 && r.neck.colorGap < 0.00001),
    'moving neck and actual skull share boundary positions, normals and painted color');
  assert(approach.cameraDistance >= 21.9, 'landing lens stays outside the wing envelope');
  assert(approach.ndc.slice(0, 2).every(v => Math.abs(v) < 0.6), 'landing aim keeps the body framed');
  assert(rows.find(r => r.name === 'perch-chase').perched, 'capture reaches a real perch');
  const takeoff = rows.filter(r => r.name.startsWith('takeoff'));
  assert(takeoff.every((r, i) => !r.perched && (!i || r.fold < takeoff[i - 1].fold)),
    'ordered takeoff actually unfolds instead of swapping visibility');
  if (errors.length) throw new Error(errors.join('\n'));
  console.log(`Captured ${rows.length} real rendered frames, no page errors`);
} finally { await browser.close(); }
