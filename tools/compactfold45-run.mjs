/** Reuse fold44 facilities; adapt transport and opt-in only, not gate semantics. */
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';

const kind = process.argv[2], out = resolve(process.argv[3]);
assert(['trial', 'exact12', 'sweep237', 'lifecycle', 'head'].includes(kind));
mkdirSync(out, { recursive: true });
writeFileSync(resolve(out, 'trial-source.js'),
  readFileSync(new URL('../src/assettrial/compactfold45.js', import.meta.url)));
const gate = ['exact12', 'sweep237'].includes(kind);
const name = `foldsilhouette44-${gate ? 'gates' : kind}.mjs`;
const bytes = readFileSync(new URL(name, import.meta.url));
let source = bytes.toString()
  .replaceAll('5287', '5289')
  .replaceAll("'./atrium36-browser.mjs'", JSON.stringify(new URL('atrium36-browser.mjs', import.meta.url).href));
// Resolve only executable URL expressions, not the gate adapter's quoted
// search patterns for import.meta.url in the original source.
source = source.replace(/new URL\(([^()\n]*),\s*import\.meta\.url\)/g,
  'new URL($1,facilityURL)')
  .replaceAll("import.meta.resolve('puppeteer-core')", JSON.stringify(import.meta.resolve('puppeteer-core')));
source = `const facilityURL = ${JSON.stringify(new URL(name, import.meta.url).href)};\n` + source;
if (kind === 'trial') {
  source = source.replaceAll('foldsilhouette44.html', 'compactfold45.html')
    .replace("['baseline','candidate']", "['baseline','candidate','fold44']")
    .replace("(mode === 'candidate' ? '&fold=layered' : '')",
      "(mode === 'candidate' ? '&fold=compact' : mode === 'fold44' ? '&fold=layered' : '')")
    .replace("'src/assettrial/foldsilhouette44.js',", "'src/assettrial/foldsilhouette44.js','src/assettrial/compactfold45.js','src/assettrial/compactfold45-entry.js','tools/compactfold45-run.mjs',")
    .replace('enabled:__foldsilhouette44.state.enabled,',
      `enabled:__foldsilhouette44.state.enabled,
      wingBounds:d.wings.map(w=>{
        const box=new __three.THREE.Box3();
        for(const m of [w.mem,w.memArm,w.lead,...w.fingers]){
          m.geometry.computeBoundingBox();box.union(m.geometry.boundingBox);
        }
        return {min:box.min.toArray(),max:box.max.toArray(),size:box.getSize(new __three.THREE.Vector3()).toArray()};
      }),`);
} else {
  source = source.replaceAll('/src/assettrial/foldsilhouette44.js', '/src/assettrial/compactfold45.js')
    .replaceAll('createFoldSilhouetteTrial', 'createCompactFoldTrial')
    .replaceAll('../src/assettrial/foldsilhouette44.js', '../src/assettrial/compactfold45.js');
}
process.env.ORIGIN = 'http://127.0.0.1:5289';
process.argv = ['node', name, out, ...(gate ? [kind] : []),
  ...(process.argv.includes('--candidate') ? ['--candidate'] : []),
  ...(process.argv.includes('--combined') ? ['--combined'] : [])];
writeFileSync(resolve(out, 'facility-provenance.json'), JSON.stringify({
  facility: name, sha256: createHash('sha256').update(bytes).digest('hex'),
  note: 'Port5289, absolute module resolution, compact opt-in, third fold44 diagnostic. Existing gate files untouched.',
}, null, 2));
writeFileSync(resolve(out, 'executed-facility.mjs'), source);
await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
