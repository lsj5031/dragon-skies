/** Settled CC0 asset lifecycle check: success path, documented failure path.
 * Headless, port 5181 only. Asserts diagnostics surface (no swallowed errors),
 * deterministic fallback stays active on failure, and no shader/page errors. */
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const out = resolve(process.argv[2] || '.');
mkdirSync(out, { recursive: true });
const launch = () => puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--enable-gpu', '--use-angle=metal'], protocolTimeout: 120000,
});

async function runCase(suffix, expectHdri) {
  const browser = await launch();
  const consoleMsgs = [];
  const pageErrors = [];
  try {
    const p = await browser.newPage();
    p.on('console', m => { if (['warn', 'warning', 'error'].includes(m.type())) consoleMsgs.push(m.text()); });
    p.on('pageerror', e => pageErrors.push(e.message));
    await p.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
    await p.goto(`http://127.0.0.1:5181/?q=high${suffix}`, { waitUntil: 'networkidle0' });
    await p.waitForFunction('window.__ready === true');
    await p.evaluate(async () => {
      if (window.__renderingReadyPromise) {
        await Promise.race([window.__renderingReadyPromise, new Promise(r => setTimeout(r, 8000))]);
      }
    });
    const result = await p.evaluate(() => {
      const { scene, renderer } = window.__three;
      return {
        status: window.__cc0EnvStatus ?? null,
        hasEnv: !!scene.environment,
        envMapping: scene.environment?.mapping ?? null,
        counts: { ...renderer.info.memory, programs: renderer.info.programs.length },
      };
    });
    const envWarns = consoleMsgs.filter(m => m.includes('[environment]'));
    assert.equal(result.status.hdri, expectHdri, `HDRI status must be ${expectHdri}`);
    assert(result.hasEnv, 'scene.environment must stay active (real or fallback)');
    assert.equal(result.envMapping, 306, 'environment must be CubeUVReflectionMapping (PMREM output)');
    for (const k of ['diff', 'nor_gl', 'arm']) {
      assert.equal(result.status.rocks[k], 'loaded', `rock map ${k} must load`);
    }
    assert.deepEqual(pageErrors, [], 'no page errors');
    const glErrors = consoleMsgs.filter(m => m.includes('GL_INVALID'));
    assert.deepEqual(glErrors, [], 'no WebGL error diagnostics (no live-texture resizes)');
    if (expectHdri === 'loaded') {
      assert.equal(envWarns.length, 0, `success path must not warn, got: ${envWarns.join(' | ')}`);
      assert.equal(result.counts.textures, 6, 'settled texture count must stay at 6 after swap+dispose');
    } else {
      assert.equal(envWarns.length, 1, `failure path must surface exactly one diagnostic, got ${envWarns.length}`);
      assert(envWarns[0].includes('deterministic fallback'), 'diagnostic must name the fallback');
    }
    console.log(JSON.stringify({ case: expectHdri, ...result, envWarns: envWarns.length }));
    return result;
  } finally {
    await browser.close();
  }
}

const loaded = await runCase('', 'loaded');
const failed = await runCase('&envfail=1', 'failed');
writeFileSync(`${out}/env-lifecycle.json`, JSON.stringify({ loaded, failed }, null, 2));
console.log(JSON.stringify({ passed: true }));
