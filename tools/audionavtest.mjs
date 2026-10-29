/** Real cross-document history, never synthetic pagehide/pageshow. No listening claim. */
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const out = resolve(process.argv[2]);
const url = process.env.URL ?? 'http://127.0.0.1:5175/?q=high';
mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: false, ignoreDefaultArgs: ['--disable-back-forward-cache'],
  args: ['--enable-gpu', '--use-angle=metal', '--no-first-run'],
});
const result = { url, subjectiveListening: false, attempts: [], notUsed: [], errors: [] };
try {
  const page = await browser.newPage();
  page.on('pageerror', e => result.errors.push(e.message));
  const cdp = await page.createCDPSession();
  await cdp.send('Page.enable');
  cdp.on('Page.backForwardCacheNotUsed', event => result.notUsed.push(event));
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('window.__ready', { timeout: 120000 });
  await page.click('#audio-state');
  await page.waitForFunction('window.__audio.state === "running"');
  const token = await page.evaluate(() => {
    window.__navToken = crypto.randomUUID();
    const record = e => {
      const events = JSON.parse(sessionStorage.getItem('round3-nav-events') ?? '[]');
      events.push({ type: e.type, persisted: e.persisted, trusted: e.isTrusted,
        token: window.__navToken, audio: window.__audio });
      sessionStorage.setItem('round3-nav-events', JSON.stringify(events));
    };
    sessionStorage.removeItem('round3-nav-events');
    addEventListener('pagehide', record);
    addEventListener('pageshow', record);
    return window.__navToken;
  });
  for (const muted of [false, true]) {
    if (muted) await page.keyboard.press('u');
    const before = await page.evaluate(() => ({ token: window.__navToken, audio: window.__audio }));
    await page.goto(new URL('/reference/dragon.png', url).href, { waitUntil: 'load' });
    const destination = page.url();
    await page.goBack({ waitUntil: 'load', timeout: 20000 });
    await page.waitForFunction('window.__ready', { timeout: 30000 });
    // Do not send a new gesture after returning: that would conceal a failed restore.
    const cached = await page.evaluate(token => window.__navToken === token, token);
    if (cached) await page.waitForFunction('window.__audio.state === "running"', { timeout: 8000 });
    const after = await page.evaluate(() => ({ token: window.__navToken, audio: window.__audio,
      events: JSON.parse(sessionStorage.getItem('round3-nav-events') ?? '[]') }));
    result.attempts.push({ muted, before, destination, after, cached });
    if (!cached) { result.blocked = 'History returned a fresh document, not BFCache. See notUsed.'; break; }
    const [hide, show] = after.events.slice(-2);
    assert(hide.type === 'pagehide' && hide.trusted && hide.persisted && hide.audio.sources === 0 && hide.audio.masterGain === 0);
    assert(show.type === 'pageshow' && show.trusted && show.persisted && show.audio.sources === 8);
    assert(after.audio.unlocked && after.audio.sources === 8 && after.audio.muted === muted);
    assert.equal(after.audio.masterGain, muted ? 0 : 0.32);
  }
  await page.screenshot({ path: `${out}/returned.png` });
  assert.deepEqual(result.errors, []);
  result.passed = !result.blocked && result.attempts.length === 2;
  console.log(JSON.stringify(result));
  if (!result.passed) process.exitCode = 2;
} catch (e) {
  result.failure = e.stack; process.exitCode = 1; console.error(e);
} finally {
  writeFileSync(`${out}/results.json`, JSON.stringify(result, null, 2));
  await browser.close();
}
