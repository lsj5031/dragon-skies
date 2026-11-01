// Existing matched-state, lifecycle, source-alpha and exact disposal gates.
import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodlandlod69-trial.mjs',import.meta.url),'utf8');
source=source.replaceAll('5343','5349')
 .replace("new URL('./atrium36-browser.mjs',import.meta.url).href",
  "new URL('./woodlanddepth71-browser.mjs',import.meta.url).href")
 .replaceAll('woodland69:true','woodland71:true')
 .replaceAll('woodland68:true','woodland70:true')
 .replaceAll('before68','before70')
 .replaceAll('import.meta.url',JSON.stringify(import.meta.url));
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
