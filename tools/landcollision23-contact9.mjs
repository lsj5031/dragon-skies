import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

// Reuse the exact retained common-south fixtures, route order and assertions.
// Adapter only: 5214 -> owned 5244, headless software rendering, module base.
const root = resolve(new URL('..', import.meta.url).pathname);
let source = readFileSync(new URL('./contact9-clearance.mjs', import.meta.url), 'utf8');
for (const [from, to] of [
  ["from 'puppeteer-core'", `from ${JSON.stringify(import.meta.resolve('puppeteer-core'))}`],
  ["resolve(new URL('..', import.meta.url).pathname)", JSON.stringify(root)],
  ["http://127.0.0.1:5214", "http://127.0.0.1:5244"],
  ["'--enable-gpu', '--use-angle=metal'", "'--use-angle=swiftshader', '--enable-unsafe-swiftshader'"],
  ["__pause(true); await __world.collision.assetsReady;", `const renderer = __three.renderer, draw = renderer.render.bind(renderer);
    window.__southDraw = () => draw(__three.scene, __three.camera);
    renderer.render = () => {};
    __pause(true); await __world.collision.assetsReady;`],
  ["renderer.render(scene, camera);", "__southDraw();"],
]) {
  assert(source.includes(from), `Adapter anchor missing: ${from}`);
  source = source.replace(from, to);
}
process.env.ONLY = 'original-south-0,original-south-1,original-south-2';
await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
