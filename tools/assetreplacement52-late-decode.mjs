import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { launch, open } from './atrium36-browser.mjs';

process.env.ORIGIN = 'http://127.0.0.1:5305';
const browser = await launch();
const total = setTimeout(() => browser.process()?.kill('SIGTERM'), 120000);
const report = { cases: [], note: 'Actual author GLB and real embedded image decode, delayed completion. No substitute mesh.' };
try {
  const page = await open(browser, '/?q=high');
  for (const mode of ['cancel', 'timeout']) {
    console.log('start ' + mode);
    await page.evaluate(async mode => {
      const { createWholeDragonTrial } = await import('/src/assettrial/assetreplacement52.js');
      const real = window.createImageBitmap, bitmaps = [];
      let release;
      const gate = new Promise(resolve => { release = resolve; });
      window.createImageBitmap = async (...args) => {
        const bitmap = await real(...args), close = bitmap.close.bind(bitmap);
        const record = { closed: 0 }; bitmaps.push(record);
        bitmap.close = () => { record.closed++; close(); };
        await gate;
        return bitmap;
      };
      const trial = createWholeDragonTrial({ scene: __three.scene, renderer: __three.renderer,
        original: __dragon.instance.group });
      window.__late52 = { trial, bitmaps, release, real, mode };
    }, mode);
    await page.waitForFunction('__late52.bitmaps.length === 1', { polling: 50, timeout: 10000 });
    const before = await page.evaluate(() => ({
      status: __late52.trial.state.status, visible: __dragon.instance.group.visible,
      closed: __late52.bitmaps.map(b => b.closed),
    }));
    assert.equal(before.status, 'loading'); assert(before.visible);
    const settled = await page.evaluate(async () => {
      if (__late52.mode === 'cancel') __late52.trial.dispose();
      await __late52.trial.ready;
      const status = __late52.trial.state.status;
      __late52.release();
      window.createImageBitmap = __late52.real;
      return { status, visible: __dragon.instance.group.visible };
    });
    assert.equal(settled.status, mode === 'cancel' ? 'disposed' : 'fallback'); assert(settled.visible);
    await page.waitForFunction('__late52.bitmaps.every(b => b.closed === 1)', { polling:50, timeout:10000 });
    const after = await page.evaluate(() => ({
      closed: __late52.bitmaps.map(b => b.closed), attached: !!__late52.trial.group.parent,
      children: __late52.trial.group.children.length,
      panel: !!document.querySelector('[data-whole-dragon]'),
      visible: __dragon.instance.group.visible,
    }));
    assert(after.visible && !after.attached && !after.panel && after.children === 0);
    report.cases.push({ mode, before, settled, after });
    console.log('pass ' + mode);
  }
  report.pass = true;
  writeFileSync(resolve(process.argv[2]), JSON.stringify(report, null, 2));
} finally {
  const guard = setTimeout(() => browser.process()?.kill('SIGTERM'), 5000);
  try { await browser.close(); } finally { clearTimeout(guard); clearTimeout(total); }
}
