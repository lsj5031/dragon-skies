import { build } from 'vite';
import { cp } from 'node:fs/promises';

// Preserve acquired trial bundles locally without silently shipping 59 MB of
// studies, the unselected 1.26M-triangle coast scan, or incomplete fir metadata.
await build({ build: { copyPublicDir: false } });
await cp(new URL('../public/cg-dragon/', import.meta.url),
  new URL('../dist/cg-dragon/', import.meta.url), { recursive: true });
await cp(new URL('../src/world/assets/namaqualand_boulder_02/PROVENANCE.json', import.meta.url),
  new URL('../dist/namaqualand-provenance.json', import.meta.url));
