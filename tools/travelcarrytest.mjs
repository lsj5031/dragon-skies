/** Trusted Space/G: carry through travel, drop before egg grab, stone fallback. */
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--use-angle=metal'] });
const rows = [];
try {
  const p = await browser.newPage();
  await p.setViewport({ width: 1280, height: 760, deviceScaleFactor: 1 });
  await p.goto('http://127.0.0.1:5175/?q=high');
  await p.waitForFunction('window.__ready && Number(getComputedStyle(document.querySelector("#loading")).opacity) < .01');
  await p.evaluate(() => {
    window.__pause(true);
    const rock = window.__world.actions.state.grabbables[2].mesh.position;
    window.__teleport(rock.x, window.__ground(rock.x, rock.z) + 9, rock.z, 0);
  });
  const step = dt => p.evaluate(dt => window.__setTime(window.__setTime(0) + dt), dt);
  const snapshot = async name => {
    const row = await p.evaluate(() => {
      const w = window.__world, f = window.__dragon.instance.flight;
      window.__view('three', 24);
      return { carrying: w.actions.state.carrying, eggs: w.eggs.collected, burst: f.burst,
        toast: document.querySelector('#toast').textContent, toastVisible: document.querySelector('#toast').classList.contains('show'),
        atlas: w.hud.atlasOpen, position: f.position.toArray() };
    });
    rows.push({ name, ...row }); console.log(JSON.stringify(rows.at(-1)));
    await p.screenshot({ path: `${out}/${name}.png` });
    return row;
  };
  await p.keyboard.press('g'); await step(.1);
  assert((await snapshot('01-carrying')).carrying, 'G grabs a real boulder');
  await p.click('#open-atlas');
  await p.waitForFunction('window.__world.hud.atlasReady');
  await p.keyboard.press('Tab'); await p.keyboard.press('Space');
  const arrival = await snapshot('02-space-travel');
  assert(!arrival.atlas && arrival.burst === 0 && arrival.carrying, 'Space activates destination, not wing burst or lost carry');
  // The glacier arrival is deliberately 80 m short so the palace has scale.
  assert(Math.hypot(arrival.position[0] + 505, arrival.position[2] + 395) <= 80.01);
  await p.keyboard.down('a');
  assert(await p.evaluate(() => window.__dragon.instance.flight.input.manual),
    'flight keys still work when focus returns to the closed atlas opener');
  await p.keyboard.up('a');
  await p.evaluate(() => {
    const e = window.__world.eggs.eggs[3], d = window.__dragon.instance;
    window.__teleport(e.x, e.homeY + 64, e.z + 55, Math.PI);
    d.flight.arrive(d.flight.position.clone(), Math.PI);
    d.flight.speed = 20; d.flight.input.held = 0; d.repose(0);
  });
  await step(1);
  assert.equal(await p.evaluate(() => window.__world.eggs.collected), 0, 'no-G flyover while carrying cannot collect');
  await p.keyboard.press('g'); await step(.1);
  const dropped = await snapshot('03-drop-before-egg');
  assert(!dropped.carrying && dropped.eggs === 0, 'first G only drops the carried stone, even within egg range');
  await p.keyboard.press('g');
  for (let i = 0; i < 100; i++) {
    if (await p.evaluate(() => window.__world.eggs.collected === 1 &&
      document.querySelector('#toast').classList.contains('show') && /Egg found/.test(document.querySelector('#toast').textContent))) break;
    await step(.1);
  }
  const collected = await snapshot('04-egg-success-after-drop');
  assert(collected.eggs === 1 && !collected.carrying && collected.toastVisible && /Egg found/.test(collected.toast),
    'later G collects the egg directly and FIFO success stays readable');
  await p.evaluate(() => {
    const e = window.__world.eggs.eggs[0], d = window.__dragon.instance;
    window.__teleport(e.x + 90, e.homeY + 64, e.z + 55, Math.PI);
    d.flight.arrive(d.flight.position.clone(), Math.PI);
    d.flight.speed = 20; d.flight.input.held = 0;
    window.__setTime(window.__setTime(0) + 4);
  });
  assert(await p.evaluate(() => !window.__world.eggs.eggs[0].collected && window.__world.eggs.collected === 1),
    'a normal-height but horizontally distant flight cannot collect');
  await p.evaluate(() => {
    const w = window.__world, rock = w.actions.state.grabbables[1].mesh.position;
    window.__teleport(rock.x, window.__ground(rock.x, rock.z) + 9, rock.z, 0);
    const pos = window.__dragon.instance.flight.position;
    Object.assign(w.eggs.eggs[4], { x: pos.x, z: pos.z, homeY: pos.y });
  });
  await p.keyboard.press('g');
  assert(await p.evaluate(() => window.__world.eggs.collected === 2 && !window.__world.actions.state.carrying),
    'eligible egg has priority over a nearby stone');
  await p.keyboard.press('g');
  assert(await p.evaluate(() => window.__world.actions.state.carrying), 'without eligible egg G falls back to stone grab');
  await p.keyboard.press('g');
  assert(!(await snapshot('05-fallback-stone-dropped')).carrying, 'G still drops fallback stone');
  console.log('PASS Space destination, no burst, carry through travel, G drop priority, later egg grab, FIFO, egg priority, stone fallback, far rejection');
} finally {
  writeFileSync(`${out}/results.json`, JSON.stringify(rows, null, 2));
  await browser.close();
}
