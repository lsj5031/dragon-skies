import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodlanddepth68-existing.mjs',import.meta.url),'utf8');
source=source.replaceAll('5341','5349').replaceAll('woodland68:true','woodland71:true')
 .replace("new URL('./atrium36-browser.mjs',import.meta.url).href",
  "new URL('./woodlanddepth71-browser.mjs',import.meta.url).href")
 .replaceAll("'#depth'","'#compact'")
 .replaceAll('import.meta.url',JSON.stringify(import.meta.url));
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
console.log(JSON.stringify({harnessModuleComplete:true,activeResources:process.getActiveResourcesInfo()}));
