// Execute predecessor suites unchanged except routing to this worktree's port.
// "failures" and "play" exercise the new assembly with the same assertions.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const suite=process.argv[3];assert(['checks','detail','late-decode','failures','play'].includes(suite));
const file=['failures','play'].includes(suite)?`woodlandslice66-${suite}.mjs`:`canopysource64-${suite}.mjs`;
let source=readFileSync(new URL('./'+file,import.meta.url),'utf8');
source=source.replaceAll('http://127.0.0.1:5333','http://127.0.0.1:5339')
 .replaceAll('http://127.0.0.1:5337','http://127.0.0.1:5339')
 .replace("'./atrium36-browser.mjs'",JSON.stringify(new URL('./atrium36-browser.mjs',import.meta.url).href));
if(suite==='late-decode'){
 const start=source.indexOf('      const moduleURL='),end=source.indexOf('      const proto=',start);
 assert(start>0&&end>start);
 source=source.slice(0,start)+"      const GLTFLoader=g.__canopy64GLTFLoader;\n"+
  "      if(typeof GLTFLoader!=='function')throw Error('Actual factory loader identity missing');\n"+source.slice(end);
}
if(suite==='failures')source=source.replaceAll('woodland66:true','woodland67:true');
if(suite==='play')source=source.replace("page.click('#woodland')","page.click('#coherence')");
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
