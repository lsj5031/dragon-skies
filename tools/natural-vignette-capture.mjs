import puppeteer from 'puppeteer-core';
import { mkdirSync, writeFileSync, appendFileSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const mode = process.argv[3] ?? 'baseline';
const origin = process.env.ORIGIN ?? 'http://127.0.0.1:5253';
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
const timer = setTimeout(() => { void browser.close(); }, 480000);
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`${origin}/?q=high`);
  await page.waitForFunction('window.__ready', { timeout: 90000 });
  // RAF is frozen before initialization. Use this actual fresh document instead
  // of overlapping its disposal with a second scene's five-second asset load.
  // Loaded coast, exact context/state matching and all deadlines remain gates.
  const originalContext = await page.evaluate(async () => {
    await __world.collision.assetsReady;
    if (__world.map.coast.state.status !== 'loaded')
      throw Error(`Original coast unavailable: ${JSON.stringify(__world.map.coast.state)}`);
    const instances = [];
    __world.map.group.traverse(o => {
      if (o.isInstancedMesh && ['forest', 'outcrops', 'csmForestBatch'].includes(o.name))
        instances.push({ name: o.name, count: o.count, matrix: Array.from(o.instanceMatrix.array),
          colors: o.instanceColor ? Array.from(o.instanceColor.array) : null });
    });
    return { coast: __world.map.coast.state, instances };
  });
  const originalContextSHA256 = createHash('sha256').update(JSON.stringify(originalContext)).digest('hex');
  await page.evaluate(async mode => {
    __pause(true);
    await __world.collision.assetsReady;
    await window.__renderingReadyPromise;
    let trial;
    if (mode !== 'baseline') {
      const { createNaturalVignette } = await import(mode === 'before' ?
        '/src/world/natural-vignette-before.js' : '/src/world/natural-vignette.js');
      const group = createNaturalVignette({ heightAt: __world.map.heightAt, terrain: __world.map.terrain });
      __world.map.group.add(group);
      trial = await group.userData.ready;
    }
    if (trial && trial.status !== 'loaded') throw Error(`Vignette unavailable: ${JSON.stringify(trial)}`);
    __setTime(4.5);
    __teleport(22, __ground(22, 610) + 8, 610, Math.PI);
  }, mode);
  const captures = [];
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
        camera: [__three.camera.position.toArray(), __three.camera.quaternion.toArray(), __three.camera.fov],
        trial: __world.map.group.getObjectByName('natural-vignette')?.userData.state };
    }, { name, position, target });
    await page.screenshot({ path: resolve(out, `${mode}-${name}.png`) });
    const framing = await page.evaluate(() => {
      const { THREE, camera } = __three;
      const v = new THREE.Vector3(), min = [Infinity, Infinity], max = [-Infinity, -Infinity];
      __dragon.instance.group.traverseVisible(o => {
        if (!o.isMesh || !o.geometry?.attributes.position) return;
        const p = o.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).project(camera);
          min[0] = Math.min(min[0], v.x); min[1] = Math.min(min[1], v.y);
          max[0] = Math.max(max[0], v.x); max[1] = Math.max(max[1], v.y);
        }
      });
      return { ndcMin: min, ndcMax: max };
    });
    captures.push({ name, state, framing });
    writeFileSync(resolve(out, `${mode}-captures.json`), JSON.stringify({ captures, errors, originalContextSHA256 }, null, 2));
    appendFileSync(resolve(out, 'progress.jsonl'), JSON.stringify({ utc: new Date().toISOString(), stage: `${mode}-${name}` }) + '\n');
  }
  writeFileSync(resolve(out, `${mode}-captures.json`), JSON.stringify({ captures, errors, originalContextSHA256 }, null, 2));
  assert.deepEqual(errors, []);
  for (const capture of captures) {
    const { ndcMin: min, ndcMax: max } = capture.framing;
    assert(min[0] > -.95 && max[0] < .95 && min[1] > -.75 && max[1] < .85,
      `${capture.name}: complete dragon with frame and bottom-HUD margin`);
    assert(!(max[0] > .72 && max[1] > .52), `${capture.name}: no minimap overlap`);
  }
  if (mode === 'candidate') {
    const baseline = JSON.parse(readFileSync(resolve(out, 'before-captures.json')));
    assert.equal(originalContextSHA256, baseline.originalContextSHA256, 'exact original loaded coast and instance state');
    assert.equal(captures.length, baseline.captures.length);
    for (const [i, capture] of captures.entries()) {
      const { trial, ...state } = capture.state;
      assert.equal(trial.status, 'loaded');
      assert.equal(capture.name, baseline.captures[i].name);
      const { trial: oldTrial, ...oldState } = baseline.captures[i].state;
      assert.deepEqual(state, oldState, `${capture.name}: exact original camera/time/dragon/control state`);
      const { groundPolicy, ...candidateTrial } = trial;
      const { groundTileMeters, groundPatch, ...beforeTrial } = oldTrial;
      assert.equal(groundPolicy, 'unchanged original continuous terrain');
      assert(!('groundPatch' in trial) && !('groundTileMeters' in trial));
      assert.deepEqual(candidateTrial, beforeTrial,
        `${capture.name}: unchanged trees, rock placements and registered solids`);
    }
    const hashes = [];
    for (const capture of captures) for (const variant of ['before', 'candidate']) {
      const path = resolve(out, `${variant}-${capture.name}.png`), bytes = readFileSync(path);
      assert.equal(bytes.readUInt32BE(16), 1600);
      assert.equal(bytes.readUInt32BE(20), 900);
      hashes.push({ variant, name: capture.name, path, sha256: createHash('sha256').update(bytes).digest('hex') });
    }
    writeFileSync(resolve(out, 'matched-captures.json'), JSON.stringify({ status: 'PASS', pairs: captures.length, hashes }, null, 2));
  }
  console.log(JSON.stringify({ mode, errors, trial: captures[0].state.trial }));
} finally { clearTimeout(timer); await browser.close(); }
