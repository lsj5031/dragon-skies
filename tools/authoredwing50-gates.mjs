/** Preserve every existing exact12 phase, intersection cut and assertion. */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const facility=new URL('foldsilhouette44-gates.mjs',import.meta.url);
let source=readFileSync(facility,'utf8')
  .replaceAll('5287','5301')
  .replace("const out=resolve(process.argv[2]),kind=process.argv[3],candidate=process.argv.includes('--candidate');",
    "const out=resolve(process.argv[2]),kind='exact12',candidate=false;")
  .replace(/new URL\(([^()\n]*),\s*import\.meta\.url\)/g,'new URL($1,facilityURL)')
  .replaceAll("import.meta.resolve('puppeteer-core')",JSON.stringify(import.meta.resolve('puppeteer-core')));
source=source.replace('source=source.replaceAll(\'await page.screenshot(\', \'await capture(\');',`
source=source.replaceAll('await page.screenshot(', 'await capture(');
source=source.replace("'/?q=high'", "'/?q=high&wingAsset=cethiel'");
source=source.replace("await page.waitForFunction('window.__ready', {polling:100});",
  "await page.waitForFunction('window.__ready', {polling:100}); await page.evaluate(async()=>{await __authoredWing50.ready; if(__authoredWing50.state.status!=='loaded')throw Error('Authored asset unavailable');});");
`);
source=`const facilityURL=${JSON.stringify(facility.href)};\n`+source;
writeFileSync(resolve(out,'executed-gates.mjs'),source);
process.argv=['node','authoredwing50-gates',out,'exact12'];
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
