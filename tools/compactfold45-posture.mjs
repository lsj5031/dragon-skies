/** Existing spatial posture adversary with only the per-instance trial added. */
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const out = resolve(process.argv[2]);
mkdirSync(out, { recursive: true });
const bytes = readFileSync(new URL('arttest.mjs', import.meta.url));
let source = bytes.toString()
  .replaceAll("from 'three'", `from ${JSON.stringify(import.meta.resolve('three'))}`)
  .replaceAll("from '../src/dragon/flight.js'", `from ${JSON.stringify(new URL('../src/dragon/flight.js', import.meta.url).href)}`)
  .replaceAll("from '../src/dragon/anatomy.js'", `from ${JSON.stringify(new URL('../src/dragon/anatomy.js', import.meta.url).href)}`)
  .replace('const rig = new DragonRig();', 'const rig = new DragonRig(); createCompactFoldTrial({rig}).setEnabled(true);');
source = `import {createCompactFoldTrial} from ${JSON.stringify(new URL('../src/assettrial/compactfold45.js', import.meta.url).href)};\n` + source;
writeFileSync(resolve(out, 'executed-posture.mjs'), source);
writeFileSync(resolve(out, 'provenance.json'), JSON.stringify({
  source: 'tools/arttest.mjs', sha256: createHash('sha256').update(bytes).digest('hex'),
  trialSha256: createHash('sha256').update(readFileSync(new URL('../src/assettrial/compactfold45.js', import.meta.url))).digest('hex'),
  note: 'Absolute imports and instance opt-in only. Original spatial/continuity thresholds unchanged.',
}, null, 2));
await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
