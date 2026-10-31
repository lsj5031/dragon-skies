import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const root = new URL('..', import.meta.url).pathname;
const trusted = execFileSync('git', ['-C', root, 'show', '1163122:src/world/collision.js'], { encoding: 'utf8' });
let script = readFileSync(new URL('./contact9-bounds-regression.mjs', import.meta.url), 'utf8')
  .replace("from 'three'", `from ${JSON.stringify(import.meta.resolve('three'))}`)
  .replaceAll("import.meta.resolve('three')", JSON.stringify(import.meta.resolve('three')))
  .replace("const root = new URL('..', import.meta.url).pathname;", `const root=${JSON.stringify(root)};`);
const run = source => import('data:text/javascript;base64,' +
  Buffer.from(source + '\n//# sourceURL=bodycalibration40-parity-case.mjs').toString('base64'));
let reproduced = false;
try {
  await run(script.replace("readFileSync(new URL('../src/world/collision.js', import.meta.url), 'utf8')",
    JSON.stringify(trusted)));
} catch (error) {
  assert.equal(error.code, 'ERR_ASSERTION');
  reproduced = true;
  console.log('Trusted 1163122 reproduces legacy 6efe47e closure comparison failure.');
}
assert(reproduced);
await run(script.replace('6efe47e4cbd9097a288e87cd010167671ccb7b68',
  '1163122c87a9c7bc595d0f0955e5fe56dfd89daa')
  .replace("readFileSync(new URL('../src/world/collision.js', import.meta.url), 'utf8')",
    `readFileSync(${JSON.stringify(root + 'src/world/collision.js')},'utf8')`));
