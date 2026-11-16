/**
 * Startup regression: the dragon's display must commit.
 *
 * 5d0e648 let a clear-frame collision history with no measured covers opt in to
 * the posed-body envelope. `useAcceptedPoseTransaction` then threw on the next
 * call, and display.js turns that catch into a permanent failure — so the
 * simulation kept flying an invisible animal and the chase camera never left
 * its boot pose. The tour still "started"; it just had nothing to show.
 *
 * This boots the real dev page over water (the failing case), waits for the
 * first frame, and requires a committed display, an attached mesh group and a
 * camera tracking it. It then advances the fixed-step simulation and checks the
 * display follows the flight position. Any failure exits non-zero.
 *
 *   node tools/display-boot.mjs [--timeout=20000]
 */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const args = process.argv.slice(2);
const timeout = Number(args.find((a) => a.startsWith('--timeout='))?.slice(10) ?? 20000);
const port = Number(process.env.PORT ?? 5398);

const ping = async () => { try { return (await fetch(`http://127.0.0.1:${port}/`)).ok; } catch { return false; } };
let server = null;
if (!(await ping())) {
  server = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { stdio: 'ignore' });
  let ready = false;
  for (let i = 0; i < 80; i++) {
    await new Promise((r) => setTimeout(r, 250));
    if (await ping()) { ready = true; break; }
  }
  if (!ready) throw new Error('Vite did not start');
}

const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const round = (n) => Math.round(n * 100) / 100;
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal', '--window-size=1200,700'],
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 700, deviceScaleFactor: 1 });
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await page.goto(`http://127.0.0.1:${port}/?q=high`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction('window.__ready === true', { timeout: 120000 });
  // The display commits asynchronously once collision assets are ready.
  await page.waitForFunction(
    '!!window.__dragon?.instance?._displayState || !!window.__displayError',
    { timeout },
  );

  const boot = await page.evaluate(() => {
    const inst = window.__dragon?.instance;
    return {
      displayState: !!inst?._displayState,
      displayLocked: !!inst?._displayLocked,
      displayError: window.__displayError ?? null,
      groupChildren: inst?._displayGroup?.children.length ?? 0,
      groupInScene: !!inst?._displayGroup && inst._displayGroup.parent === window.__three?.scene,
      displayPosition: inst?._displayState?.position.toArray() ?? null,
      flightPosition: inst?.flight.position.toArray() ?? null,
      cameraPosition: window.__three?.camera.position.toArray() ?? null,
      cameraMode: window.__three?.camRig?.mode ?? null,
    };
  });

  const after = await page.evaluate(() => {
    window.__setTime(30);
    const inst = window.__dragon.instance;
    return {
      displayState: !!inst._displayState,
      displayLocked: !!inst._displayLocked,
      displayError: window.__displayError ?? null,
      displayPosition: inst._displayState?.position.toArray() ?? null,
      flightPosition: inst.flight.position.toArray() ?? null,
    };
  });

  const cameraDistance = boot.cameraPosition && boot.flightPosition
    ? round(distance(boot.cameraPosition, boot.flightPosition)) : null;
  const followError = boot.flightPosition && after.flightPosition
    ? round(distance(boot.flightPosition, after.flightPosition)) : null;
  const displayFollowError = after.displayPosition && after.flightPosition
    ? round(distance(after.displayPosition, after.flightPosition)) : null;
  const problems = [];
  if (boot.displayError) problems.push(`display threw: ${boot.displayError.message}`);
  if (!boot.displayState) problems.push('display never committed');
  if (!boot.displayLocked) problems.push('display lock never engaged');
  if (boot.groupChildren === 0) problems.push('display group has no meshes');
  if (!boot.groupInScene) problems.push('display group is not in the scene');
  if (boot.cameraMode !== 'cinematic') problems.push(`camera mode is ${boot.cameraMode}`);
  if (!(cameraDistance > 2 && cameraDistance < 200)) problems.push(`camera is ${cameraDistance} m from the dragon`);
  if (pageErrors.length) problems.push(`page errors: ${pageErrors.join('; ')}`);
  if (!after.displayState) problems.push('display stopped after simulation');
  if (after.displayError) problems.push(`display threw after simulation: ${after.displayError.message}`);
  if (displayFollowError !== null && displayFollowError > 0.5) problems.push(`display is ${displayFollowError} m behind flight`);
  if (!(followError > 1)) problems.push('dragon did not move during the 30 s simulation');

  const summary = {
    url: `http://127.0.0.1:${port}/?q=high`,
    boot: { ...boot, cameraDistance },
    after: { ...after, followError, displayFollowError },
    pageErrors,
    problems,
    pass: problems.length === 0,
  };
  console.log(JSON.stringify(summary, null, 2));
  if (problems.length) {
    console.error(`display boot: FAIL — ${problems.join('; ')}`);
    process.exitCode = 1;
  } else {
    console.log(`display boot: PASS — committed, ${boot.groupChildren} meshes, camera ${cameraDistance} m, display tracks flight`);

  }
} finally {
  await browser.close();
  if (server) server.kill();
}
