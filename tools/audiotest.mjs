/** Trusted CDP keyboard/pointer unlock, real-time audio lifecycle, no listening claim. */
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const out = resolve(process.argv[2] ?? 'shots/audio');
mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: process.env.HEADED !== '1',
  args: ['--enable-gpu', '--use-angle=metal', '--no-first-run'],
});
const rows = [];
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(process.env.URL ?? 'http://127.0.0.1:5175/?q=high', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { timeout: 120000 });
  const status = () => page.evaluate(() => window.__audio);
  const record = async name => { const data = await status(); rows.push({ name, data }); console.log(name, data); return data; };
  let s = await record('before gesture');
  assert(!s.unlocked && s.sources === 0);
  await page.evaluate(() => { window.__key('f'); window.__key('f', false); });
  assert(!(await status()).unlocked, 'synthetic key cannot unlock');
  await page.click('#audio-state');
  await page.waitForFunction('window.__audio.state === "running"');
  s = await record('trusted pointer unlock');
  assert(s.unlocked && !s.muted && s.sources === 8 && s.masterGain > 0);
  // Real time and real keyboard, not simulated DOM events or a muted browser.
  await page.keyboard.down('a');
  await new Promise(r => setTimeout(r, 3200));
  await page.keyboard.up('a');
  await page.keyboard.down('f');
  await new Promise(r => setTimeout(r, 600));
  await page.keyboard.press('r');
  await new Promise(r => setTimeout(r, 180));
  s = await record('reactive flight/fire/roar');
  assert(s.flapCount > 0 && s.windGain > 0.01 && s.fireGain > 0.1 && s.roarCount > 0 && s.sources === 8);
  await page.keyboard.up('f');
  await page.keyboard.press('u');
  s = await record('mute');
  assert(s.muted && s.masterGain === 0);
  await page.keyboard.press('m');
  await page.waitForFunction('window.__audio.state === "suspended"');
  await page.keyboard.press('u');
  s = await record('atlas remains silent while unmuting');
  assert(!s.muted && s.masterGain === 0 && s.paused);
  await page.keyboard.press('Escape');
  await page.waitForFunction('window.__audio.state === "running"');
  await page.evaluate(() => window.__pause(true));
  await page.waitForFunction('window.__audio.state === "suspended"');
  await page.evaluate(() => window.__pause(false));
  await page.waitForFunction('window.__audio.state === "running"');
  const other = await browser.newPage();
  await other.goto('about:blank');
  await page.waitForFunction('document.hidden && window.__audio.state === "suspended"');
  await page.bringToFront();
  await page.waitForFunction('!document.hidden && window.__audio.state === "running"');
  await other.close();
  // Exercise the page lifecycle callbacks; this is not a real BFCache claim.
  await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  assert.equal((await status()).sources, 0);
  await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  await page.waitForFunction('window.__audio.state === "running"');
  for (let i = 0; i < 15; i++) { await page.keyboard.press('r'); await page.keyboard.press('f'); }
  s = await record('restore and bounded voices');
  assert(s.sources === 8 && s.unlocked);
  await page.screenshot({ path: `${out}/sound-on.png` });
  const keyboardPage = await browser.newPage();
  await keyboardPage.goto(process.env.URL ?? 'http://127.0.0.1:5175/?q=low', { waitUntil: 'domcontentloaded' });
  await keyboardPage.waitForFunction('window.__ready', { timeout: 120000 });
  await keyboardPage.keyboard.press('u');
  await keyboardPage.waitForFunction('window.__audio.state === "running"');
  const firstKey = await keyboardPage.evaluate(() => window.__audio);
  assert(firstKey.unlocked && !firstKey.muted && firstKey.masterGain > 0, 'first U enables instead of immediately muting');
  rows.push({ name: 'first trusted U enables', data: firstKey });
  await keyboardPage.close();
  assert.deepEqual(errors, []);
  writeFileSync(`${out}/results.json`, JSON.stringify({ rows, errors, audibleListening: false }, null, 2));
  console.log('PASS all audio behavior checks; audible quality not assessed');
} finally {
  await browser.close();
}
