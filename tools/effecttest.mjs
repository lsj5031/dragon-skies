/** Real emitted velocities after twenty 120Hz simulation steps, then held/released breath. */
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal'] });
const rows = [];
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.goto('http://127.0.0.1:5175/?q=high');
  await page.waitForFunction('window.__ready');
  await page.evaluate(() => window.__pause(true));
  for (const heading of [Math.PI / 2, Math.PI]) {
    await page.evaluate(h => {
      window.__teleport(300, 100, 300, h);
      window.__view('side', 16);
      window.__key('f', true);
    }, heading);
    for (const [dt, name] of [[20 / 120, '20steps'], [.5, 'hold-067'], [1.333333, 'hold-200'], [0, 'release'], [.8, 'decay']]) {
      if (name === 'release') await page.evaluate(() => window.__key('f', false));
      const row = await page.evaluate(({ dt, name, heading }) => {
        window.__setTime(window.__setTime(0) + dt);
        const T = window.__three.THREE, d = window.__dragon.instance;
        d.group.updateMatrixWorld(true);
        const q = d.headGroup.getWorldQuaternion(new T.Quaternion());
        const forward = new T.Vector3(0, 0, 1).applyQuaternion(q);
        let particles;
        window.__three.scene.traverse(o => { if (o.geometry?.attributes.aVelocity) particles = o; });
        const attrs = particles.geometry.attributes, sum = new T.Vector3(), v = new T.Vector3();
        let alive = 0;
        for (let i = 0; i < attrs.aLife.count; i++) if (attrs.aLife.getX(i) > 0) {
          sum.add(v.fromBufferAttribute(attrs.aVelocity, i)); alive++;
        }
        // A parked camera loses the moving animal during the sustained hold.
        // Reframe only the camera at each evidence point, without changing pose.
        window.__view('side', 16);
        const ndc = d.flight.position.clone().project(window.__three.camera).toArray();
        return { name, heading, alive, meanVelocity: sum.divideScalar(alive || 1).toArray(),
          dot: alive ? sum.normalize().dot(forward) : null, headPitch: d.flight.controls.headPitch, ndc };
      }, { dt, name, heading });
      rows.push(row);
      console.log(JSON.stringify(row));
      await page.screenshot({ path: `${out}/${heading.toFixed(2)}-${name}.png` });
      if (name === '20steps') assert(row.alive > 10 && row.dot >= .95, 'mean live emission must follow actual world head forward after twenty steps');
      assert(Math.abs(row.headPitch) < .45, 'held breath cannot accumulate head rotation');
      assert(Math.abs(row.ndc[0]) < .9 && Math.abs(row.ndc[1]) < .9 && row.ndc[2] > 0 && row.ndc[2] < 1,
        'sustained/release evidence must keep the animal in frame');
      if (name === 'decay') assert.equal(row.alive, 0, 'released fire particles must expire');
    }
  }
} finally {
  writeFileSync(`${out}/results.json`, JSON.stringify(rows, null, 2));
  await browser.close();
}
