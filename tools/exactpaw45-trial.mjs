import { readFileSync } from 'node:fs';
// Reuse every original ordered observation and strict contact gate.
const source = readFileSync(new URL('./stancefeedback44-trial.mjs', import.meta.url), 'utf8')
  .replaceAll('5286', '5288').replaceAll('stancefeedback44', 'exactpaw45')
  .replace("new URL('./plantedstance43-trial.mjs', import.meta.url)",
    `new URL(${JSON.stringify(new URL('./plantedstance43-trial.mjs', import.meta.url).href)})`)
  .replace("new URL('./atrium36-browser.mjs', import.meta.url)",
    `new URL(${JSON.stringify(new URL('./atrium36-browser.mjs', import.meta.url).href)})`)
  .replace("new URL('../', import.meta.url)",
    `new URL(${JSON.stringify(new URL('../', import.meta.url).href)})`);
await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
