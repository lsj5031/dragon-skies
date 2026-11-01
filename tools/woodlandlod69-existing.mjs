// Reuse focused assertions unchanged, selecting only this bounded opt-in and port.
import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodlanddepth68-existing.mjs',import.meta.url),'utf8');
source=source.replaceAll('5341','5343').replaceAll('woodland68:true','woodland69:true')
 .replace("page.click('#depth')","page.click('#lod')")
 .replaceAll('import.meta.url',JSON.stringify(import.meta.url));
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
