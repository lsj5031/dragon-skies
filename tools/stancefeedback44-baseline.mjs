// Transport-only adapter. Original assertions, dimensions and state capture stay intact.
import { readFileSync } from 'node:fs';
const source = readFileSync(new URL('./plantedstance43-trial.mjs', import.meta.url), 'utf8')
  .replaceAll('5285', '5286')
  .replace("from './atrium36-browser.mjs'", `from ${JSON.stringify(new URL('./atrium36-browser.mjs', import.meta.url).href)}`)
  .replace("new URL('../'+p,import.meta.url)", `new URL(p,${JSON.stringify(new URL('../', import.meta.url).href)})`);
await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
