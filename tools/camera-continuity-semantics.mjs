/** Compare real camera/control ownership against the captured authorized runtime. */
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const out = resolve(process.argv[2]);
const origin = `http://127.0.0.1:${process.env.PORT || 5238}`;
const sha = b => createHash('sha256').update(b).digest('hex');
const result = { runs: [], errors: [], pass: false };
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'] });
try {
  for (const baseline of [true, false]) {
    const page = await browser.newPage(), run = { baseline, rows: [] }; result.runs.push(run);
    await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
    await page.evaluateOnNewDocument(() => { window.requestAnimationFrame = () => 0; });
    page.on('pageerror', e => result.errors.push(e.message));
    if (baseline) {
      const archived = readFileSync(`${out}/before-served-main.js`, 'utf8');
      const live = await (await fetch(`${origin}/src/main.js`)).text();
      // Vite's dependency version tokens belong to the serving process, not
      // the archived source. Rebind only these URLs, leaving game code intact.
      const imports = [...live.matchAll(/from "(\/node_modules\/[^"]+)"/g)].map(m => m[1]);
      const rebound = archived.replace(/from "(\/node_modules\/[^"]+)"/g, (statement, url) => {
        const current = imports.find(p => p.split('?')[0] === url.split('?')[0]);
        assert(current, `live dependency for ${url}`);
        return `from "${current}"`;
      });
      run.archivedHash = sha(archived);
      run.dependencyImports = imports;
      await page.setRequestInterception(true);
      page.on('request', req => new URL(req.url()).pathname === '/src/main.js'
        ? req.respond({ status: 200, contentType: 'application/javascript',
          body: rebound }) : req.continue());
      run.executedHash = sha(rebound);
      writeFileSync(`${out}/semantics-rebound-main.js`, rebound);
    } else page.on('response', async r => {
      if (new URL(r.url()).pathname === '/src/main.js') run.executedHash = sha(await r.text());
    });
    await page.goto(`${origin}/?q=high`);
    await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
    await page.evaluate(async () => {
      await __world.collision.assetsReady; __pause(true);
      __teleport(60, 145, 820, Math.PI);
    });
    const snap = async name => {
      const row = await page.evaluate(name => {
        const { camera, camRig } = __three, f = __dragon.instance.flight;
        return { name, time: __setTime(0), position: f.position.toArray(), controls: { ...f.controls },
          mode: camRig.mode, orbit: camRig.mode === 'orbit', tour: __world.tour.active,
          playerOwnsInput: f.input === __world.input.state,
          tourOwnsInput: f.input === __world.tour.input,
          camera: { position: camera.position.toArray(), quaternion: camera.quaternion.toArray() } };
      }, name);
      run.rows.push(row);
      const png = `semantics-${baseline ? 'before' : 'after'}-${name}.png`;
      await page.screenshot({ path: `${out}/${png}` });
      row.png = png; row.pngHash = sha(readFileSync(`${out}/${png}`));
      return row;
    };
    await page.evaluate(() => { __key('a'); __setTime(__setTime(0) + 1); __key('a', false); });
    await snap('normal-flight');
    await page.evaluate(() => __cam([90, 160, 840], [60, 145, 820]));
    const manual = await snap('manual');
    await page.evaluate(() => __setTime(__setTime(0) + .2));
    assert.deepEqual((await snap('manual-step')).camera, manual.camera, 'manual camera stays owned by caller');
    await page.evaluate(() => { __key('c'); __key('c'); __setTime(__setTime(0) + .2); });
    assert.equal((await snap('orbit')).mode, 'orbit');
    await page.mouse.move(800, 450); await page.mouse.down();
    await page.mouse.move(900, 480, { steps: 4 }); await page.mouse.up();
    await page.evaluate(() => __setTime(__setTime(0) + .2));
    const orbit = await snap('orbit-drag');
    assert.notDeepEqual(orbit.camera, run.rows.find(r => r.name === 'orbit').camera);
    await page.evaluate(() => __key('t'));
    const tour = await snap('tour-start');
    assert(tour.tour && tour.tourOwnsInput && tour.mode === 'cinematic');
    await page.evaluate(() => __setTime(__setTime(0) + .75));
    const tourStep = await snap('tour-step');
    assert(tourStep.tour && tourStep.tourOwnsInput);
    await page.evaluate(() => { __key('w'); __setTime(__setTime(0) + .1); __key('w', false); });
    const free = await snap('tour-cancel');
    assert(!free.tour && free.playerOwnsInput);
    await page.close();
    appendFileSync(`${out}/progress.jsonl`, JSON.stringify({ at: new Date().toISOString(), stage: `semantics ${baseline ? 'before' : 'after'} complete` }) + '\n');
  }
  for (let i = 0; i < result.runs[0].rows.length; i++) {
    const a = result.runs[0].rows[i], b = result.runs[1].rows[i];
    for (const k of ['name', 'time', 'position', 'controls', 'mode', 'tour', 'playerOwnsInput', 'tourOwnsInput'])
      assert.deepEqual(b[k], a[k], `unchanged ownership and actor ${a.name}/${k}`);
    if (a.name.startsWith('manual')) assert.deepEqual(b.camera, a.camera);
  }
  assert.equal(result.errors.length, 0);
  result.pass = true;
  console.log('PASS: matched normal flight, manual, real orbit drag, tour start/flight/manual cancellation');
} finally {
  writeFileSync(`${out}/semantics.json`, JSON.stringify(result, null, 2));
  await browser.close();
}
