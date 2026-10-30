/**
 * Verifies T2.1 Pitch-Invert (I key toggle, HUD toast, ?invert=1 URL param,
 * held-key immediate pitch flip, repeat guard, Atlas lock) and T2.2 V-key
 * Coastal Slice trigger + final celebratory roar.
 */
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import puppeteer from 'puppeteer-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const baseUrl = process.argv[2] ?? 'http://127.0.0.1:5175';
const outDir = resolve(process.argv[3] ?? 'shots/invert');
mkdirSync(outDir, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--enable-gpu', '--use-angle=metal', '--no-first-run', '--window-size=1600,900'],
});

const results = [];
const check = (name, ok, data) => {
  results.push({ name, ok, data });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${JSON.stringify(data)}`);
};

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto(`${baseUrl}/?q=high`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction('window.__ready === true', { timeout: 120000 });
  await page.evaluate(() => window.__setTime(6.45));
  await page.evaluate(() => window.__pause(true));
  await new Promise((r) => setTimeout(r, 850));

  await page.screenshot({ path: `${outDir}/02-hud-after-default.png` });

  // 1. Default state: invertPitch === false, W dives (pitch = -1), S climbs (pitch = +1)
  const defState = await page.evaluate(() => ({
    invertPitch: window.__world.input.state.invertPitch,
    hint: document.getElementById('pitch-keys')?.textContent?.trim(),
  }));
  check('default invertPitch false & HUD hint', defState.invertPitch === false && defState.hint === 'W dive S climb', defState);

  await page.keyboard.down('KeyW');
  const wDef = await page.evaluate(() => ({ ...window.__world.input.state }));
  await page.keyboard.up('KeyW');
  await page.keyboard.down('KeyS');
  const sDef = await page.evaluate(() => ({ ...window.__world.input.state }));
  await page.keyboard.up('KeyS');
  check('default W dives (-1) and S climbs (+1)', wDef.pitch === -1 && sDef.pitch === 1, { wPitch: wDef.pitch, sPitch: sDef.pitch });

  // 2. Trusted I key toggle while W is held flips pitch immediately and shows HUD toast
  await page.keyboard.down('KeyW');
  await page.keyboard.press('KeyI');
  const afterI1 = await page.evaluate(() => {
    window.__three.renderer.render(window.__three.scene, window.__three.camera);
    return {
      invertPitch: window.__world.input.state.invertPitch,
      pitchWhileWHeld: window.__world.input.state.pitch,
      toast: document.getElementById('toast')?.textContent,
      hint: document.getElementById('pitch-keys')?.textContent?.trim(),
    };
  });
  await new Promise((r) => setTimeout(r, 380));
  await page.screenshot({ path: `${outDir}/03-hud-invert-toast.png` });
  await page.keyboard.up('KeyW');
  check(
    'trusted I key enables invertPitch, flips held W to +1, and shows toast',
    afterI1.invertPitch === true &&
      afterI1.pitchWhileWHeld === 1 &&
      afterI1.toast === 'Pitch: W climb / S dive' &&
      afterI1.hint === 'W climb S dive',
    afterI1
  );

  // 3. Key-repeat on I does not re-toggle
  const afterRepeat = await page.evaluate(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'i', repeat: true, bubbles: true }));
    return window.__world.input.state.invertPitch;
  });
  check('repeat I keydown ignored', afterRepeat === true, { afterRepeat });

  // 4. Flight simulation with invertPitch === true: W climbs, S dives
  const flightInvert = await page.evaluate(() => {
    const f = window.__dragon.instance.flight;
    window.__teleport(60, 130, 700, Math.PI);
    f.pitch = 0; f.roll = 0; f.manualClimb = 0;
    const alt0 = f.position.y;
    window.__key('w', true);
    window.__setTime(window.__setTime(0) + 3.0);
    const altAfterW = f.position.y;
    window.__key('w', false);
    window.__teleport(60, 130, 700, Math.PI);
    f.pitch = 0; f.roll = 0; f.manualClimb = 0;
    window.__key('s', true);
    window.__setTime(window.__setTime(0) + 3.0);
    const altAfterS = f.position.y;
    window.__key('s', false);
    return { alt0: +alt0.toFixed(2), altAfterW: +altAfterW.toFixed(2), altAfterS: +altAfterS.toFixed(2) };
  });
  check(
    'inverted flight W climbs and S dives',
    flightInvert.altAfterW > flightInvert.alt0 + 8 && flightInvert.altAfterS < flightInvert.alt0 - 8,
    flightInvert
  );

  // 5. Second trusted I key press restores default W dive / S climb and toast
  await page.keyboard.press('KeyI');
  const afterI2 = await page.evaluate(() => {
    window.__three.renderer.render(window.__three.scene, window.__three.camera);
    return {
      invertPitch: window.__world.input.state.invertPitch,
      toast: document.getElementById('toast')?.textContent,
      hint: document.getElementById('pitch-keys')?.textContent?.trim(),
    };
  });
  await new Promise((r) => setTimeout(r, 380));
  await page.screenshot({ path: `${outDir}/04-hud-revert-toast.png` });
  check(
    'second I key restores default W dive / S climb',
    afterI2.invertPitch === false &&
      afterI2.toast === 'Pitch: W dive / S climb' &&
      afterI2.hint === 'W dive S climb',
    afterI2
  );

  // 6. Atlas open blocks both I and V keys
  await page.keyboard.press('KeyM');
  await page.keyboard.press('KeyI');
  await page.keyboard.press('KeyV');
  const atlasGuard = await page.evaluate(() => ({
    atlasOpen: window.__world.hud.atlasOpen,
    invertPitch: window.__world.input.state.invertPitch,
    tourActive: window.__world.tour.active,
  }));
  await page.keyboard.press('Escape');
  check(
    'atlasOpen blocks I and V hotkeys',
    atlasGuard.atlasOpen === true && atlasGuard.invertPitch === false && atlasGuard.tourActive === false,
    atlasGuard
  );

  // 7. V key starts and stops coastal slice tour, and final leg / completion triggers roar
  await page.keyboard.press('KeyV');
  const vStart = await page.evaluate(() => {
    window.__world.hud.update(0.6, window.__dragon.state.position, window.__dragon.state.heading);
    window.__three.renderer.render(window.__three.scene, window.__three.camera);
    return {
      active: window.__world.tour.active,
      coastal: window.__world.tour.state.coastal,
      label: window.__world.tour.label,
      modeText: document.getElementById('mode')?.textContent,
      camMode: window.__three.camRig.mode,
      toast: document.getElementById('toast')?.textContent,
    };
  });
  await new Promise((r) => setTimeout(r, 380));
  await page.screenshot({ path: `${outDir}/06-hud-coastal-v-key.png` });
  check(
    'V key starts coastal slice tour in cinematic mode',
    vStart.active === true &&
      vStart.coastal === true &&
      vStart.label === 'coast 1/9' &&
      vStart.modeText === 'coast 1/9' &&
      vStart.camMode === 'cinematic' &&
      vStart.toast === 'Southern Surf · 1/9',
    vStart
  );

  const coastalFinish = await page.evaluate(() => {
    window.__setTime(window.__setTime(0) + 180.05);
    return {
      active: window.__world.tour.active,
      roared: window.__world.tour.state.roared,
      roarActive: window.__dragon.instance.flight.roaring || window.__world.actions.state.roaring !== undefined,
    };
  });
  check('coastal slice auto-completes at 180s with celebratory roar', !coastalFinish.active && coastalFinish.roared, coastalFinish);

  // 8. URL ?invert=1 initializes invertPitch === true on boot
  await page.goto(`${baseUrl}/?q=high&invert=1`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction('window.__ready === true', { timeout: 120000 });
  await page.evaluate(() => window.__setTime(6.45));
  await page.evaluate(() => window.__pause(true));
  await new Promise((r) => setTimeout(r, 850));
  await page.screenshot({ path: `${outDir}/05-hud-url-invert.png` });

  await page.keyboard.down('KeyW');
  const urlInvert = await page.evaluate(() => ({
    invertPitch: window.__world.input.state.invertPitch,
    wPitch: window.__world.input.state.pitch,
    hint: document.getElementById('pitch-keys')?.textContent?.trim(),
  }));
  await page.keyboard.up('KeyW');
  check(
    'URL ?invert=1 boots with invertPitch true and W climbs (+1)',
    urlInvert.invertPitch === true && urlInvert.wPitch === 1 && urlInvert.hint === 'W climb S dive',
    urlInvert
  );

  check('zero page errors', errors.length === 0, errors);
  writeFileSync(`${outDir}/inverttest-results.json`, JSON.stringify(results, null, 2));
  assert(results.every((r) => r.ok), 'inverttest failed');
} finally {
  await browser.close();
}
