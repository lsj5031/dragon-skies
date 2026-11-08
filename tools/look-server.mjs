// Look-development server: B's world assets with this branch's A sources.
// Unlike the sealed native-server it does not hash-freeze sources, and it
// serves src/world/collision.js as-is instead of the reviewed proposal.
import { createRequire } from 'node:module';
import { resolve, dirname } from 'node:path';

const A = '/Users/liu/Code/wingsoffire-cg-cglook-20261106';
const B = '/Users/liu/Code/wingsoffire-cg-woodlanddepth71-20261102';
const PORT = Number(process.env.LOOK_PORT ?? 5390);
const require = createRequire(A + '/package.json');
const { createServer } = require('vite');

// A owns the four sealed sources; map.js is ours too so the look branch can
// carry world fixes (shadow participation) without editing the sealed root.
const overrides = new Set([
  'src/main.js', 'src/dragon/dragon.js', 'src/dragon/display.js', 'src/world/collision.js',
  'src/world/map.js',
  // Ocean and clouds are shaders we iterate visually; without this they are
  // served from B and edits to this worktree never reach the renderer.
  'src/world/ocean.js', 'src/world/clouds.js',
  // Sky was never in this list. Edits to this worktree's sky.js were served
  // from B, so pass 88's rim never reached the renderer and read as a no-op.
  'src/world/sky.js',
]);

const server = await createServer({
  root: B,
  configFile: false,
  cacheDir: A + '/.look-cache',
  server: { host: '127.0.0.1', port: PORT, strictPort: true, fs: { allow: [A, B] } },
  plugins: [{
    name: 'look-source-overrides',
    enforce: 'pre',
    resolveId(id, importer) {
      const clean = id.split('?')[0];
      const p = clean.startsWith('/src/') ? B + clean
        : clean.startsWith('.') && importer ? resolve(dirname(importer.split('?')[0]), clean)
        : clean;
      for (const root of [A, B]) {
        if (!p.startsWith(root + '/src/')) continue;
        const rel = p.slice(root.length + 1);
        if (overrides.has(rel)) return A + '/' + rel;
        if (importer?.split('?')[0] === A + '/src/main.js' && rel.startsWith('src/world/') && rel !== 'src/world/subject-camera.js') {
          return B + '/' + rel;
        }
      }
      return null;
    },
  }],
});

await server.listen();
console.log(JSON.stringify({ port: PORT, A, B }));
for (const sig of ['SIGTERM', 'SIGINT']) {
  process.once(sig, async () => { await server.close(); process.exit(0); });
}
