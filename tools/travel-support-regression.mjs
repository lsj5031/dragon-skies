/** Actual game: natural E landing, ordinary E takeoff, then atlas travel. */
import puppeteer from 'puppeteer-core';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const sources = ['src/dragon/dragon.js', 'src/dragon/flight.js',
  'src/dragon/anatomy.js', 'src/dragon/actions.js', 'src/main.js',
  'src/world/collision.js', 'tools/travel-support-regression.mjs'];
const report = { sources: Object.fromEntries(sources.map(path =>
  [path, hash(new URL(`../${path}`, import.meta.url))])),
checks: [], captures: [], errors: [], warnings: [], externalRequests: [],
provenance: 'Unmodified actual WebGL game on 5198; headless Chrome Metal, 1280x760. RAF disabled for deterministic fixed-step sampling only. Real E and atlas button input. No hidden objects or source interception. Not aesthetic acceptance or a frame-rate measurement.' };
const check = (name, passed, data) => report.checks.push({ name, passed, data });
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'],
  protocolTimeout: 90000,
});
const watchdog = setTimeout(() => {
  report.failure = 'Eight-minute watchdog expired';
  writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 2));
  browser.process()?.kill('SIGTERM');
}, 480000);
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 760, deviceScaleFactor: 1 });
  page.on('pageerror', e => report.errors.push(e.message));
  page.on('console', m => { if (['error', 'warn'].includes(m.type())) report.warnings.push(m.text()); });
  page.on('request', r => {
    if (/^https?:/.test(r.url()) && new URL(r.url()).hostname !== '127.0.0.1')
      report.externalRequests.push(r.url());
  });
  await page.evaluateOnNewDocument(() => {
    window.travelNativeRaf = window.requestAnimationFrame;
    window.requestAnimationFrame = () => 0;
  });
  await page.goto('http://127.0.0.1:5198/?q=high', { waitUntil: 'networkidle0', timeout: 90000 });
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  await page.evaluate(async () => {
    __pause(true);
    await __world.collision.assetsReady;
    await window.__renderingReadyPromise;
    __setTime(1);
    // Independent review's real terrain landing site; do not force perched.
    __teleport(369.1954142252604, 30.94647661844889, -153.54023234049478, 0);
    const f = __dragon.instance.flight;
    f.speed = 34; f.turnRate = 0; f.roll = 0; f.pitch = 0; f.manualBlend = 1;
  });
  const step = seconds => page.evaluate(seconds => __setTime(__setTime(0) + seconds), seconds);
  const state = () => page.evaluate(() => {
    const d = __dragon.instance, f = d.flight;
    return { time: __setTime(0), perched: f.perched, blend: d._supportBlend,
      position: f.position.toArray(), controls: { ...f.controls },
      joints: d.rig.j.legs.map(l => l.joints.map(p => p.toArray())) };
  });
  const capture = async name => {
    await page.evaluate(() => __view('side', 8, 50, false));
    const path = `${out}/${name}.png`;
    await page.screenshot({ path });
    report.captures.push({ name, path, sha256: hash(path), state: await state() });
  };
  await page.keyboard.press('e');
  await step(6);
  const beforeTakeoff = await state();
  check('E naturally lands with settled support', beforeTakeoff.perched && beforeTakeoff.blend > .99, beforeTakeoff);
  await capture('01-before-takeoff');
  await page.keyboard.press('e');
  await page.evaluate(() => __dragon.instance.repose(0));
  const takeoffZero = await state();
  const maxDelta = (a, b) => Math.max(...a.flat(2).map((v, i) => Math.abs(v - b.flat(2)[i])));
  check('ordinary takeoff dt0 preserves support history and root',
    !takeoffZero.perched && takeoffZero.blend === beforeTakeoff.blend &&
    maxDelta(takeoffZero.joints, beforeTakeoff.joints) < .1 &&
    maxDelta([takeoffZero.position], [beforeTakeoff.position]) === 0,
    { ...takeoffZero, maxJointComponentDelta: maxDelta(takeoffZero.joints, beforeTakeoff.joints) });
  await step(1 / 120);
  const firstStep = await state();
  check('ordinary takeoff first step decays, never resets support',
    Math.abs(firstStep.blend - beforeTakeoff.blend * Math.exp(-8 / 120)) < 1e-10 &&
    maxDelta(firstStep.joints, beforeTakeoff.joints) < .15,
    { blend: firstStep.blend, maxJointComponentDelta: maxDelta(firstStep.joints, beforeTakeoff.joints) });
  await step(1);
  const released = await state();
  check('ordinary takeoff releases support smoothly', released.blend < .001, released.blend);
  await capture('02-after-takeoff');
  // Return to the same natural landing recipe, without touching support history.
  await page.evaluate(() => {
    __teleport(369.1954142252604, 30.94647661844889, -153.54023234049478, 0);
    const f = __dragon.instance.flight;
    f.speed = 34; f.turnRate = 0; f.roll = 0; f.pitch = 0; f.manualBlend = 1;
  });
  await page.keyboard.press('e');
  await step(6);
  const beforeTravel = await state();
  check('second natural landing settles before travel',
    beforeTravel.perched && beforeTravel.blend > .99, beforeTravel);
  await capture('03-before-travel');
  // Allow the atlas's one-off raster callback. The game's RAF chain was
  // never scheduled, and __pause(true) still protects the simulation clock.
  await page.evaluate(() => { window.requestAnimationFrame = window.travelNativeRaf; });
  await page.click('#open-atlas');
  await page.waitForFunction('window.__world.hud.atlasReady', { polling: 100 });
  await page.click('#atlas-destinations button[data-place="scarlet"]');
  // Wait only for the real UI fade, never advance the arrival pose for a shot.
  await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('#atlas')).opacity) < .01,
    { polling: 50 });
  await capture('04-on-arrival');
  const compareFresh = () => page.evaluate(() => {
    const d = __dragon.instance, f = d.flight;
    // A genuinely fresh airborne Dragon, never added to the scene. Compare
    // both exact rig joints and every rendered leg-tube position, not a
    // surface vertex against an unrelated paw center.
    const fresh = new d.constructor({ lod: d.lod, scale: f.scale,
      start: f.position, heading: f.heading, ground: f.ground, collision: f.collision });
    Object.assign(fresh.flight.controls, f.controls);
    fresh.flight.t = f.t;
    fresh.flight.quaternion.copy(f.quaternion);
    fresh.flight._snapshot();
    fresh.repose(0);
    const distances = d.rig.j.legs.map((l, i) =>
      l.joints.map((p, k) => p.distanceTo(fresh.rig.j.legs[i].joints[k])));
    const lengths = d.rig.j.legs.map(l => l.joints.slice(1).map((p, i) => p.distanceTo(l.joints[i])));
    const meshDeltas = d.legs.map((l, i) => {
      const a = l.tube.geometry.attributes.position.array;
      const b = fresh.legs[i].tube.geometry.attributes.position.array;
      return Math.max(...a.map((v, k) => Math.abs(v - b[k])));
    });
    const result = { time: __setTime(0), perched: f.perched, blend: d._supportBlend,
      atlasOpen: __world.hud.atlasOpen, position: f.position.toArray(),
      frontLegTuck: f.controls.frontLegTuck, hindLegTuck: f.controls.hindLegTuck,
      jointDistances: distances, maxJointDistance: Math.max(...distances.flat()),
      maxRenderedLegComponentDelta: Math.max(...meshDeltas), lengths };
    fresh.group.traverse(o => o.geometry?.dispose());
    return result;
  });
  report.arrival = await compareFresh();
  check('Scarlet UI arrives airborne at landmark', !report.arrival.perched &&
    !report.arrival.atlasOpen && Math.hypot(report.arrival.position[0] + 128, report.arrival.position[2] + 322) < .01,
    report.arrival.position);
  check('arrival immediately matches fresh airborne rig and rendered legs',
    report.arrival.maxJointDistance < 1e-9 && report.arrival.maxRenderedLegComponentDelta < 1e-6 &&
    report.arrival.blend === 0, report.arrival);
  check('arrival preserves all original limb lengths', report.arrival.lengths.every((lengths, i) =>
    lengths.every((length, k) => Math.abs(length - (i < 2 ? [.3, .27, .18] : [.48, .44, .25])[k]) < 1e-9)),
  report.arrival.lengths);
  await page.evaluate(() => __dragon.instance.repose(0));
  const repeated = await compareFresh();
  check('repeated dt0 repose stays airborne', repeated.maxJointDistance < 1e-9, repeated);
  await step(1);
  await capture('05-after-one-second');
  report.after = await compareFresh();
  check('after one second still matches fresh airborne pose',
    report.after.maxJointDistance < 1e-9 && report.after.maxRenderedLegComponentDelta < 1e-6, report.after);
  check('no page errors or external HTTP requests', !report.errors.length && !report.externalRequests.length);
} catch (e) {
  report.failure = e.stack;
} finally {
  clearTimeout(watchdog);
  report.passed = !report.failure && report.checks.every(c => c.passed);
  writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ passed: report.passed, checks: report.checks.map(({ name, passed }) => ({ name, passed })),
    arrival: report.arrival, after: report.after, failure: report.failure }));
  const closeTimer = setTimeout(() => browser.process()?.kill('SIGTERM'), 15000);
  await browser.close();
  clearTimeout(closeTimer);
  if (!report.passed) process.exitCode = 1;
}
