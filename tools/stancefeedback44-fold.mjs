// Exact current twelve-phase gates, no historical sweep or gate edits.
import { readFileSync } from 'node:fs';
const source=readFileSync(new URL('./plantedstance43-fold.mjs',import.meta.url),'utf8')
  .replace("from 'puppeteer-core'",`from ${JSON.stringify(import.meta.resolve('puppeteer-core'))}`)
  .replaceAll('5285','5286')
  .replaceAll('plantedstance43','stancefeedback44')
  .replaceAll('installPlantedStance','installStanceFeedback')
  .replace('const rows = [];', `let progress=Date.now();
const watchdog=setInterval(()=>{if(Date.now()-progress>480000)void browser.close();},10000);
watchdog.unref();
const rows = [];`)
  .replace('rows.push(row);','rows.push(row); progress=Date.now();')
  .replace('finally { await browser.close(); }','finally { clearInterval(watchdog); await browser.close(); }');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
