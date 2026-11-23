/** Focused quality regressions and identical before/after motion captures.
 * Run against an explicitly started candidate: node tools/qualitytest.mjs URL OUT [capture]
 * `capture` records observations without asserting the still-unfixed perch.
 */
import puppeteer from 'puppeteer-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const url = process.argv[2] ?? 'http://127.0.0.1:5175/?q=high';
const out = resolve(process.argv[3] ?? 'shots/quality');
const capture = process.argv[4] === 'capture';
mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: process.env.HEADED !== '1',
  args: ['--enable-gpu', '--use-angle=metal', '--no-first-run'],
});
const results = [];
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { timeout: 120000 });
  const ev = (fn, ...args) => page.evaluate(fn, ...args);
  await ev(() => window.__pause(true));
  const step = dt => ev(dt => window.__setTime(window.__setTime(0) + dt), dt);
  const key = (k, down = true) => ev((k, down) => window.__key(k, down), k, down);
  const shot = async name => {
    await ev(() => window.__three.renderer.render(window.__three.scene, window.__three.camera));
    await page.screenshot({ path: `${out}/${name}.png` });
  };
  const check = (name, ok, data) => {
    results.push({ name, ok, data });
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${JSON.stringify(data)}`);
  };
  const flight = () => ev(() => {
    const f = window.__dragon.instance.flight;
    return { held: f.input.held === Infinity ? 'Infinity' : f.input.held,
      manual: f.input.manual, blend: f.manualBlend, heading: f.heading,
      speed: f.speed, altitude: f.position.y, roll: f.roll, pitch: f.pitch };
  });
  await step(0.5);
  let f = await flight();
  check('startup autopilot', f.held === 'Infinity' && f.blend === 0, f);
  await key('a'); await step(1);
  f = await flight();
  check('press takes control', f.held === 0 && f.blend > 0.9, f);
  await key('a', false); await step(1);
  f = await flight();
  check('release holds neutral course', f.held > 0.99 && f.held < 1.02 && f.blend > 0.9, f);
  await key('d'); await step(1);
  f = await flight();
  check('regain resets grace', f.held === 0 && f.blend > 0.9, f);
  await key('d', false); await step(2.21);
  f = await flight();
  check('expiry returns autopilot', f.held > 2.2 && f.blend < 0.1, f);

  await key('m');
  const before = await ev(() => ({ mode: window.__three.camRig.mode, mood: window.__dragon.instance.flight.mode }));
  for (const k of ['e', 'f', 'r', 'g', 'c', 'h', 'n', 't', 'v', 'i', 'a', ' ']) { await key(k); await key(k, false); }
  const locked = await ev(() => {
    const w = window.__world, f = window.__dragon.instance.flight;
    return { atlas: w.hud.atlasOpen, landing: !!f.landing, firing: w.actions.state.firing,
      mode: window.__three.camRig.mode, manual: f.input.manual, burst: f.burst, tour: w.tour.active,
      invert: Boolean(f.input.invertPitch) };
  });
  check('atlas owns all flight/action input', locked.atlas && !locked.landing && !locked.firing &&
    !locked.manual && !locked.tour && !locked.invert && locked.mode === before.mode && locked.burst <= 0, locked);
  await key('escape');
  await ev(() => window.__teleport(120, 70, 400, Math.PI));
  await key('t'); await key('e');
  check('landing owns tour handoff', await ev(() => !window.__world.tour.active && !!window.__dragon.instance.flight.landing));
  await ev(() => { const f = window.__dragon.instance.flight; f.landing = null; });

  // Simultaneous first-step discovery and pickup, no next-frame dependency.
  const notices = await ev(() => {
    const w = window.__world, T = window.__three.THREE;
    for (let i = 0; i < 8; i++) w.hud.update(2, null, 0);
    const p = w.places[0];
    w.hud.checkDiscovery(new T.Vector3(p.x, 100, p.z), 1);
    const first = document.querySelector('#toast').textContent;
    const count = [...document.querySelectorAll('b')].find(b => b.textContent === 'Eggs')?.parentElement.textContent;
    w.hud.update(1.36, null, 0);
    return { first, second: document.querySelector('#toast').textContent, count, name: p.name };
  });
  check('simultaneous discovery queues egg immediately', notices.first === notices.name &&
    notices.second.includes('Egg found') && notices.count.includes('1/7'), notices);
  const travel = await ev(() => window.__world.places.map(place => {
    const f = window.__dragon.instance.flight;
    f.heading = 2.1;
    const pos = window.__travel(place);
    if (!pos) return { id: place.id, ok: false };
    const distance = Math.hypot(place.x - pos[0], place.z - pos[2]);
    let clearance = Infinity, unrelated = false;
    for (let j = 0; j <= 20; j++) {
      const x = pos[0] + Math.sin(f.heading) * j, z = pos[2] + Math.cos(f.heading) * j;
      clearance = Math.min(clearance, pos[1] - window.__ground(x, z));
      unrelated ||= window.__world.places.some(p => p.id !== place.id &&
        Math.hypot(x - p.x, z - p.z) < p.r);
    }
    const arrivalLimit = place.id === 'glacier' ? 80.01 : 60.01;
    return { id: place.id, ok: distance <= arrivalLimit && f.heading === 2.1 && clearance > 55 && !unrelated &&
      f.roll === 0 && f.pitch === 0 && !f.landing && !f.perched && f.input.held === 0,
      distance, clearance, unrelated };
  }));
  check('all direct arrivals clear terrain and unrelated footprints', travel.every(r => r.ok), travel);

  for (const h of [Math.PI / 2, Math.PI]) {
    await ev(h => window.__teleport(120, 140, 350, h), h);
    await key('f'); await key('r');
    for (let i = 0; i < 3; i++) {
      await step(0.15);
      await ev(() => window.__view('side', 19));
      await shot(`actions-${h.toFixed(2)}-${i}`);
    }
    const alignment = await ev(() => {
      const d = window.__dragon.instance, T = window.__three.THREE;
      d.group.updateMatrixWorld(true);
      const origin = d.headGroup.localToWorld(new T.Vector3(0, -0.03, 0.94));
      const forward = d.headGroup.getWorldDirection(new T.Vector3());
      const rings = window.__world.actions.group.children.filter(c => c.visible && c.isMesh && c.geometry.type === 'RingGeometry');
      return rings.map(r => r.position.clone().sub(origin).normalize().dot(forward));
    });
    check(`roar world direction ${h}`, alignment.length > 0 && alignment.every(dot => dot > 0.99), alignment);
    await key('f', false); await step(1);
  }
  // Reproduce sustained turns, framing and live motion rather than pose-only stills.
  await ev(() => { window.__teleport(60, 145, 820, Math.PI); window.__three.camRig.mode = 'cinematic'; });
  for (const k of ['a', 'd']) {
    // Independent level-cruise initial condition, not residual pitch from
    // teleporting out of an autopilot dive.
    await ev(() => {
      const f = window.__dragon.instance.flight;
      f.pitch = 0; f.roll = 0; f.turnRate = 0; f.manualClimb = 0;
    });
    const start = await flight();
    await key(k);
    for (let i = 0; i < 5; i++) {
      await step(1);
      await shot(`bank-${k}-${i}`);
      results.push({ name: `turn profile ${k} ${i + 1}s`, data: await flight() });
    }
    f = await flight();
    check(`sustained ${k} turn`, f.speed >= 13.5 && f.altitude >= start.altitude - 2.5, { start, end: f });
    await key(k, false);
  }
  await ev(() => window.__teleport(120, 70, 400, Math.PI));
  await key('e'); await step(1.5); await shot('approach');
  await step(18);
  await ev(() => { window.__three.camRig.mode = 'cinematic'; });
  await step(1);
  await shot('perch-chase');
  await ev(() => window.__view('three', 13)); await shot('perch-three');
  await ev(() => window.__view('top', 13)); await shot('perch-top');
  const perch = await ev(() => {
    const d = window.__dragon.instance;
    return { perched: d.flight.perched, tips: d.rig.j.wings.map((w, s) =>
      w.fingers.map(f => f[3].x * (s === 0 ? 1 : -1))) };
  });
  check('perched digits stay outboard', perch.perched && perch.tips.flat().every(x => x > 0.15), perch);
  await key('e'); await step(1); await ev(() => window.__view('three', 17)); await shot('takeoff');
  await ev(() => window.__view('face', 3.2)); await shot('head');
  await ev(() => window.__view('fhSide', 3.2)); await shot('head-side');
  await ev(() => window.__view('hero', 16)); await shot('hero');
  // B-08: WebAudio lifecycle & mute toggle via trusted U gesture.
  await ev(() => window.__pause(false));
  await new Promise(r => setTimeout(r, 40));
  await page.keyboard.press('KeyU');
  await step(0.1);
  const audioUnlocked = await ev(() => ({
    ...window.__audio,
    label: document.querySelector('#audio-state')?.textContent,
  }));
  await page.keyboard.press('KeyU');
  await step(0.1);
  const audioMuted = await ev(() => ({
    ...window.__audio,
    label: document.querySelector('#audio-state')?.textContent,
  }));
  await page.keyboard.press('KeyU');
  await step(0.1);
  const audioUnmuted = await ev(() => ({
    ...window.__audio,
    label: document.querySelector('#audio-state')?.textContent,
  }));
  check('webaudio unlock and U mute toggle',
    audioUnlocked.unlocked && !audioUnlocked.muted && audioUnlocked.masterGain === 0.32 &&
    audioUnlocked.sources === 8 && audioUnlocked.label === 'Sound on · U' &&
    audioMuted.muted && audioMuted.masterGain === 0 && audioMuted.label === 'Sound off · U' &&
    !audioUnmuted.muted && audioUnmuted.masterGain === 0.32 && audioUnmuted.label === 'Sound on · U',
    { audioUnlocked, audioMuted, audioUnmuted });
  await ev(() => {
    window.__pause(true);
    window.__teleport(120, 140, 350, Math.PI);
  });
  for (let i = 0; i < 24; i++) await step(0.05);
  await key('f', true);
  for (let i = 0; i < 8; i++) await step(0.05);
  const audioFire = await ev(() => ({ ...window.__audio }));
  await key('f', false);
  await key('r', true);
  await step(0.1);
  await key('r', false);
  for (let i = 0; i < 6; i++) await step(0.05);
  const audioActive = await ev(() => ({ ...window.__audio }));
  await ev(() => window.__pause(false));
  await new Promise(r => setTimeout(r, 60));
  await key('m', true);
  await key('m', false);
  await new Promise(r => setTimeout(r, 120));
  const audioAtlasSuspended = await ev(() => ({ ...window.__audio }));
  await key('escape', true);
  await key('escape', false);
  await new Promise(r => setTimeout(r, 120));
  const audioAtlasResumed = await ev(() => ({ ...window.__audio }));
  const audioDisposed = await ev(async () => {
    await window.__audio.dispose();
    return { ...window.__audio };
  });
  check('webaudio flap/wind/fire/roar synthesis, atlas suspend, and dispose',
    audioActive.flapCount >= 1 && audioActive.windGain > 0.01 &&
    audioFire.fireGain > 0.05 && audioActive.roarCount >= 1 &&
    audioAtlasSuspended.state === 'suspended' && audioAtlasSuspended.masterGain === 0 &&
    audioAtlasResumed.state === 'running' &&
    audioDisposed.sources === 0 && audioDisposed.masterGain === 0,
    { audioFire, audioActive, audioAtlasSuspended, audioAtlasResumed, audioDisposed });
  check('no page errors', errors.length === 0, errors);
  writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 2));
  if (!capture) assert(results.every(r => r.ok !== false), 'quality regressions failed');
} finally {
  await browser.close();
}
