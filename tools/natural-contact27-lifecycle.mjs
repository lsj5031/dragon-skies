import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

// Execute the maintained eight-mode regression, changing only its local origin.
const root = resolve(new URL('..', import.meta.url).pathname);
const source = readFileSync(resolve(root, 'tools/natural-vignette-regression.mjs'), 'utf8');
if (!source.includes('http://127.0.0.1:5249/')) throw Error('Lifecycle origin contract changed');
const run = spawnSync(process.execPath, ['--input-type=module', '--eval',
  source.replaceAll('http://127.0.0.1:5249/', `${process.env.NATURAL_CONTACT_ORIGIN ?? 'http://127.0.0.1:5252'}/`),
  'natural-contact27-lifecycle', resolve(process.argv[2])], { cwd: root, stdio: 'inherit', timeout: 240000 });
if (run.error) throw run.error;
process.exit(run.status ?? 1);
