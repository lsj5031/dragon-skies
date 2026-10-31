import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const root = resolve(new URL('..', import.meta.url).pathname), out = resolve(process.argv[2]);
const baseline = !!process.env.BASELINE, base = '7f1e06dc8aac4aa07a9315d19ae390297257e5ad';
mkdirSync(out, { recursive: true });
const report = { base, baseline, cases: [], captures: [] };
const save = stage => {
  writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  appendFileSync(resolve(out, '../progress.jsonl'), JSON.stringify({ utc: new Date().toISOString(), stage, baseline }) + '\n');
};
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'], protocolTimeout: 180000,
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  await page.setRequestInterception(true);
  page.on('request', async r => {
    if (r.url().includes('/@vite/client')) return r.respond({ status: 200, contentType: 'application/javascript',
      body: 'export const createHotContext = () => ({ on(){}, accept(){}, dispose(){} });' });
    if (baseline && new URL(r.url()).pathname === '/src/world/collision.js') {
      const body = await (await fetch(r.url())).text();
      const source = execFileSync('git', ['-C', root, 'show', `${base}:src/world/collision.js`], { encoding: 'utf8' });
      return r.respond({ status: 200, contentType: 'application/javascript',
        body: source.replace(/^import .*;$/m, body.match(/^import .*;$/m)[0]) });
    }
    return r.continue();
  });
  await page.goto(`http://127.0.0.1:${process.env.PORT || '5214'}/?q=high&vegetation=mature${process.env.CANOPY === 'jacaranda' ? '&canopy=jacaranda' : ''}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
  const fixture = await page.evaluate(async () => {
    __pause(true); await __world.collision.assetsReady;
    await __world.map.group.userData.vegetationReady; await __renderingReadyPromise;
    const { createCollision } = await import('/src/world/collision.js'), { THREE } = __three;
    const trial = __world.map.group.getObjectByName('coastal-vegetation-trial'), trunks = [];
    trial.updateWorldMatrix(true, true);
    trial.traverse(o => { if (['fir_tree_01_trunk_c', 'jacaranda_tree_trunk'].includes(o.material?.name)) trunks.push(o); });
    window.__embeddedProbe = createCollision({ sources: trunks });
    window.__embeddedProbes = trunks.map(t => createCollision({ sources: [t] }));
    window.__embeddedCosts = [];
    const c = __world.collision, protect = c.protectObject;
    c.protectObject = (...args) => { const r = protect(...args); __embeddedCosts.push(r); return r; };
    window.__embeddedSample = () => {
      const f = __dragon.instance.flight;
      return { time: __setTime(0), position: f.position.toArray(),
        distance: __embeddedProbe.nearest(f.position, 50), inside: __embeddedProbe.insideAbove(f.position) };
    };
    // Find a real posed envelope touching two exact native trunks. This is
    // fixture discovery only; acceptance below uses the unmodified game path.
    const a = trial.children[1].position, b = trial.children[3].position;
    const f = __dragon.instance.flight, candidates = [];
    for (const lift of [6, 4, 8, 2]) for (const blend of [.5, .45, .55, .4, .6]) for (let i = 0; i < 16; i++) {
      const center = a.clone().lerp(b, blend); center.y += lift;
      const heading = (i < 8 ? 2 : 5.1) + (i % 8) * .1;
      f.arrive(center, heading); __dragon.instance.repose(0);
      const contacts = __embeddedProbes.map((probe, index) => {
        if (![1, 3].includes(index)) return 0;
        const clone = __dragon.instance.group.clone(true);
        const dummy = { position: f.position.clone(), targetAlt: f.targetAlt, pitch: f.pitch,
          verticalSpeed: 0, speed: f.speed, state: {} };
        return probe.protectObject(clone, dummy).pushes;
      });
      candidates.push({ center: center.toArray(), heading, contacts });
      if (contacts.filter(Boolean).length >= 2) return { center: center.toArray(), heading, contacts, candidates };
    }
    return { candidates };
  });
  report.fixture = fixture; save('embedded-fixture');
  assert(fixture.contacts?.filter(Boolean).length >= 2, 'genuine two-trunk envelope fixture required');
  for (const name of ['embedded-trunk', 'embedded-two-trunk-envelope']) {
    const item = { name, samples: [] };
    item.requested = await page.evaluate(({ name, fixture }) => {
      const f = __dragon.instance.flight, trial = __world.map.group.getObjectByName('coastal-vegetation-trial');
      let p = name === 'embedded-trunk' ? trial.children[0].position.clone().add(new __three.THREE.Vector3(0, 2, 0)) :
        new __three.THREE.Vector3(...fixture.center);
      // Native Jacaranda's authored trunk is not centred on its wrapper.
      // Discover a genuinely interior point, preserving the inside assertion.
      if (name === 'embedded-trunk' && !__embeddedProbes[0].insideAbove(p)) {
        const T = __three.THREE;
        let trunk;
        trial.children[0].traverse(o => { if (o.material?.name === 'jacaranda_tree_trunk') trunk = o; });
        if (trunk) {
          trunk.updateWorldMatrix(true, false);
          const a = trunk.geometry.attributes.position, ix = trunk.geometry.index;
          let best = Infinity, found;
          for (let i = 0; i < ix.count; i += 3) {
            const v = [0, 1, 2].map(j => new T.Vector3().fromBufferAttribute(a, ix.getX(i + j)).applyMatrix4(trunk.matrixWorld));
            const center = v[0].clone().add(v[1]).add(v[2]).multiplyScalar(1 / 3);
            if (center.distanceToSquared(p) > best + 1) continue;
            const normal = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize();
            for (const sign of [-1, 1]) {
              const candidate = center.clone().addScaledVector(normal, sign * .03);
              const d = candidate.distanceToSquared(p);
              if (d < best && __embeddedProbes[0].insideAbove(candidate)) { best = d; found = candidate; }
            }
          }
          if (found) p = found;
        }
      }
      f.arrive(p, name === 'embedded-trunk' ? Math.PI : fixture.heading);
      f.speed = 34; __dragon.instance.repose(0);
      __embeddedCosts.length = 0;
      __cam([0, 26, 614], [22, 17, 584]);
      __key('shift', true);
      return __embeddedSample();
    }, { name, fixture });
    if (name === 'embedded-trunk') assert(item.requested.inside, 'requested body really inside exact trunk');
    for (let i = 0; i <= 120; i++) {
      const sample = await page.evaluate(i => {
        if (i) { __pause(false); __advanceFrame(1 / 120); __pause(true); }
        return __embeddedSample();
      }, i);
      if (i) item.samples.push(sample);
      if ([0, 1, 30, 120].includes(i)) {
        const path = resolve(out, `${name}-${String(i).padStart(3, '0')}.png`);
        await page.screenshot({ path });
        report.captures.push({ path, sha256: createHash('sha256').update(readFileSync(path)).digest('hex'), sample });
      }
    }
    Object.assign(item, await page.evaluate(() => {
      __key('shift', false);
      return { costs: __embeddedCosts,
        settled: __world.collision.protectObject(__dragon.instance.group, __dragon.instance.flight) };
    }));
    item.minDistance = Math.min(...item.samples.map(s => s.distance));
    item.firstRecoveryDistance = Math.hypot(...item.samples[0].position.map((v, i) => v - item.requested.position[i]));
    item.passed = item.minDistance >= 3.39 && item.samples.every(s => !s.inside && s.position.every(Number.isFinite)) &&
      (item.settled.displacement || 0) < .01 && !item.settled.recovering &&
      item.costs.some(c => c.pushes) && item.costs.every(c => c.pushes <= 12 && (c.bodyPushes || 0) <= 144);
    report.cases.push(item); save(name);
  }
  report.status = report.cases.every(c => c.passed) ? 'PASS' : 'FAIL';
  if (!baseline) assert.equal(report.status, 'PASS');
} catch (e) { report.status = 'FAIL'; report.failure = e.stack; process.exitCode = 1; }
finally { save('embedded-finished'); await browser.close(); }
console.log(JSON.stringify({ status: report.status, fixture: report.fixture, failure: report.failure,
  cases: report.cases.map(c => ({ name: c.name, min: c.minDistance, settled: c.settled.displacement,
    firstRecoveryDistance: c.firstRecoveryDistance, passed: c.passed })) }));
