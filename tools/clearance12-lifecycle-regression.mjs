import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, appendFileSync } from 'node:fs';
import { resolve } from 'node:path';

const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const report = { cases: [], errors: [] };
const save = stage => {
  writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  appendFileSync(resolve(out, '../progress.jsonl'), JSON.stringify({ utc: new Date().toISOString(), stage }) + '\n');
};
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal', '--mute-audio'],
});
try {
  for (const mode of ['fallback', 'timeout', 'cancel']) {
    save(`lifecycle-${mode}-start`);
    const page = await browser.newPage(), delayed = [];
    await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
    await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
    page.on('pageerror', e => report.errors.push(e.message));
    await page.setRequestInterception(true);
    page.on('request', async r => {
      if (r.url().includes('/@vite/client')) return r.respond({ status: 200, contentType: 'application/javascript',
        body: 'export const createHotContext = () => ({ on(){}, accept(){}, dispose(){} });' });
      if (r.url().includes('/jacaranda_tree/jacaranda_tree.bin')) {
        if (mode === 'fallback') return r.abort();
        delayed.push(r); return;
      }
      return r.continue();
    });
    await page.goto(`http://127.0.0.1:${process.env.PORT || '5220'}/?q=high&vegetation=mature&canopy=jacaranda`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction('window.__ready', { polling: 100, timeout: 90000 });
    const item = await page.evaluate(async mode => {
      __pause(true); await __world.collision.assetsReady;
      let trial;
      while (!(trial = __world.map.group.getObjectByName('coastal-vegetation-trial')))
        await new Promise(r => setTimeout(r, 10));
      if (mode === 'cancel') trial.userData.dispose();
      await __world.map.group.userData.vegetationReady;
      const c = __world.collision, before = c.triCount, state = structuredClone(trial.userData.state);
      trial.userData.dispose(); trial.userData.dispose();
      return { mode, state, before, after: c.triCount, children: trial.children.length,
        sameOwner: c === __dragon.instance.flight.collision };
    }, mode);
    for (const request of delayed) await request.continue().catch(() => {});
    item.passed = item.state.status === (mode === 'cancel' ? 'disposed' : 'fallback') &&
      item.before === 340933 && item.after === item.before && item.children === 0 && item.sameOwner;
    report.cases.push(item); save(`lifecycle-${mode}-complete`); await page.close();
  }
  assert(report.cases.every(c => c.passed)); assert.deepEqual(report.errors, []);
  report.status = 'PASS';
} catch (e) { report.status = 'FAIL'; report.failure = e.stack; process.exitCode = 1; }
finally { save('lifecycle-finished'); await browser.close(); }
console.log(JSON.stringify(report));
