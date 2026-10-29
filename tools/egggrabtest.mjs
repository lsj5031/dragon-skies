/** Trusted G edges and matched no-G flyover evidence. OUT is required. */
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const rows = [], errors = [];
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--use-angle=metal'] });
try {
  const p = await browser.newPage();
  await p.setViewport({ width: 1280, height: 760, deviceScaleFactor: 1 });
  p.on('pageerror', e => errors.push(e.message));
  await p.goto('http://127.0.0.1:5175/?q=high');
  await p.waitForFunction('window.__ready');
  await p.evaluate(() => { window.__pause(true); window.__setTime(6.45); });
  await p.waitForFunction('Number(getComputedStyle(document.querySelector("#loading")).opacity) < .01');
  await p.evaluate(() => {
    window.__grabEvents = [];
    document.addEventListener('keydown', e => {
      if (e.key.toLowerCase() === 'g') window.__grabEvents.push({ trusted: e.isTrusted, repeat: e.repeat });
    });
  });
  const step = dt => p.evaluate(dt => window.__setTime(window.__setTime(0) + dt), dt);
  const setup = (index = 3, x = 0, y = 64, z = 0) => p.evaluate(({ index, x, y, z }) => {
    const d = window.__dragon.instance, e = window.__world.eggs.eggs[index];
    window.__teleport(e.x + x, e.homeY + y, e.z + z, Math.PI);
    d.flight.arrive(d.flight.position.clone(), Math.PI);
    d.flight.speed = 20; d.flight.input.held = 0; d.repose(0);
  }, { index, x, y, z });
  const snap = async name => {
    const row = await p.evaluate(name => {
      window.__view('three', 24);
      const w = window.__world;
      return { name, count: w.eggs.collected, carrying: w.actions.state.carrying,
        hint: document.querySelector('#egg-hint').textContent, counter: document.querySelector('#eggcount').textContent,
        toast: document.querySelector('#toast').textContent, events: window.__grabEvents };
    }, name);
    rows.push(row); console.log(JSON.stringify(row));
    await p.screenshot({ path: `${out}/${name}.png` });
    return row;
  };
  await setup(3, 0, 64, 55); await step(.05);
  await snap('01-before-flyover');
  await step(3.4);
  assert.equal((await snap('02-no-G-flyover')).count, 0, 'flying through an egg without G must not collect');
  await setup(); await step(.05);
  assert.match((await snap('03-in-range')).hint, /G.*grab/i);
  await p.keyboard.press('g');
  assert.equal((await snap('04-G-success')).count, 1, 'trusted G collects immediately');
  await p.keyboard.press('g');
  assert.equal(await p.evaluate(() => window.__world.eggs.collected), 1, 'collected egg cannot count twice');
  await setup(0, 42.1); await p.keyboard.press('g');
  await setup(0, 0, 85.1); await p.keyboard.press('g');
  assert.equal(await p.evaluate(() => window.__world.eggs.collected), 1, 'horizontal and height rejection');
  await setup(0); await p.keyboard.press('m'); await p.keyboard.press('g');
  assert.equal(await p.evaluate(() => window.__world.eggs.collected), 1, 'atlas blocks G');
  await p.keyboard.press('Escape');
  // Deliberately colocate eligible candidates to test deterministic nearest/tie
  // and held/repeat safety. These are controlled eligibility fixtures, not flight evidence.
  await p.evaluate(() => {
    const w = window.__world, pos = window.__dragon.instance.flight.position;
    for (const [i, dx] of [[0, 12], [1, 5], [2, -5]]) {
      Object.assign(w.eggs.eggs[i], { x: pos.x + dx, z: pos.z, homeY: pos.y - 64 });
    }
  });
  await p.keyboard.down('g');
  assert.deepEqual(await p.evaluate(() => window.__world.eggs.eggs.slice(0, 3).map(e => e.collected)),
    [false, true, false], 'nearest wins, equal-distance ties retain catalog order');
  await p.keyboard.down('g'); await step(.5); await p.keyboard.down('g');
  assert.equal(await p.evaluate(() => window.__world.eggs.collected), 2, 'held repeat cannot vacuum eggs');
  await p.keyboard.up('g'); await p.keyboard.press('g');
  assert.equal(await p.evaluate(() => window.__world.eggs.collected), 3, 'new press collects at most one');
  await p.evaluate(() => {
    const w = window.__world, pos = window.__dragon.instance.flight.position, e = w.eggs.eggs[0];
    Object.assign(e, { x: pos.x, z: pos.z, homeY: pos.y });
    window.__teleport(pos.x, pos.y, pos.z, Math.PI);
    w.eggs.update(0, pos);
    window.__travel('glacier');
  });
  assert.equal(await p.evaluate(() => window.__world.eggs.collected), 3, 'teleport/update/travel do not collect');
  await snap('05-repeat-and-travel');
  await p.keyboard.press('t'); await p.keyboard.press('g');
  assert(await p.evaluate(() => window.__world.tour.active &&
    window.__dragon.instance.flight.input === window.__world.tour.input),
    'G action does not steal the active tour flight-input writer');
  await p.keyboard.press('Escape');
  assert.deepEqual(errors, []);
  assert(rows.at(-1).events.some(e => e.trusted && e.repeat), 'real repeated keydown exercised');
  console.log('PASS no-G refusal, trusted G, bounds, nearest/tie, repeat, atlas and travel guards');
} finally {
  writeFileSync(`${out}/results.json`, JSON.stringify({ rows, errors }, null, 2));
  await browser.close();
}
