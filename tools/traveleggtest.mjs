/** Real browser destination clicks/keys/touch plus controlled real-app flight checks. */
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--use-angle=metal', '--enable-gpu'] });
const results = [], errors = [];
const check = (name, ok, data) => {
  results.push({ name, ok, data }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${JSON.stringify(data)}`);
  assert(ok, name);
};
async function open(viewport = { width: 1280, height: 760, deviceScaleFactor: 1 }) {
  const p = await browser.newPage();
  p.on('pageerror', e => errors.push(e.message));
  await p.setViewport(viewport);
  await p.goto('http://127.0.0.1:5175/?q=high');
  await p.waitForFunction('window.__ready');
  await p.waitForFunction('Number(getComputedStyle(document.querySelector("#loading")).opacity) < .01');
  await p.evaluate(() => {
    window.__pause(true);
    window.__uiEvents = [];
    for (const type of ['click', 'keydown', 'touchstart']) document.addEventListener(type, e => {
      window.__uiEvents.push({ type, trusted: e.isTrusted, key: e.key, target: e.target.id || e.target.dataset?.place });
    });
  });
  return p;
}
const shot = async (p, name) => {
  await new Promise(r => setTimeout(r, 220));
  await p.screenshot({ path: `${out}/${name}.png` });
};
const state = p => p.evaluate(() => {
  const w = window.__world, f = window.__dragon.instance.flight, T = window.__three.THREE;
  return { pos: f.position.toArray(), heading: f.heading, pitch: f.pitch, roll: f.roll, turnRate: f.turnRate,
    landing: !!f.landing, perched: f.perched, fold: f.controls.wingFold, blend: f.manualBlend,
    manual: f.input.manual, held: f.input.held, tour: w.tour.active, tourOwns: f.input === w.tour.input,
    firing: w.actions.state.firing, shake: w.actions.state.shake, eggs: w.eggs.collected,
    liveFire: [...w.actions.group.getObjectByName('fire').geometry.attributes.aLife.array].filter(n => n > 0).length,
    atlas: w.hud.atlasOpen, count: document.querySelector('#placecount').textContent,
    ndc: f.position.clone().project(window.__three.camera).toArray(),
    finiteWing: window.__dragon.instance.wings.every(w => [...w.mem.geometry.attributes.position.array].every(Number.isFinite)),
    cameraClearance: window.__three.camera.position.y - window.__ground(window.__three.camera.position.x, window.__three.camera.position.z) };
});
try {
  const catalogPage = await open();
  const places = await catalogPage.evaluate(() => window.__world.places);
  await catalogPage.close();
  for (const [i, place] of places.entries()) {
    const p = await open();
    await p.keyboard.press('t');
    await p.keyboard.down('f'); await p.keyboard.press('r');
    await p.evaluate(() => {
      window.__setTime(window.__setTime(0) + .2);
      const f = window.__dragon.instance.flight;
      f.heading = 2.1; f.roll = .4; f.pitch = .25; f.burst = 2; f.controls.wingFold = .97;
    });
    if (!i) await shot(p, '01-before-travel');
    await p.click('#open-atlas');
    await p.waitForFunction('window.__world.hud.atlasReady');
    const locked = await p.evaluate(() => ({ t: window.__setTime(0), actions: window.__world.actions.state.firing,
      controls: document.querySelectorAll('#atlas-destinations button').length }));
    if (!i) {
      await shot(p, '02-all-destinations');
      await p.keyboard.press('Tab');
      check('Tab reaches first destination', await p.$eval(':focus', e => e.dataset.place === 'glacier'));
      await shot(p, '03-keyboard-destination');
      await p.keyboard.press('Enter');
    } else if (i === 1) {
      const point = await p.evaluate(place => {
        const [x, y] = window.__world.hud.atlasPoint(place.x, place.z), r = document.querySelector('#atlasmap').getBoundingClientRect();
        return { x: r.left + x / 560 * r.width, y: r.top + y / 560 * r.height };
      }, place);
      await p.mouse.click(point.x, point.y);
    } else await p.click(`[data-place="${place.id}"]`);
    const s = await state(p);
    const safety = await p.evaluate(place => {
      const f = window.__dragon.instance.flight;
      let clearance = Infinity;
      for (let j = 0; j <= 20; j++) {
        const x = f.position.x + Math.sin(f.heading) * j, z = f.position.z + Math.cos(f.heading) * j;
        clearance = Math.min(clearance, f.position.y - window.__ground(x, z));
      }
      return { distance: Math.hypot(place.x - f.position.x, place.z - f.position.z), clearance,
        others: window.__world.places.filter(p => p.id !== place.id &&
          Math.hypot(p.x - f.position.x, p.z - f.position.z) < p.r).map(p => p.id),
        visited: [...document.querySelectorAll('#atlas-destinations .visited')].map(b => b.dataset.place) };
    }, place);
    const arrivalLimit = place.id === 'glacier' ? 80.01 : 60.01;
    check(`direct UI arrival ${place.id}`, !s.atlas && safety.distance <= arrivalLimit && safety.clearance >= 55 &&
      !safety.others.length && s.count.includes('1/10') && !s.tour && !s.tourOwns && !s.manual &&
      s.held === 0 && s.blend === 1 && s.pitch === 0 && s.roll === 0 && s.turnRate === 0 &&
      !s.perched && !s.landing && s.fold === 0 && !s.firing && s.shake === 0 && s.liveFire === 0 &&
      s.eggs === 0 && s.finiteWing && s.cameraClearance > 3 &&
      Math.abs(s.ndc[0]) < .6 && Math.abs(s.ndc[1]) < .6 && s.heading === 2.1 &&
      locked.controls === 10 && !locked.actions, { ...safety, ...s });
    if (!i) {
      // Preserve FIFO: let the earlier tour announcement finish before the
      // arrival photo, rather than discarding it to make a prettier capture.
      await p.evaluate(() => window.__setTime(window.__setTime(0) + 1.4));
      await shot(p, '04-keyboard-arrived');
      const unchanged = await p.evaluate(() => {
        const f = window.__dragon.instance.flight, before = f.position.toArray();
        return [null, 'unknown', { id: 'unknown', x: 0, z: 0 }].every(v => window.__travel(v) === null) &&
          before.every((v, i) => v === f.position.toArray()[i]);
      });
      check('invalid destinations do not mutate flight', unchanged);
      const canonical = await p.evaluate(() => {
        const pos = window.__travel({ id: 'glacier', x: 1e12, z: NaN });
        return pos && Math.hypot(pos[0] + 505, pos[2] + 395) <= 80.01;
      });
      check('public boundary ignores forged coordinates', canonical);
    }
    await p.keyboard.up('f');
    const start = await state(p);
    await p.evaluate(() => window.__setTime(window.__setTime(0) + 1));
    const later = await state(p);
    check(`neutral handoff ${place.id}`, Math.abs(later.heading - start.heading) < .01 &&
      Math.hypot(...later.pos.map((v, i) => v - start.pos[i])) < 25 && later.blend > .99);
    const events = await p.evaluate(() => window.__uiEvents);
    check(`trusted UI events ${place.id}`, events.some(e => e.type === 'click' && e.trusted), events);
    await p.close();
  }

  const mobile = await open({ width: 390, height: 700, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await mobile.tap('#open-atlas'); await mobile.waitForFunction('window.__world.hud.atlasReady');
  await shot(mobile, '05-mobile-atlas');
  const layout = await mobile.evaluate(() => {
    const s = document.querySelector('#atlas .sheet');
    return { width: innerWidth, scrollWidth: s.scrollWidth, clientWidth: s.clientWidth,
      buttons: [...document.querySelectorAll('#atlas button')].map(b => {
        const r = b.getBoundingClientRect(); return { x: r.x, right: r.right, width: r.width, height: r.height, top: r.top, bottom: r.bottom };
      }) };
  });
  check('mobile destination controls fit', layout.scrollWidth <= layout.clientWidth &&
    layout.buttons.every(b => b.x >= 0 && b.right <= 390 && b.width >= 44 && b.height >= 44), layout);
  await mobile.tap('[data-place="beacon"]');
  check('touch destination travels', !(await state(mobile)).atlas && (await state(mobile)).count.includes('1/10'));
  await shot(mobile, '06-mobile-arrived');
  await mobile.setViewport({ width: 640, height: 360, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await mobile.tap('#open-atlas');
  await mobile.keyboard.down('Shift'); await mobile.keyboard.press('Tab'); await mobile.keyboard.up('Shift');
  check('focus wraps to last destination', await mobile.$eval(':focus', e => e.dataset.place === 'beacon'));
  await shot(mobile, '07-short-viewport-scroll');
  await mobile.keyboard.press('Tab');
  check('focus wraps back to close', await mobile.$eval(':focus', e => e.id === 'close-atlas'));
  await mobile.keyboard.press('Escape');
  check('escape dismisses atlas', !(await state(mobile)).atlas);
  await mobile.click('#open-atlas'); await mobile.click('#close-atlas');
  check('close button dismisses atlas', !(await state(mobile)).atlas);
  await mobile.click('#open-atlas'); await mobile.mouse.click(2, 2);
  check('backdrop dismisses atlas', !(await state(mobile)).atlas);
  await mobile.close();

  const live = await open();
  await live.evaluate(() => window.__resume());
  await shot(live, '12-live-before');
  await live.keyboard.press('m');
  await live.waitForFunction('window.__world.hud.atlasReady');
  const frozen = await live.evaluate(() => window.__setTime(0));
  await shot(live, '13-live-atlas');
  check('real atlas pauses normal running world', frozen === await live.evaluate(() => window.__setTime(0)));
  await live.click('[data-place="burns"]');
  const arrived = await state(live);
  await new Promise(r => setTimeout(r, 500));
  const flying = await state(live);
  check('live click resumes neutral flight', !flying.atlas && !flying.tour &&
    Math.abs(flying.heading - arrived.heading) < .01 &&
    Math.hypot(...flying.pos.map((v, i) => v - arrived.pos[i])) < 20);
  await shot(live, '14-live-arrived');
  await live.close();

  const p = await open();
  const setup = async (index, height, offset = 55) => p.evaluate(({ index, height, offset }) => {
    const d = window.__dragon.instance, e = window.__world.eggs.eggs[index];
    window.__teleport(e.x, e.homeY + height, e.z + offset, Math.PI);
    d.flight.arrive(d.flight.position.clone(), Math.PI);
    d.flight.speed = 20; d.flight.input.held = 0;
    d.repose(0);
  }, { index, height, offset });
  const step = async dt => p.evaluate(dt => window.__setTime(window.__setTime(0) + dt), dt);
  const frame = async name => { await p.evaluate(() => window.__view('three', 24)); await shot(p, name); };
  // The hint is deliberately sampled at 15 Hz; .05 can miss a sample.
  await setup(3, 115, 80); await step(.1);
  check('nearby egg gives useful height advice', await p.$eval('#egg-hint', e => /descend/.test(e.textContent)));
  await frame('08-egg-height-hint'); await p.keyboard.press('g'); await step(4);
  check('high normal flight does not collect', await p.evaluate(() => !window.__world.eggs.eggs[3].collected));
  await frame('09-high-pass-rejected');
  const order = [3, 0, 1, 2, 4, 5, 6];
  for (const [i, index] of order.entries()) {
    await setup(index, 64); await step(.05);
    if (!i) { await frame('10-egg-height-ready'); }
    let closest = Infinity;
    for (let j = 0; j < 34; j++) {
      await step(.1);
      if (j === 15) await p.keyboard.press('g');
      closest = Math.min(closest, await p.evaluate(index => {
        const e = window.__world.eggs.eggs[index], f = window.__dragon.instance.flight;
        return Math.hypot(f.position.x - e.x, f.position.z - e.z);
      }, index));
    }
    const pickup = await p.evaluate(index => {
      const e = window.__world.eggs.eggs[index];
      return { collected: e.collected, total: window.__world.eggs.collected, counter: document.querySelector('#eggcount').textContent };
    }, index);
    check(`real cruise G grab egg ${index}`, pickup.collected && pickup.total === i + 1 &&
      pickup.counter.includes(`${i + 1}/7`), { closest, ...pickup });
    if (!i) {
      for (let n = 0; n < 30 && !(await p.$eval('#toast', e => /Egg found/.test(e.textContent))); n++) await step(.1);
      await frame('11-egg-collected');
      await setup(index, 64, 0); await step(.2); await p.keyboard.press('g');
      check('repeat pickup leaves counter unchanged', await p.evaluate(() => window.__world.eggs.collected === 1));
    }
  }
  check('no browser errors', !errors.length, errors);
  await p.close();
} finally {
  writeFileSync(`${out}/results.json`, JSON.stringify({ results, errors }, null, 2));
  await browser.close();
}
