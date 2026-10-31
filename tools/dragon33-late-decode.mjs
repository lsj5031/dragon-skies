import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
const total = setTimeout(() => browser.process()?.kill('SIGTERM'), 120000);
const report = { cases: [], note: 'Real embedded image decode, delayed completion; no fixture mesh or mocked loader.' };
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { requestAnimationFrame = () => 0; });
  await page.setRequestInterception(true);
  page.on('request', r => r.url().includes('/@vite/client') ? void r.respond({
    status: 200, contentType: 'application/javascript',
    body: 'export const createHotContext=()=>({on(){},accept(){},dispose(){}});',
  }) : void r.continue());
  await page.goto('http://127.0.0.1:5264/?q=high', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { timeout: 90000, polling: 100 });
  for (const mode of ['cancel', 'timeout']) {
    console.log(`start ${mode}`);
    await page.evaluate(async mode => {
      const { createSculptureTrial } = await import('/src/assettrial/dragon33.js');
      const real = window.createImageBitmap, bitmaps = [];
      let release;
      const gate = new Promise(resolve => { release = resolve; });
      window.createImageBitmap = async (...args) => {
        const bitmap = await real(...args), close = bitmap.close.bind(bitmap);
        const record = { closed: 0 }; bitmaps.push(record);
        bitmap.close = () => { record.closed++; close(); };
        await gate; return bitmap;
      };
      const trial = createSculptureTrial({ scene: __three.scene, renderer: __three.renderer,
        original: __dragon.instance.group });
      window.__late = { trial, bitmaps, release, real, mode };
    }, mode);
    await page.waitForFunction('__late.bitmaps.length === 2', { timeout: 15000, polling: 50 });
    const before = await page.evaluate(() => ({
      status: __late.trial.state.status, visible: __dragon.instance.group.visible,
      closed: __late.bitmaps.map(b => b.closed),
    }));
    assert.equal(before.status, 'loading'); assert(before.visible);
    const settled = await page.evaluate(async () => {
      if (__late.mode === 'cancel') __late.trial.dispose();
      await __late.trial.ready;
      const status = __late.trial.state.status;
      __late.release();
      window.createImageBitmap = __late.real;
      return { status, visible: __dragon.instance.group.visible };
    });
    assert.equal(settled.status, mode === 'cancel' ? 'disposed' : 'fallback'); assert(settled.visible);
    await page.waitForFunction('__late.bitmaps.every(b => b.closed === 1)', { timeout: 10000, polling: 50 });
    const after = await page.evaluate(() => ({
      closed: __late.bitmaps.map(b => b.closed), attached: !!__late.trial.group.parent,
      children: __late.trial.group.children.length, panel: !!document.querySelector('aside'),
      visible: __dragon.instance.group.visible,
    }));
    assert(after.visible && !after.attached && !after.panel && after.children === 0);
    report.cases.push({ mode, before, settled, after });
    console.log(`pass ${mode}`);
  }
  report.pass = true;
  writeFileSync(resolve(process.argv[2]), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
} finally {
  let guard;
  try {
    await Promise.race([browser.close(), new Promise(resolve => {
      guard = setTimeout(() => { browser.disconnect(); browser.process()?.kill('SIGTERM'); resolve(); }, 5000);
    })]);
  } finally { clearTimeout(guard); clearTimeout(total); }
  console.log('browser teardown complete', process.getActiveResourcesInfo());
}
