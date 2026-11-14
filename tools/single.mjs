#!/usr/bin/env node
/**
 * One-file artifact, after wok-ing-dead's scripts/single/build.mjs.
 *
 * The shipped build stays hashed assets for Cloudflare. This writes
 * dist-single/dragon-skies.html: one HTML file with the module, the CSS and
 * every Vite asset inlined (the HDRI and rock maps become data: URLs), so the
 * page opens from file:// with no server and no network.
 *
 * Scope is the default world. Trial paths gated behind import.meta.env.DEV
 * (asset-trial-kit23, courtyard35, ...) are not part of a production build and
 * keep their public URLs; they are opt-in studies, not the artifact.
 */
import { build } from 'vite';
import { readFile, writeFile, mkdir, rm, stat, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const work = path.join(root, '.single');
const out = path.join(root, 'dist-single');

await rm(work, { recursive: true, force: true });
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

await build({
  root,
  configFile: false,
  base: './',
  publicDir: false,
  logLevel: 'warn',
  build: {
    outDir: work,
    emptyOutDir: true,
    copyPublicDir: false,
    // Everything below this is base64 in the bundle. The HDRI is 1.3 MB and
    // the rock maps are ~3-4 MB each, so this has to clear them.
    assetsInlineLimit: 64 * 1024 * 1024,
    cssCodeSplit: false,
    sourcemap: false,
    target: 'es2022',
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});

let html = await readFile(path.join(work, 'index.html'), 'utf8');

const readBuilt = (url) => readFile(path.join(work, url.replace(/^\.?\//, '')), 'utf8');

const MIME = {
  '.bin': 'application/octet-stream', '.gltf': 'model/gltf+json', '.glb': 'model/gltf-binary',
  '.hdr': 'application/octet-stream', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.png': 'image/png', '.webp': 'image/webp',
};

/**
 * Vite inlines most `new URL(..., import.meta.url)` assets at this limit, but
 * a `.bin` buffer still comes out as a hashed file. The artifact is one file,
 * so anything left in assets/ is turned into a data URL in place: the module
 * string is the only place that names it.
 */
const inlineLeftoverAssets = async (js) => {
  let names = [];
  try { names = await readdir(path.join(work, 'assets')); } catch { return js; }
  for (const name of names) {
    if (name.endsWith('.js') || name.endsWith('.css')) continue;
    const bytes = await readFile(path.join(work, 'assets', name));
    const mime = MIME[path.extname(name).toLowerCase()] ?? 'application/octet-stream';
    const url = `data:${mime};base64,${bytes.toString('base64')}`;
    js = js.split(name).join(url);
  }
  return js;
};

for (const match of [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/g)]) {
  if (!/type="module"/.test(match[0])) continue;
  const js = (await inlineLeftoverAssets(await readBuilt(match[1])))
    .replace(/<\/script/gi, '<\\/script');
  // Function form: minified JS is full of `$&`/`$'`, which a string replacement
  // would expand instead of inserting literally.
  html = html.replace(match[0], () => `<script type="module">\n${js}\n</script>`);
}

for (const match of [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g)]) {
  const css = await readBuilt(match[1]);
  html = html.replace(match[0], () => `<style>\n${css}\n</style>`);
}

// Vite preloads the chunks it no longer emits.
html = html.replace(/<link\b[^>]*rel="modulepreload"[^>]*>\s*/g, '');

// Only tags can need a request; `src="${n}"` inside the inlined module is
// app code building a URL, not a reference this file failed to inline.
const external = [...html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="([^"]+)"/g)]
  .map((m) => m[1])
  .filter((u) => !/^(data:|https?:)/.test(u));
if (external.length) {
  console.error('external references remain:', [...new Set(external)].slice(0, 10));
  process.exitCode = 1;
}

const target = path.join(out, 'dragon-skies.html');
await writeFile(target, html);
const bytes = (await stat(target)).size;
console.log(`wrote ${path.relative(root, target)}  ${(bytes / 1024 / 1024).toFixed(1)} MB`);
