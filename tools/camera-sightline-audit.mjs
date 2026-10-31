/** Diagnostic only: bounded sightline survey at the unchanged original pose. */
import puppeteer from 'puppeteer-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const out = resolve(process.argv[2]); mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'],
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  await page.setRequestInterception(true);
  page.on('request', async req => {
    const path = new URL(req.url()).pathname;
    if (path === '/@vite/client') return req.respond({ status: 200, contentType: 'application/javascript',
      body: 'export const createHotContext = () => undefined;' });
    return req.continue();
  });
  await page.goto(`http://127.0.0.1:${process.env.PORT || '5225'}/?q=high`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 120000 });
  await page.evaluate(() => {
    __pause(true); __key('h'); __setTime(11); __teleport(120, 70, 400, Math.PI); __key('e');
    for (const dt of [1.5, 4, 14.5, 2]) __setTime(__setTime(0) + dt);
    __key('e');
    for (const dt of [.15, .35, .7, .8]) __setTime(__setTime(0) + dt);
  });
  const report = await page.evaluate(async () => {
    const { fitCamera } = await import('/src/camera.js');
    const { THREE: T, camera } = __three, d = __dragon.instance, f = d.flight;
    d.group.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(d.group, true), center = box.getCenter(new T.Vector3());
    const corners = [], surface = [], crown = [];
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y])
      for (const z of [box.min.z, box.max.z]) corners.push(new T.Vector3(x,y,z));
    d.group.traverseVisible(o => {
      const a = o.isMesh && o.geometry?.attributes.position; if (!a) return;
      const stride = o.name.startsWith('membrane') ? 23 : ['horns','crest'].includes(o.name) ? 20 : 0;
      if (!stride) return;
      for (let i=0;i<a.count;i+=stride) {
        const point = new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);
        (o.name.startsWith('membrane') ? surface : crown).push(point);
      }
    });
    const world = [__world.map.group, __world.marks.group, __world.rocks.mesh].filter(Boolean);
    const ray = new T.Raycaster(), probe = camera.clone(), rows = [];
    const horizontal = new T.Vector3(-3.9,0,-(9+f.speed*.28))
      .applyAxisAngle(new T.Vector3(0,1,0),f.heading).normalize();
    const count = points => points.filter(p => {
      ray.set(probe.position,p.clone().sub(probe.position).normalize());
      ray.far = p.distanceTo(probe.position)-.02; return ray.intersectObjects(world,true).length;
    }).length;
    for (const radius of [Math.hypot(3.9,9+f.speed*.28),camera.position.distanceTo(f.position)]) {
      for (const angle of [-1.95,-1.3,-.65,0,.65,1.3,1.95]) for (const height of [.18,.45]) {
        probe.position.copy(f.position).add(horizontal.clone().applyAxisAngle(new T.Vector3(0,1,0),angle)
          .add(new T.Vector3(0,height,0)).normalize().multiplyScalar(radius));
        fitCamera(probe,center,f.position,corners,0);
        const clipped=probe.position.clone(); __world.collision.clipCamera(f.position,clipped);
        rows.push({radius,angle,height,position:probe.position.toArray(),
          lensCorrection:clipped.distanceTo(probe.position),crown:count(crown),wing:count(surface)});
      }
    }
    return { time:__setTime(0),position:f.position.toArray(),heading:f.heading,
      actualCamera:camera.position.toArray(),samples:surface.length,rows,
      planner:window.__plannerAudit?.filter(r=>r.time>32) };
  });
  writeFileSync(`${out}/audit.json`,JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));
} finally { await browser.close(); }
