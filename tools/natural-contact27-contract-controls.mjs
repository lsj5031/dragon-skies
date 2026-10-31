import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

// Never rewrite the archived evidence. Mutate isolated copies only.
const archive = resolve(process.argv[2]);
const baseline = JSON.parse(readFileSync(resolve(archive, 'baseline.json')));
const observed = JSON.parse(readFileSync(resolve(archive, 'observed.json')));
const scratch = mkdtempSync(resolve(new URL('..', import.meta.url).pathname, '.natural-contract28-'));
try {
  writeFileSync(resolve(scratch, 'baseline.json'), JSON.stringify(baseline));
  const run = error => {
    writeFileSync(resolve(scratch, 'observed.json'), JSON.stringify({ ...observed, status: 'ERROR', error }));
    return spawnSync(process.execPath, [new URL('./natural-contact27-regression.mjs', import.meta.url).pathname,
      scratch], { encoding: 'utf8' });
  };
  const missing = `Error: ENOENT: no such file or directory, open '${resolve(scratch, 'baseline.json')}'\n` +
    '    at /trusted/tools/natural-contact27.mjs:292:33';
  assert.equal(run(missing).status, 0, 'exact complete evidence reconciles only the missing baseline');
  for (const error of ['Error: unrelated decode failure', missing.replace('baseline.json', 'unrelated.json'),
    missing.replace('natural-contact27.mjs', 'unrelated.mjs')]) {
    const rejected = run(error);
    assert.notEqual(rejected.status, 0);
    assert(rejected.stderr.includes('only the archived missing-baseline comparison error'));
  }
  console.log('PASS exact missing-baseline reconciliation; unrelated error/path/stack rejected');
} finally { rmSync(scratch, { recursive: true }); }
