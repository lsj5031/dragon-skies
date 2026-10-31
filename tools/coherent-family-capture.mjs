import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, appendFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';

const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
let last = Date.now();
const start = last, report = { captures: [], errors: [], renderer: 'headless SwiftShader' };
const save = stage => {
  last = Date.now();
  writeFileSync(resolve(out, 'captures.json'), JSON.stringify(report, null, 2));
  appendFileSync(resolve(out, 'progress.jsonl'), JSON.stringify({ utc: new Date().toISOString(), stage }) + '\n');
  if (process.env.EVIDENCE_ROOT) appendFileSync(resolve(process.env.EVIDENCE_ROOT, 'progress.jsonl'),
    JSON.stringify({ utc: new Date().toISOString(), stage }) + '\n');
};
const watchdog = setInterval(() => {
  if (Date.now() - last > 480000 || Date.now() - start > 1200000) void browser.close();
}, 1000);
try {
  save('started');
  for (const mode of ['natural28', 'family29']) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
    await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
    page.on('pageerror', e => report.errors.push(e.message));
    // Prime only browser HTTP/image decoding caches before constructing the
    // real world. The original five-second loader and loaded-state gate stay.
    await page.goto('http://127.0.0.1:5255/asset-trial-kit23/License.txt');
    await page.evaluate(async () => {
      const base = '/src/world/assets/namaqualand_boulder_02/';
      await Promise.all(['namaqualand_boulder_02_2k.gltf', 'namaqualand_boulder_02.bin',
        'textures/namaqualand_boulder_02_nor_gl_2k.jpg', 'textures/namaqualand_boulder_02_diff_2k.jpg',
        'textures/namaqualand_boulder_02_arm_2k.jpg'].map(async path => {
        const r = await fetch(base + path); const blob = await r.blob();
        if (path.endsWith('.jpg')) { const image = await createImageBitmap(blob); image.close(); }
      }));
    });
    await page.goto('http://127.0.0.1:5255/?q=high');
    await page.waitForFunction('window.__ready', { timeout: 90000 });
    const context = await page.evaluate(async () => {
      await __world.collision.assetsReady;
      const instances = [];
      __world.map.group.traverse(o => {
        if (o.isInstancedMesh) instances.push({ name: o.name, count: o.count,
          matrices: Array.from(o.instanceMatrix.array), colors: o.instanceColor ? Array.from(o.instanceColor.array) : null });
      });
      return { coast: __world.map.coast.state, instances };
    });
    const contextHash = createHash('sha256').update(JSON.stringify(context)).digest('hex');
    report[`${mode}OriginalContextSHA256`] = contextHash;
    if (mode === 'family29') assert.equal(contextHash, report.natural28OriginalContextSHA256, 'exact loaded original context');
    await page.evaluate(async mode => {
      __pause(true);
      await __world.collision.assetsReady;
      await window.__renderingReadyPromise;
      if (__world.map.coast.state.status !== 'loaded') throw Error(`Release coast unavailable: ${JSON.stringify(__world.map.coast.state)}`);
      if (mode === 'natural28') {
        const { createNaturalVignette } = await import('/src/world/natural-vignette.js');
        window.trial = createNaturalVignette({ heightAt: __world.map.heightAt, terrain: __world.map.terrain });
      } else {
        const { createCoherentFamily } = await import('/src/world/coherent-family.js');
        window.trial = createCoherentFamily({ terrain: __world.map.terrain });
      }
      __world.map.group.add(trial);
      await trial.userData.ready;
      if (trial.userData.state.status !== 'loaded') throw Error(JSON.stringify(trial.userData.state));
      __setTime(4.5);
      __teleport(22, __ground(22, 610) + 8, 610, Math.PI);
    }, mode);
    for (const [name, position, target] of [
      ['wide', [-10, 31, 650], [23, 20, 605]],
      ['close', [-3, 25, 637], [22, 20, 609]],
      ['orbit', [64, 31, 639], [22, 20, 605]],
      ...Array.from({ length: 12 }, (_, i) => [`flight-${i}`, [1, 44, 650], [24, 28, 599]]),
    ]) {
      const state = await page.evaluate(({ name, position, target }) => {
        if (name.startsWith('flight-')) {
          if (name === 'flight-0') __teleport(22, __ground(22, 614) + 30, 614, Math.PI);
          __key('shift', true); __pause(false); __advanceFrame(.1); __pause(true);
        }
        __cam(position, target);
        return { time: __setTime(0), dragon: __dragon.state.position.toArray(),
          quaternion: __dragon.instance.group.quaternion.toArray(),
          controls: { ...__dragon.instance.flight.controls },
          camera: [__three.camera.position.toArray(), __three.camera.quaternion.toArray(), __three.camera.fov] };
      }, { name, position, target });
      const path = resolve(out, `${mode}-${name}.png`);
      await page.screenshot({ path });
      const framing = await page.evaluate(() => {
        const { THREE, camera } = __three, v = new THREE.Vector3();
        const min = [Infinity, Infinity], max = [-Infinity, -Infinity];
        __dragon.instance.group.traverseVisible(o => {
          if (!o.isMesh || !o.geometry?.attributes.position) return;
          const p = o.geometry.attributes.position;
          for (let i = 0; i < p.count; i++) {
            v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).project(camera);
            min[0] = Math.min(min[0], v.x); min[1] = Math.min(min[1], v.y);
            max[0] = Math.max(max[0], v.x); max[1] = Math.max(max[1], v.y);
          }
        });
        return { min, max };
      });
      const { min, max } = framing;
      assert(min[0] > -.95 && max[0] < .95 && min[1] > -.75 && max[1] < .85, `${name}: complete dragon and HUD margin`);
      assert(!(max[0] > .72 && max[1] > .52), `${name}: no minimap overlap`);
      const bytes = readFileSync(path);
      assert.equal(bytes.readUInt32BE(16), 1600); assert.equal(bytes.readUInt32BE(20), 900);
      report.captures.push({ mode, name, state, framing, sha256: createHash('sha256').update(bytes).digest('hex') });
      save(`${mode}-${name}`);
    }
    report[mode] = await page.evaluate(() => trial.userData.state);
    if (mode === 'family29') {
      // Exercise the actual opt-in map integration separately from the
      // snapshot-controlled construction used for the matched comparison.
      await page.goto('http://127.0.0.1:5255/?q=high&sceneAsset=coherent-family');
      await page.waitForFunction('window.__ready', { timeout: 90000 });
      report.integration = await page.evaluate(async () => {
        await __world.map.group.userData.coherentFamilyReady;
        const g = __world.map.group.getObjectByName('coherent-family');
        return { status: g?.userData.state.status, visible: g?.visible };
      });
      assert.deepEqual(report.integration, { status: 'loaded', visible: true });
      save('actual-selector-integration');
    }
    await page.close();
  }
  for (let i = 0; i < 15; i++) assert.deepEqual(report.captures[i].state, report.captures[i + 15].state,
    `${report.captures[i].name}: exact camera/time/dragon/control match`);
  assert.deepEqual(report.errors, []);
  report.status = 'PASS';
  save('complete');
  console.log('PASS 15 matched 1600x900 actual-game pairs, including 12 ordered flight steps');
} catch (e) { report.status = 'FAIL'; report.error = e.stack; save('failed'); throw e; }
finally { clearInterval(watchdog); await browser.close(); }
