import { readdirSync, statSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';

// Workers caps a single asset at 25 MiB. Trial bundles in public/ exceed it - a
// 76 MB provenance archive and a 35 MB scan - and one oversized file rejects the
// whole prebuilt deploy, so drop them here and print what cannot ship.
const root = new URL('../.cloudflare/output/v0/workers/default/assets/', import.meta.url);
const limit = 25 * 1024 * 1024;
const walk = (dir) => {
  let freed = 0, removed = 0;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      const r = walk(p);
      freed += r.freed; removed += r.removed;
      continue;
    }
    const size = statSync(p).size;
    if (size <= limit) continue;
    unlinkSync(p);
    freed += size; removed++;
    console.log(`pruned ${p} (${(size / 1048576).toFixed(1)} MiB)`);
  }
  return { freed, removed };
};
const { freed, removed } = walk(root.pathname);
console.log(`pruned ${removed} file(s), ${(freed / 1048576).toFixed(1)} MiB`);
