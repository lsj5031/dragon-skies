import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, appendFileSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Same six actual-game maneuvers and gates as vegetation-collision-checks.
// Pin the original module by interception, never by changing the worktree.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(process.argv[2]), port = process.env.PORT || '5208';
const origin = `http://127.0.0.1:${port}`;
const original = process.env.ORIGINAL ? execFileSync('git', ['-C', root, 'show',
  '9b040fc5561f64d90f895b448ed910aa9a309ff1:src/world/collision.js'], { encoding: 'utf8' }) : null;
mkdirSync(out, { recursive: true });
const report = { port, original: !!original, red: !!process.env.RED, cases: [], errors: [] };
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal'], protocolTimeout: 240000,
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { window.requestAnimationFrame = () => 0; });
  page.on('pageerror', e => report.errors.push(e.message));
  await page.setRequestInterception(true);
  page.on('request', async r => {
    if (r.url().includes('/@vite/client')) {
      await r.respond({ status: 200, contentType: 'application/javascript', body: '' });
    } else if (original && new URL(r.url()).pathname === '/src/world/collision.js') {
      await r.respond({ status: 200, contentType: 'application/javascript',
        body: original.replace("'three'", JSON.stringify(`${origin}/node_modules/.vite/deps/three.js`)) });
    } else if (process.env.RED && r.url().includes('/src/world/coastal-vegetation.js')) {
      const body = await (await fetch(r.url())).text();
      assert(body.includes('rebuild(trunks);'));
      await r.respond({ status: 200, contentType: 'application/javascript',
        body: body.replace('rebuild(trunks);', '/* deliberate registration omission */') });
    } else await r.continue();
  });
  await page.goto(`${origin}/?q=high&vegetation=mature`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  report.registration = await page.evaluate(async () => {
    __pause(true); await __world.collision.assetsReady;
    await __world.map.group.userData.vegetationReady; await __renderingReadyPromise;
    const { createCollision } = await import('/src/world/collision.js');
    const trial = __world.map.group.getObjectByName('coastal-vegetation-trial');
    trial.updateMatrixWorld(true);
    const trunks = [];
    trial.traverse(o => { if (o.material?.name === 'fir_tree_01_trunk_c') trunks.push(o); });
    window.__trunkProbe = createCollision({ sources: trunks });
    window.__bodyCosts = []; window.__envelopeCosts = [];
    const c = __world.collision, resolve = c.resolve, protect = c.protectObject;
    c.resolve = (...args) => {
      const start = performance.now(), result = resolve(...args);
      __bodyCosts.push({ ms: performance.now() - start, contact: !!result, inside: result?.inside });
      return result;
    };
    c.protectObject = (...args) => {
      const result = protect(...args); __envelopeCosts.push(result); return result;
    };
    window.__trunkSample = () => {
      const f = __dragon.instance.flight;
      return { t: __setTime(0), position: f.position.toArray(), speed: f.speed, heading: f.heading,
        distance: __trunkProbe.nearest(f.position, 50), inside: __trunkProbe.insideAbove(f.position) };
    };
    return { state: trial.userData.state, triangles: c.triCount, probeTriangles: __trunkProbe.triCount };
  });
  const cases = process.env.RED ? [['high-speed', 0, 16, 0]] : [
    ['high-speed', 0, 16, 0], ['grazing', 4.5, 16, 0], ['turn', 3, 16, 1],
    ['frame-spike', 0, 16, 0], ['embedded', 0, 0, 0], ['clear-pass', -13, 16, 0],
  ];
  for (const [name, dx, dz, turn] of cases) {
    appendFileSync(resolve(out, '../progress.jsonl'), JSON.stringify({
      utc: new Date().toISOString(), stage: `${original ? 'original' : process.env.RED ? 'red' : 'optimized'}-${name}`,
    }) + '\n');
    const requested = await page.evaluate(({ name, dx, dz }) => {
      for (const k of ['w', 's', 'a', 'd', 'shift']) __key(k, false);
      __bodyCosts.length = 0; __envelopeCosts.length = 0;
      const f = __dragon.instance.flight, h = __world.map.heightAt(26, 588);
      f.arrive(new __three.THREE.Vector3(26 + dx, h + (name === 'embedded' ? 2 : 6), 588 + dz), Math.PI);
      f.speed = 34; f.pitch = 0; f.targetAlt = f.position.y;
      __dragon.instance.repose(0); __cam([53, h + 17, 620], [26, h + 6, 588]);
      return __trunkSample();
    }, { name, dx, dz });
    if (name === 'embedded') {
      assert(requested.inside, 'requested pose is genuinely inside');
      await page.screenshot({ path: resolve(out, 'embedded-requested.png') });
    }
    await page.evaluate(turn => {
      const f = __dragon.instance.flight;
      __teleport(...f.position.toArray(), Math.PI); __key('shift', true); if (turn) __key('a', true);
      const h = __world.map.heightAt(26, 588); __cam([53, h + 17, 620], [26, h + 6, 588]);
    }, turn);
    const item = { name, requested, samples: [], images: [] };
    for (let i = 0; i <= 60; i++) {
      item.samples.push(await page.evaluate(({ i, spike }) => {
        if (i) { __pause(false); __advanceFrame(spike && i === 15 ? .6 : 1 / 30); __pause(true); }
        return __trunkSample();
      }, { i, spike: name === 'frame-spike' }));
      if ([0, 15, 30, 60].includes(i)) {
        const path = resolve(out, `${name}-${String(i).padStart(2, '0')}.png`);
        await page.screenshot({ path });
        item.images.push({ path, sha256: createHash('sha256').update(readFileSync(path)).digest('hex') });
      }
    }
    Object.assign(item, await page.evaluate(() => ({
      body: __bodyCosts, envelopes: __envelopeCosts,
      settled: __world.collision.protectObject(__dragon.instance.group, __dragon.instance.flight),
    })));
    item.minDistance = Math.min(...item.samples.map(s => s.distance).filter(d => d >= 0));
    item.crossed = item.samples.some(s => s.position[2] < 587);
    report.cases.push(item);
    writeFileSync(resolve(out, 'flight.json'), JSON.stringify(report, null, 2));
    if (process.env.RED) assert(item.crossed && item.minDistance < 1, 'omission must cross visible trunk');
    else {
      assert(item.samples.every(s => s.position.every(Number.isFinite) && !s.inside), `${name}: finite/outside`);
      assert(item.minDistance >= 3.39, `${name}: original full body radius`);
      assert((item.settled.displacement || 0) < .01, `${name}: complete envelope is settled`);
      if (['high-speed', 'grazing', 'turn', 'frame-spike'].includes(name))
        assert(item.body.some(x => x.contact) || item.envelopes.some(x => x.pushes), `${name}: actual contact`);
      if (name === 'clear-pass') assert(item.crossed, 'legal crossing remains open');
    }
  }
  assert.equal(report.registration.probeTriangles, 12000);
  assert.deepEqual(report.errors, []);
  report.status = 'PASS';
} catch (e) {
  report.status = 'FAIL'; report.failure = e.stack; process.exitCode = 1;
} finally {
  writeFileSync(resolve(out, 'flight.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ status: report.status, failure: report.failure,
    cases: report.cases.map(c => ({ name: c.name, distance: c.minDistance, crossed: c.crossed,
      bodyContacts: c.body.filter(x => x.contact).length,
      maxEnvelopeMs: Math.max(...c.envelopes.map(x => x.ms)) })) }));
  await browser.close();
}
