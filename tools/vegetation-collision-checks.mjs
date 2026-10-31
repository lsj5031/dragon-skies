import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, appendFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';

const out = resolve(process.argv[2]), port = process.env.PORT || '5206';
mkdirSync(out, { recursive: true });
const report = { port, red: !!process.env.RED, cases: [], errors: [], checks: [] };
const progress = stage => appendFileSync(resolve(out, '../progress.jsonl'), JSON.stringify({ utc: new Date().toISOString(), stage }) + '\n');
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--enable-gpu', '--use-angle=metal'], protocolTimeout: 180000 });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { window.requestAnimationFrame = () => 0; });
  page.on('pageerror', e => report.errors.push(e.message));
  if (process.env.RED) {
    // Controlled omission mutation: keep identical rendered asset, omit only
    // registration. The original pre-fix capture is retained separately.
    await page.setRequestInterception(true);
    page.on('request', async r => {
      if (r.url().includes('/src/world/coastal-vegetation.js')) {
        const response = await fetch(r.url()), body = await response.text();
        assert(body.includes('rebuild(trunks);'));
        await r.respond({ status: 200, contentType: 'application/javascript', body: body.replace('rebuild(trunks);', '/* red control: omitted trunk registration */') });
      } else await r.continue();
    });
  }
  await page.goto(`http://127.0.0.1:${port}/?q=high&vegetation=mature`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  await page.evaluate(async () => {
    __pause(true);
    await __world.collision.assetsReady;
    await __world.map.group.userData.vegetationReady;
    await __renderingReadyPromise;
    const { createCollision } = await import('/src/world/collision.js');
    const trial = __world.map.group.getObjectByName('coastal-vegetation-trial');
    trial.updateMatrixWorld(true);
    const trunk = [];
    trial.traverse(o => { if (o.material?.name === 'fir_tree_01_trunk_c') trunk.push(o); });
    window.__trunkProbe = createCollision({ sources: trunk });
    window.__contactLog = [];
    const c = __world.collision, originalResolve = c.resolve, originalProtect = c.protectObject;
    c.resolve = (...args) => { const r = originalResolve(...args); if (r) __contactLog.push({ kind: 'body', inside: r.inside, depth: r.depth }); return r; };
    c.protectObject = (...args) => { const r = originalProtect(...args); if (r.pushes || r.blocked || r.recovering) __contactLog.push({ kind: 'envelope', ...r }); return r; };
    window.__sampleTrunk = () => {
      const f = __dragon.instance.flight, c = __world.collision;
      return { t: __setTime(0), position: f.position.toArray(), heading: f.heading, speed: f.speed,
        distance: __trunkProbe.nearest(f.position, 50), inside: __trunkProbe.insideAbove(f.position), envelope: c.lastEnvelope };
    };
  });
  report.registration = await page.evaluate(() => {
    const t = __world.map.group.getObjectByName('coastal-vegetation-trial');
    return { state: t.userData.state, triangles: __world.collision.triCount, probeTriangles: __trunkProbe.triCount,
      components: __trunkProbe.componentCount, cells: __trunkProbe.cellCount };
  });
  const cases = process.env.RED ? [['high-speed', 0, 16, 0]] : [
    ['high-speed', 0, 16, 0], ['grazing', 4.5, 16, 0], ['turn', 3, 16, 1],
    ['frame-spike', 0, 16, 0], ['embedded', 0, 0, 0], ['clear-pass', -13, 16, 0],
  ];
  for (const [name, dx, dz, turn] of cases) {
    if (process.env.CASES && !process.env.CASES.split(',').includes(name)) continue;
    progress(`${process.env.RED ? 'red' : 'fixed'}-${name}-start`);
    const requested = await page.evaluate(({ name, dx, dz, turn }) => {
      __contactLog.length = 0;
      for (const key of ['w', 's', 'a', 'd', 'shift']) __key(key, false);
      const f = __dragon.instance.flight, h = __world.map.heightAt(26, 588);
      f.arrive(new __three.THREE.Vector3(26 + dx, h + (name === 'embedded' ? 2 : 6), 588 + dz), Math.PI);
      f.speed = 34; f.pitch = 0; f.targetAlt = f.position.y;
      __dragon.instance.repose(0);
      __cam([53, h + 17, 620], [26, h + 6, 588]);
      return __sampleTrunk();
    }, { name, dx, dz, turn });
    if (name === 'embedded') {
      assert(requested.inside, 'Embedded control must start inside the actual trunk');
      await page.screenshot({ path: resolve(out, 'embedded-requested.png') });
    }
    await page.evaluate(({ turn }) => {
      const f = __dragon.instance.flight;
      // Establish the actual pose with the normal update and envelope path.
      __teleport(...f.position.toArray(), Math.PI);
      __key('shift', true); if (turn) __key('a', true);
      const h = __world.map.heightAt(26, 588);
      __cam([53, h + 17, 620], [26, h + 6, 588]);
    }, { turn });
    const item = { name, requested, samples: [], images: [] };
    for (let i = 0; i <= 60; i++) {
      const sample = await page.evaluate(({ i, spike }) => {
        if (i) { __pause(false); __advanceFrame(spike && i === 15 ? 0.6 : 1 / 30); __pause(true); }
        return __sampleTrunk();
      }, { i, spike: name === 'frame-spike' });
      item.samples.push(sample);
      if ([0, 15, 30, 60].includes(i)) {
        const path = resolve(out, `${name}-${String(i).padStart(2, '0')}.png`);
        await page.screenshot({ path });
        item.images.push({ path, sha256: createHash('sha256').update(readFileSync(path)).digest('hex') });
      }
    }
    item.contacts = await page.evaluate(() => __contactLog);
    item.minDistance = Math.min(...item.samples.map(s => s.distance).filter(d => d >= 0));
    item.crossed = item.samples.some(s => s.position[2] < 587);
    item.minZ = Math.min(...item.samples.map(s => s.position[2]));
    item.maxEnvelopeMs = Math.max(...item.samples.map(s => s.envelope?.ms || 0));
    item.settled = await page.evaluate(() => {
      const c = __world.collision, f = __dragon.instance.flight;
      return c.protectObject(__dragon.instance.group, f);
    });
    report.cases.push(item);
    writeFileSync(resolve(out, 'flight.json'), JSON.stringify(report, null, 2));
    if (process.env.RED) assert(item.crossed && item.minDistance < 1, 'Control must actually cross the visible trunk');
    else {
      assert(item.samples.every(s => s.position.every(Number.isFinite)), `${name}: finite flight`);
      assert(item.samples.every(s => !s.inside), `${name}: no embedded body`);
      assert(item.minDistance >= 3.39, `${name}: body clears actual trunk triangles`);
      assert((item.settled.displacement || 0) < 0.01, `${name}: settled complete rendered envelope`);
      if (['high-speed', 'frame-spike', 'grazing', 'turn'].includes(name))
        assert(item.contacts.length > 0, `${name}: actual contact required`);
      if (name === 'clear-pass') assert(item.crossed, 'No broad invisible crown barrier');
    }
    progress(`${name}-complete`);
  }
  assert.deepEqual(report.errors, []);
  report.status = 'PASS';
} catch (e) { report.status = 'FAIL'; report.failure = e.stack; process.exitCode = 1; }
finally {
  writeFileSync(resolve(out, 'flight.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ status: report.status, failure: report.failure, registration: report.registration, cases: report.cases.map(({ name, minDistance, crossed, minZ, contacts, maxEnvelopeMs }) => ({ name, minDistance, crossed, minZ, contacts: contacts.length, maxEnvelopeMs })) }));
  await browser.close();
}
