import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { launch, open } from './atrium36-browser.mjs';

assert.equal(process.env.ORIGIN, 'http://127.0.0.1:5284');
const browser = await launch();
try {
  const page = await open(browser,
    '/src/assettrial/contactvisual42.html?q=high&look=trial&contact=posed&advance=contact');
  await page.waitForFunction('window.__contactvisual42Ready', { timeout: 90000, polling: 100 });
  const result = await page.evaluate(() => {
    const api = __contactvisual42, c = __world.collision, d = __dragon.instance;
    const requested = { contact: api.state.enabled, material: __characterlook41.state.enabled,
      advancement:api.state.advancement };
    let refusedFlightView = false;
    try { api.perchView(); } catch { refusedFlightView = true; }
    const states = [];
    for (const enabled of [false, false, true, true, false]) {
      api.setEnabled(enabled);
      states.push({ enabled: api.state.enabled,advancement:api.state.advancement,
        envelope: c.protectObject(d.group, d.flight).bodyEnvelope ?? 'nominal' });
    }
    api.dispose(); api.dispose();
    const materialsEnabled = __characterlook41.state.enabled;
    __characterlook41.dispose();
    return { requested, refusedFlightView, states, radius: c.radius, materialsEnabled,
      materialDisposed: __characterlook41.state.disposed,restored:!Object.hasOwn(d,'_applyPose') };
  });
  assert.deepEqual(result.requested, { contact: true, material: true,advancement:true });
  assert.deepEqual(result.states.map(s=>s.advancement),[false,false,true,true,false]);
  assert(result.restored,'exact instance pose-hook teardown');
  assert(result.refusedFlightView);
  assert.deepEqual(result.states.map(s => s.envelope),
    ['nominal', 'nominal', 'complete-posed-triangle-covers', 'complete-posed-triangle-covers', 'nominal']);
  assert.equal(result.radius, 3.4);
  assert(result.materialsEnabled && result.materialDisposed, 'independent exact material owner');
  writeFileSync(resolve(process.argv[2]), JSON.stringify({ status: 'PASS', ...result }, null, 2) + '\n');
  console.log(JSON.stringify({ status: 'PASS', ...result }));
} finally { await browser.close(); }
