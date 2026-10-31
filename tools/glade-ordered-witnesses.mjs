/** Actual remaining ordered rays, no alternate camera or candidate search. */
import puppeteer from 'puppeteer-core';
import { writeFileSync } from 'node:fs';
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'] });
const report = { rows: [] };
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { window.requestAnimationFrame = () => 0; });
  await page.goto(`http://127.0.0.1:${process.env.PORT || 5234}/?q=high&glade=trial`);
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  await page.evaluate(async () => {
    await __world.collision.assetsReady;
    __pause(true); __key('h'); __setTime(11); __teleport(120,70,400,Math.PI); __key('e');
    for (const dt of [1.5,4,14.5,2]) __setTime(__setTime(0)+dt);
  });
  report.rest = await page.evaluate(() => {
    const {THREE:T,camera}=__three,forest=__world.map.group.getObjectByName('forest');
    const ray=new T.Raycaster(),m=new T.Matrix4();
    return {time:__setTime(0),pixels:[[.54,.95],[.83,.45]].map(([u,v])=>{
      ray.setFromCamera(new T.Vector2(u*2-1,1-v*2),camera);
      const hit=ray.intersectObject(forest)[0];
      if (!hit) return {u,v,hit:null};
      forest.getMatrixAt(hit.instanceId,m);
      return {u,v,id:hit.instanceId,point:hit.point.toArray(),matrix:m.toArray()};
    })};
  });
  await page.evaluate(() => {
    __key('e');for (const dt of [.15,.35,.7]) __setTime(__setTime(0)+dt);
  });
  const start = await page.evaluate(() => __setTime(0));
  for (const fraction of [.25,.5,.75,1]) {
    await page.evaluate(t => __setTime(t),start+.8*fraction);
    const row = await page.evaluate(() => {
      const { THREE:T,camera } = __three, d = __dragon.instance;
      const forest = __world.map.group.getObjectByName('forest');
      const world = [__world.map.group,__world.marks.group,__world.rocks.mesh];
      const ray = new T.Raycaster(),p = new T.Vector3(),m = new T.Matrix4(),hits = [];
      d.group.updateMatrixWorld(true);
      d.group.traverseVisible(o => {
        if (!o.isMesh || !o.name.startsWith('membrane')) return;
        const a = o.geometry.attributes.position;
        for (let i=0;i<a.count;i+=23) {
          p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);
          ray.set(camera.position,p.clone().sub(camera.position).normalize());
          ray.far = camera.position.distanceTo(p)-.02;
          const hit = ray.intersectObjects(world,true)[0];
          if (hit) hits.push({mesh:o.name,vertex:i,object:hit.object.name,id:hit.instanceId,
            point:hit.point.toArray(),target:p.toArray()});
        }
      });
      const trees = [...new Set(hits.filter(h=>h.object==='forest').map(h=>h.id))].map(id=>{
        forest.getMatrixAt(id,m); return {id,matrix:m.toArray()};
      });
      return {time:__setTime(0),camera:camera.position.toArray(),position:d.flight.position.toArray(),hits,trees,
        nearby:Array.from({length:forest.count},(_,id)=>{
          forest.getMatrixAt(id,m);return {id,position:new T.Vector3().setFromMatrixPosition(m).toArray()};
        }).filter(t=>Math.hypot(t.position[0]-130,t.position[2]-375)<45)};
    });
    report.rows.push({fraction,...row});
  }
} finally {
  writeFileSync(process.argv[2],JSON.stringify(report,null,2));
  await browser.close();
}
