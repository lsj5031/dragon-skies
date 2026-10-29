/**
 * Exercises the explorable world: terrain, actions, landing, carrying, eggs and
 * discovery. Prints a pass/fail table and saves a few reference frames.
 *
 *   node tools/worldtest.mjs
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const port = Number(process.env.PORT ?? 5194);
const out = process.env.OUT ?? 'shots';
const ping = async () => { try { return (await fetch(`http://127.0.0.1:${port}/`)).ok; } catch { return false; } };
let server = null;
if (!(await ping())) {
  server = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: 'ignore' });
  for (let i = 0; i < 80; i++) { await new Promise((r) => setTimeout(r, 250)); if (await ping()) break; }
}
mkdirSync(out, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: CHROME, headless: true,
  args: ['--enable-gpu', '--use-angle=metal', '--window-size=1280,760'],
});
const pass = [];
const check = (name, ok, detail = '') => {
  pass.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`);
};

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 760, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${port}/?q=high`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready === true', { timeout: 120000 });

  const ev = (fn, ...a) => page.evaluate(fn, ...a);
  const snap = () => ev(() => {
    const w = window.__world;
    const f = window.__three.dragon.instance.flight;
    return {
      t: +window.__setTime(0).toFixed(2),
      pos: [Math.round(f.position.x), Math.round(f.position.y), Math.round(f.position.z)],
      perched: f.perched, landing: !!f.landing,
      eggs: w.eggs.collected, carrying: w.actions.state.carrying,
      shaking: +w.actions.state.shake.toFixed(2),
      toast: document.getElementById('toast')?.textContent ?? '',
      toastOn: document.getElementById('toast')?.classList.contains('show') ?? false,
      mode: f.mode, draws: window.__three.renderer.info.render.calls,
    };
  });
  const shoot = async (name) => {
    await ev(() => window.__pause(true));
    await page.screenshot({ path: `${out}/${name}.png` });
  };
  const key = (k, down) => ev((k, down) => window.__key(k, down), k, down);
  const at = async (x, y, z, h) => ev((x, y, z, h) => window.__teleport(x, y, z, h), x, y, z, h);
  const stepTo = async (dt) => ev((dt) => window.__setTime(window.__setTime(0) + dt), dt);
  // Notifications now deliberately preserve earlier events for a readable
  // 1.35s rather than replacing them on the next physics tick.
  const waitToast = async (pattern) => {
    for (let i = 0; i < 120; i++) {
      const s = await snap();
      if (s.toastOn && pattern.test(s.toast)) {
        await stepTo(1);
        const held = await snap();
        return { ...held, readable: held.toastOn && held.toast === s.toast };
      }
      await stepTo(0.1);
    }
    return { ...(await snap()), readable: false };
  };

  // ---- the world exists
  const world = await ev(() => {
    const w = window.__world;
    return {
      trees: w.map.treeCount, sites: w.marks.sites.length, eggs: w.eggs.eggs.length,
      // north-west should be high ice, south-east low rainforest
      ice: Math.round(window.__ground(-480, -360)),
      rain: Math.round(window.__ground(160, 500)),
      sea: Math.round(window.__ground(0, 820)),
      birds: window.__three.scene.children.length,
    };
  });
  check('continent generated', world.trees > 900 && world.sites === 10 && world.eggs === 7,
    JSON.stringify(world));
  check('biomes sit where the map says', world.ice > 40 && world.rain > 2 && world.sea < 0,
    `ice ${world.ice} m, rainforest ${world.rain} m, sea ${world.sea} m`);

  // ---- fire
  await ev(() => window.__setTime(4));
  await at(40, 120, 300, Math.PI);
  await key('f', true);
  await stepTo(0.8);
  const fired = await ev(() => window.__world.actions.state.firing);
  check('fire breath runs', fired === true, '');
  const jet = await ev(() => {
    const a = window.__world.actions;
    const m = a.group.children.find((c) => c.name === 'fire');
    let live = 0;
    const life = m.geometry.attributes.aLife.array;
    for (let i = 0; i < life.length; i++) if (life[i] > 0) live++;
    return { live, visible: m.visible, light: +a.group.children.find((c) => c.isPointLight)?.intensity.toFixed(1) };
  });
  check('fire particles are live', jet.live > 30 && jet.light > 4, JSON.stringify(jet));
  await ev(() => window.__view('side', 15));
  await shoot('test-fire');
  await key('f', false);
  await stepTo(0.8);

  // ---- roar
  await key('r', true); await key('r', false);
  await stepTo(0.25);
  const roaring = await snap();
  check('roar shakes the rig', roaring.shaking > 0.3, `shake ${roaring.shaking}`);
  await ev(() => window.__view('side', 18));
  await shoot('test-roar');

  // ---- land, perch, take off
  await at(120, 70, 400, Math.PI);
  await stepTo(0.1);
  const groundY = await ev(() => window.__ground(120, 400));
  await key('e', true); await key('e', false);
  await stepTo(18);
  const perched = await snap();
  check('lands and perches', perched.perched === true,
    `ground ${groundY.toFixed(1)} m, at ${perched.pos.join(',')}`);
  await shoot('test-perch');
  await key('e', true); await key('e', false);
  await stepTo(1.2);
  const flying = await snap();
  check('takes off again', flying.perched === false && flying.pos[1] > perched.pos[1] + 2,
    `y ${perched.pos[1]} -> ${flying.pos[1]}`);

  // ---- grab and carry a boulder
  const boulder = await ev(() => {
    const g = window.__world.actions.state.grabbables[2];
    return [g.mesh.position.x, g.mesh.position.z];
  });
  await at(boulder[0], (await ev((x, z) => window.__ground(x, z) + 9, boulder[0], boulder[1])), boulder[1], 0);
  await stepTo(0.1);
  await key('g', true); await key('g', false);
  await stepTo(0.3);
  const carrying = await snap();
  check('grabs a boulder', carrying.carrying === true, JSON.stringify(boulder));
  await shoot('test-carry');
  await key('g', true); await key('g', false);
  await stepTo(0.2);
  check('drops it again', (await snap()).carrying === false);

  // ---- egg collection
  const egg = await ev(() => {
    const e = window.__world.eggs.eggs[3];
    return [e.x, e.homeY + 8, e.z];
  });
  await at(egg[0], egg[1], egg[2], 0);
  await stepTo(0.4);
  await key('g', true); await key('g', false);
  const collected = await snap();
  check('collects an egg', collected.eggs === 1, `${collected.eggs} collected`);
  const eggNotice = await waitToast(/Egg found/);
  check('toast announces it', eggNotice.readable && /Egg found/.test(eggNotice.toast), eggNotice.toast);

  // ---- discovery
  await at(-128, 240, -322, Math.PI);
  await stepTo(0.3);
  const found = await waitToast(/Queen Scarlet/);
  check('discovers a palace', found.readable && /Queen Scarlet/.test(found.toast), found.toast);

  // ---- minimap present
  const map = await ev(() => {
    const c = document.querySelector('#minimap');
    return c ? [c.width, c.height, document.getElementById('eggcount').textContent.trim()] : null;
  });
  check('minimap and counters render', !!map && map[2].includes('1/7'), JSON.stringify(map));

  // ---- the bank must agree with the turn, not fight it
  await ev(() => {
    window.__pause(false);
    window.__teleport(0, 180, 0, 0);
    window.__setTime(window.__setTime(0) + 4);
  });
  const heading0 = await ev(() => window.__three.dragon.state.heading);
  await key('a', true);
  await stepTo(4);
  const bank = await ev(() => {
    const d = window.__three.dragon;
    const g = d.instance.group;
    const w = d.instance.rig.j.wings;
    const world = (v) => v.clone().applyQuaternion(g.quaternion).add(g.position);
    return {
      heading: +d.state.heading.toFixed(3),
      roll: +d.state.roll.toFixed(3),
      left: +world(w[0].wrist).y.toFixed(2),
      right: +world(w[1].wrist).y.toFixed(2),
    };
  });
  await key('a', false);
  await stepTo(2);
  check('a left turn banks left',
    bank.heading > heading0 + 0.2 && bank.roll > 0.15 && bank.left < bank.right - 1.0,
    `\u0394h ${(bank.heading - heading0).toFixed(2)} rad, roll ${bank.roll}, wing y ${bank.left} / ${bank.right}`);

  // ---- atlas
  await ev(() => { window.__pause(false); window.__key('m', true); });
  await page.waitForFunction('window.__world.hud.atlasReady === true', { timeout: 20000 });
  const atlas0 = await ev(() => {
    const c = document.querySelector('#atlasmap');
    const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let painted = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i]) painted++;
    return {
      open: window.__world.hud.atlasOpen,
      painted,
      counts: document.querySelector('#atlas-counts').textContent,
      t: window.__setTime(0),
    };
  });
  await new Promise((r) => setTimeout(r, 350));
  const atlasT = await ev(() => window.__setTime(0));
  check('atlas opens and paints the continent',
    atlas0.open && atlas0.painted > 100000 && /Places/.test(atlas0.counts),
    `${atlas0.painted} px, ${atlas0.counts}`);
  check('atlas freezes the world', atlasT === atlas0.t, `${atlas0.t} -> ${atlasT}`);

  // Canvas travel now arrives at the destination, rather than a 150m fly-in.
  await ev(() => {
    window.__teleport(-128, 240, -322, 0);
    window.__setTime(window.__setTime(0) + 1);
  });
  const spot = await ev(() => {
    const w = window.__world, h = w.hud;
    const p = w.places.find((s) => s.id === 'scarlet');
    const [cx, cy] = h.atlasPoint(p.x, p.z);
    const c = document.querySelector('#atlasmap');
    const r = c.getBoundingClientRect();
    return { x: r.left + (cx / c.width) * r.width, y: r.top + (cy / c.height) * r.height,
      heading: window.__three.dragon.instance.flight.heading };
  });
  await page.mouse.click(spot.x, spot.y);
  const flewToast = await ev(() => document.getElementById('toast').textContent);
  await new Promise((r) => setTimeout(r, 140));
  const flew = await ev(() => {
    const w = window.__world, f = window.__three.dragon.instance.flight;
    const p = w.places.find((s) => s.id === 'scarlet');
    const dx = p.x - f.position.x, dz = p.z - f.position.z;
    const dist = Math.hypot(dx, dz);
    return {
      open: w.hud.atlasOpen,
      dist: +dist.toFixed(1),
      clearance: f.position.y - window.__ground(f.position.x, f.position.z),
      heading: f.heading,
      toast: document.getElementById('toast').textContent,
    };
  });
  const arrivalNotice = await waitToast(/Queen Scarlet/);
  check('atlas travels directly to a landmark',
    !flew.open && flew.dist < 65 && flew.clearance > 55 && Math.abs(flew.heading - spot.heading) < .01 && arrivalNotice.readable,
    JSON.stringify({ ...flew, toast: flewToast }));

  await ev(() => window.__key('m', true));
  await new Promise((r) => setTimeout(r, 80));
  const reopened = await ev(() => window.__world.hud.atlasOpen);
  await ev(() => window.__key('Escape', true));
  const closed = await ev(() => window.__world.hud.atlasOpen);
  check('escape closes the atlas', reopened && !closed);

  // ---- landmark tour
  await ev(() => window.__key('t', true));
  await new Promise((r) => setTimeout(r, 100));
  const tour0 = await ev(() => {
    const t = window.__world.tour, f = window.__three.dragon.instance.flight;
    return { active: t.active, legs: t.state.order.length, took: f.input === t.input, target: t.target?.name ?? '' };
  });
  check('tour takes the controls', tour0.active && tour0.legs === 10 && tour0.took && !!tour0.target,
    JSON.stringify(tour0));
  await ev(() => window.__setTime(window.__setTime(0) + 40));
  const tour1 = await ev(() => ({ active: window.__world.tour.active, idx: window.__world.tour.state.index }));
  check('tour flies the loop', tour1.active && tour1.idx > 0, JSON.stringify(tour1));
  await key('a', true);
  await stepTo(0.2);
  const tour2 = await ev(() => {
    const t = window.__world.tour, f = window.__three.dragon.instance.flight;
    return { active: t.active, manual: f.input.manual, turn: f.input.turn };
  });
  await key('a', false);
  check('a flight key ends the tour', !tour2.active && tour2.manual && tour2.turn === 1, JSON.stringify(tour2));

  // ---- egg pickup volume
  const eggsBefore = await ev(() => window.__world.eggs.collected);
  const eggSpot = await ev(() => {
    const e = window.__world.eggs.eggs.find((x) => !x.collected);
    return { x: e.x, y: e.y, z: e.z };
  });
  await at(eggSpot.x + 18, eggSpot.y + 10, eggSpot.z, 0);
  await stepTo(0.4);
  await key('g', true); await key('g', false);
  const eggsAfter = await ev(() => window.__world.eggs.collected);
  check('egg pickup is forgiving', eggsAfter === eggsBefore + 1,
    `${eggsBefore} -> ${eggsAfter}, grabbed 18 m out and 10 m above`);

  check('no page errors', errors.length === 0, errors.join(' | '));

  const bad = pass.filter((p) => !p.ok);
  console.log(`\n${pass.length - bad.length}/${pass.length} checks passed`);
  if (bad.length) process.exitCode = 1;
} finally {
  await browser.close();
  if (server) server.kill();
}
