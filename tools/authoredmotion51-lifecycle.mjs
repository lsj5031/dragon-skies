import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const source=readFileSync(new URL('./authoredwing50-lifecycle.mjs',import.meta.url),'utf8')
  .replaceAll("'./atrium36-browser.mjs'",JSON.stringify(new URL('./atrium36-browser.mjs',import.meta.url).href))
  .replaceAll('5301','5303').replaceAll('authoredwing50','authoredmotion51')
  .replaceAll('createAuthoredWingTrial','createAuthoredMotionTrial');
writeFileSync(resolve(out,'executed-lifecycle.mjs'),source);
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
