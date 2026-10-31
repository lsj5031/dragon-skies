import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { candidateChecks } from './cameraverify40-checks.mjs';

// Own-origin adapter, not an edit or relaxation of an inherited test.
assert.equal(process.env.ORIGIN, 'http://127.0.0.1:5279');
const kind = process.argv[2];
assert(['regression', 'trial'].includes(kind));
const out = resolve(process.argv[3]); mkdirSync(out, { recursive: true });
const url = new URL(`./framing39-${kind}.mjs`, import.meta.url);
const hash = b => createHash('sha256').update(b).digest('hex');
let source = readFileSync(url, 'utf8');
const expected = {
  regression: 'dcf7ef5a3d39c65529fddc207b80652b50ff73dd07198990d497bb336b491546',
  trial: '246207e7c4dfd5f8c460226b2199debfbaff39ad59a3f8127bc06429fda4e0ca',
};
assert.equal(hash(source), expected[kind], 'exact inherited corrected-warmup source');
assert.equal(hash(readFileSync(new URL('./atrium36-browser.mjs', import.meta.url))),
  '4cac07b00c4558d504f08fbd7dd7557225f105e8b2947cf2febcc267e55bca5b');
const replaceOnce = (a, b) => {
  assert.equal(source.split(a).length, 2, `unique adapter site: ${a}`);
  source = source.replace(a, b);
};
replaceOnce("'http://127.0.0.1:5276'", "'http://127.0.0.1:5279'");
source = source.replaceAll('import.meta.url', JSON.stringify(url.href));
if (kind === 'regression') {
  replaceOnce("'./atrium36-browser.mjs'", JSON.stringify(new URL('./atrium36-browser.mjs', import.meta.url).href));
} else {
  replaceOnce("'puppeteer-core'", JSON.stringify(pathToFileURL(createRequire(import.meta.url).resolve('puppeteer-core')).href));
  // Observation only: record the actual projection as well as the original path.
  replaceOnce('body: f.position.toArray(), heading:', 'near: camera.near, fov: camera.fov, aspect: camera.aspect, body: f.position.toArray(), heading:');
  replaceOnce("    run.interfaces = await page.evaluate(",
    `    if (mode === 'candidate') { run.candidate40 = await (${candidateChecks.toString()})(page, out, run.resetIndex); save(); }\n    run.interfaces = await page.evaluate(`);
}
writeFileSync(resolve(out, 'adapted-harness.mjs'), source);
writeFileSync(resolve(out, 'adapter-provenance.json'), JSON.stringify({
  origin: process.env.ORIGIN, inherited: url.href, inheritedSHA256: expected[kind],
  adaptedSHA256: hash(source), adapterSHA256: hash(readFileSync(new URL(import.meta.url))),
  checksSHA256: hash(readFileSync(new URL('./cameraverify40-checks.mjs', import.meta.url))),
  changes: ['explicit isolated own origin', 'absolute module resolution preserving inherited root',
    ...(kind === 'trial' ? ['projection observation', 'additional candidate assertions, no removed original gates'] : [])],
}, null, 2));
process.argv = [process.argv[0], url.pathname, out];
await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
