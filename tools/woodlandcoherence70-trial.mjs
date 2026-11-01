// Retain all existing matched-state and disposal assertions, isolate port/opt-in.
import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodlandlod69-trial.mjs',import.meta.url),'utf8');
source=source.replaceAll('5343','5345')
 .replaceAll('woodland69:true','woodland70:true')
 .replaceAll('woodland68:true','woodland69:true')
 .replaceAll('before68','before69')
 .replaceAll('import.meta.url',JSON.stringify(import.meta.url));
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
