import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const root = new URL('../', import.meta.url);
const provenance = JSON.parse(readFileSync(new URL('public/dragon32-cethiel/PROVENANCE.json', root)));
assert.equal(provenance.license, 'CC0-1.0');
assert.equal(provenance.cost, 0);
assert.equal(provenance.files.length, 12);
for (const file of provenance.files) {
  const bytes = readFileSync(new URL(`public/dragon32-cethiel/${file.path}`, root));
  assert.equal(bytes.length, file.bytes);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), file.sha256);
  assert.equal(file.license, 'CC0-1.0');
}
for (const path of ['src/dragon/dragon.js', 'src/dragon/flight.js', 'src/dragon/parts.js',
  'src/world/map.js', 'src/world/collision.js', 'src/world/tokyo-scene-trial.js', 'package.json', 'package-lock.json']) {
  const base = execFileSync('git', ['-C', root.pathname, 'show', `fc5b2e27f06cce64f911023bfaf9bcde7b37ec73:${path}`]);
  assert(base.equals(readFileSync(new URL(path, root))), `protected source unchanged: ${path}`);
}
const scan = directory => {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = new URL(entry.name + (entry.isDirectory() ? '/' : ''), directory);
    if (entry.isDirectory()) scan(path);
    else {
      assert(!/dragon32|Collada|\.dae$|\.blend$|dragon_oga/.test(entry.name), `production asset exclusion: ${path}`);
      if (/\.(html|js)$/.test(path.pathname)) {
        const source = readFileSync(path, 'utf8');
        assert(!source.includes('dragon32') && !source.includes('ColladaLoader') &&
          !source.includes('__dragonAssetTrial'), `production source exclusion: ${path}`);
      }
    }
  }
};
scan(new URL('dist/', root));
console.log(JSON.stringify({ passed: true, acquiredFiles: 12, protectedSources: 8,
  productionExcluded: true, archiveSHA256: provenance.files.find(f => f.path === 'dragon_oga.zip').sha256 }));
