import puppeteer from 'puppeteer-core';
import { mkdirSync, writeFileSync, appendFileSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const mode = process.argv[3] ?? 'baseline';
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
  await page.goto(`http://127.0.0.1:5249/?q=high${mode === 'candidate' ? '&sceneAsset=natural-vignette' : ''}`);
  await page.waitForFunction('window.__ready', { timeout: 90000 });
  await page.evaluate(async () => {
    __pause(true);
    await __world.collision.assetsReady;
    await window.__renderingReadyPromise;
    const trial = await __world.map.group.userData.naturalVignetteReady;
    if (trial && trial.status !== 'loaded') throw Error(`Vignette unavailable: ${JSON.stringify(trial)}`);
    __setTime(4.5);
    __teleport(22, __ground(22, 610) + 8, 610, Math.PI);
  });
  const captures = [];
  for (const [name, position, target] of [
    ['wide', [1, 27, 628], [24, 18, 588]],
    ['close', [12, 15, 615], [26, 17, 595]],
    ['orbit', [62, 27, 611], [24, 18, 588]],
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
    captures.push({ name, state });
    appendFileSync(resolve(out, 'progress.jsonl'), JSON.stringify({ utc: new Date().toISOString(), stage: `${mode}-${name}` }) + '\n');
  }
  writeFileSync(resolve(out, `${mode}-captures.json`), JSON.stringify({ captures, errors }, null, 2));
  assert.deepEqual(errors, []);
  if (mode === 'candidate') {
    const baseline = JSON.parse(readFileSync(resolve(out, 'baseline-captures.json')));
    assert.equal(captures.length, baseline.captures.length);
    for (const [i, capture] of captures.entries()) {
      const { trial, ...state } = capture.state;
      assert.equal(trial.status, 'loaded');
      assert.equal(capture.name, baseline.captures[i].name);
      assert.deepEqual(state, baseline.captures[i].state, `${capture.name}: exact original camera/time/dragon/control state`);
    }
    const hashes = [];
    for (const capture of captures) for (const variant of ['baseline', 'candidate']) {
      const path = resolve(out, `${variant}-${capture.name}.png`), bytes = readFileSync(path);
      assert.equal(bytes.readUInt32BE(16), 1600);
      assert.equal(bytes.readUInt32BE(20), 900);
      hashes.push({ variant, name: capture.name, path, sha256: createHash('sha256').update(bytes).digest('hex') });
    }
    writeFileSync(resolve(out, 'matched-captures.json'), JSON.stringify({ status: 'PASS', pairs: captures.length, hashes }, null, 2));
  }
  console.log(JSON.stringify({ mode, errors, trial: captures[0].state.trial }));
} finally { clearTimeout(timer); await browser.close(); }
