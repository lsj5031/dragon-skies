// Transport-only adapter. Keep original phases, topology, intersections and assertions.
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
const out = resolve(process.argv[2]), historical = process.argv.includes('--historical');
mkdirSync(out, {recursive: true});
assert.equal(process.env.ORIGIN, 'http://127.0.0.1:5326');
const file = new URL('contactvisual42-fold.mjs', import.meta.url), bytes = readFileSync(file);
let source = bytes.toString()
  .replace("from 'puppeteer-core'", `from ${JSON.stringify(import.meta.resolve('puppeteer-core'))}`)
  .replaceAll('5283', '5326')
  .replace("const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');",
    `const root = ${JSON.stringify(new URL('../', import.meta.url).pathname)};`)
  .replace("args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']",
    "protocolTimeout:180000,args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']")
  .replace("await page.waitForFunction('window.__ready');",
    `await page.waitForFunction('window.__ready', {polling:100,timeout:90000});
     await page.evaluate(()=>{
       const r=__three.renderer,draw=r.render.bind(r);
       window.__contactsafeDraw=()=>draw(__three.scene,__three.camera);
       r.render=()=>{};
     });`)
  .replaceAll('await page.screenshot({ path });',
    'await page.evaluate(()=>__contactsafeDraw()); await page.screenshot({ path });');
writeFileSync(resolve(out, 'executed-facility.mjs'), source);
writeFileSync(resolve(out, 'facility-provenance.json'), JSON.stringify({historical,
  originalSha256:createHash('sha256').update(bytes).digest('hex'),
  note:'Only absolute module/root resolution, assigned port5326, protocol timeout and redundant offscreen draws. Original inputs, phases, 1600x900 captures and historical expected-red assertions unchanged.'}, null, 2));
process.argv = ['node', file.pathname, out, ...(historical ? ['--historical'] : [])];
await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
