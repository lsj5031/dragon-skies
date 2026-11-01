import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodlanddepth68-existing.mjs',import.meta.url),'utf8');
source=source.replaceAll('5341','5345').replaceAll('woodland68:true','woodland70:true')
 .replace("page.click('#depth')","page.click('#vista')")
 .replace('last=Date.now();drained.push(i+1);',
  "last=Date.now();drained.push(i+1);if((i+1)%6===0)await ordered('turn-step-'+String(i+1).padStart(2,'0'));")
 .replaceAll('import.meta.url',JSON.stringify(import.meta.url));
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
