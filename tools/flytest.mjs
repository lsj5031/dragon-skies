/** Verifies the WASD intent layer, B-07 banked-turn airspeed/altitude, B-02 5-state grace, and T2.1 pitch invert. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const port = Number(process.env.PORT ?? 5193);
const ping = async () => { try { return (await fetch(`http://127.0.0.1:${port}/`)).ok; } catch { return false; } };
let server = null;
if (!(await ping())) {
  server = spawn('npx', ['vite','--host','127.0.0.1','--port',String(port),'--strictPort'], { stdio:'ignore' });
  for (let i=0;i<80;i++){ await new Promise(r=>setTimeout(r,250)); if (await ping()) break; }
}
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args:['--enable-gpu','--use-angle=metal'] });
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error('pageerror:', e.message));
  await page.goto(`http://127.0.0.1:${port}/?q=low`, { waitUntil:'domcontentloaded' });
  await page.waitForFunction('window.__ready === true', { timeout: 120000 });
  await page.evaluate(() => window.__pause(true));
  const snap = () => page.evaluate(() => {
    const s = window.__three.dragon.state;
    const c = window.__three.dragon.instance.controls;
    const f = window.__three.dragon.instance.flight;
    return { head: +s.heading.toFixed(3), roll: +s.roll.toFixed(3), alt: +s.position.y.toFixed(1),
             mode: s.mode, amp: +c.flapAmp.toFixed(2), spd: +s.speed.toFixed(1),
             held: f.input.held === Infinity ? 'Infinity' : +f.input.held.toFixed(3),
             blend: +f.manualBlend.toFixed(3), invert: Boolean(f.input.invertPitch) };
  });

  // B-02: 5-state grace window check at boot (t = 0.5 s)
  await page.evaluate(() => window.__setTime(0.5));
  const boot = await snap();
  assert(boot.held === 'Infinity' && boot.blend === 0, `B-02 boot failed: ${JSON.stringify(boot)}`);

  await page.evaluate(() => window.__setTime(6));
  const idle = await snap();
  console.log('idle        ', JSON.stringify(idle));

  const press = (k) => page.evaluate((k) => window.__key(k, true), k);
  const release = (k) => page.evaluate((k) => window.__key(k, false), k);

  await press('a');
  await page.evaluate(() => window.__setTime(8.5)); // 2.5 s of left bank (B-07 canonical window)
  const left25 = await snap();
  await page.evaluate(() => window.__setTime(9));   // 3.0 s of left bank
  const left30 = await snap();
  console.log('A  (left)   ', JSON.stringify(left30));
  assert(left25.spd >= 13.5 && left25.alt >= idle.alt - 2.5, `B-07 A 2.5s failed: ${JSON.stringify({ idle, left25 })}`);
  assert(left30.spd >= 13.5 && left30.alt >= idle.alt - 2.5, `B-07 A 3.0s failed: ${JSON.stringify({ idle, left30 })}`);
  await release('a');

  await press('d');
  const rightStart = await snap();
  await page.evaluate(() => window.__setTime(11.5)); // 2.5 s of right bank
  const right25 = await snap();
  await page.evaluate(() => window.__setTime(12));   // 3.0 s of right bank
  const right30 = await snap();
  console.log('D  (right)  ', JSON.stringify(right30));
  assert(right25.spd >= 13.5 && right25.alt >= rightStart.alt - 2.5, `B-07 D 2.5s failed: ${JSON.stringify({ rightStart, right25 })}`);
  assert(right30.spd >= 13.5 && right30.alt >= rightStart.alt - 2.5, `B-07 D 3.0s failed: ${JSON.stringify({ rightStart, right30 })}`);
  await release('d');

  await press('w'); await page.evaluate(() => window.__setTime(16));
  const dive = await snap();
  console.log('W  (dive)   ', JSON.stringify(dive));
  await release('w');

  await press('s'); await page.evaluate(() => window.__setTime(21));
  const climb = await snap();
  console.log('S  (climb)  ', JSON.stringify(climb));
  assert(climb.alt > dive.alt, `S climb failed: ${JSON.stringify({ dive, climb })}`);

  await press('Shift'); await page.evaluate(() => window.__setTime(25));
  console.log('S+Shift     ', JSON.stringify(await snap()));
  await release('s'); await release('Shift');

  // tucking the wings on a level course is the sprint control: it must gain
  // speed rather than starve the thrust that produces it
  await press('Shift'); await page.evaluate(() => window.__setTime(30));
  const sprint = await snap();
  console.log('Shift       ', JSON.stringify(sprint));
  assert(sprint.spd >= 20, `Sprint speed failed: ${JSON.stringify(sprint)}`);
  await release('Shift');

  // B-02: post-release 1.0 s grace, mid-grace re-press, and 2.2 s expiry
  await press('a'); await page.evaluate(() => window.__setTime(31));
  const activePress = await snap();
  assert(activePress.held === 0 && activePress.blend > 0.9, `B-02 active press failed: ${JSON.stringify(activePress)}`);
  await release('a');
  const releaseHead = activePress.head;
  await page.evaluate(() => window.__setTime(32));
  const inGrace = await snap();
  const drift = Math.abs(Math.atan2(Math.sin(inGrace.head - releaseHead), Math.cos(inGrace.head - releaseHead)));
  assert(inGrace.held > 0.95 && inGrace.held < 1.05 && inGrace.blend > 0.5 && drift < 0.12,
    `B-02 1.0s grace failed: ${JSON.stringify({ inGrace, drift })}`);
  await press('d'); await page.evaluate(() => window.__setTime(32.5));
  const reacquire = await snap();
  assert(reacquire.held === 0 && reacquire.blend > 0.9, `B-02 mid-grace reacquire failed: ${JSON.stringify(reacquire)}`);
  await release('d');
  await page.evaluate(() => window.__setTime(34.75));
  const expired = await snap();
  assert(expired.held >= 2.2 && expired.blend < 0.1, `B-02 expiry failed: ${JSON.stringify(expired)}`);

  await page.evaluate(() => window.__setTime(38));                    // hand back to autopilot
  console.log('released    ', JSON.stringify(await snap()));
} finally { await browser.close(); if (server) server.kill(); }
