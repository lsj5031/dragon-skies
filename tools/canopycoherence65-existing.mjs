// Run unchanged predecessor assertions on this worktree's assigned port.
// Only the late-decode constructor lookup changes, not its negative controls.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const suite=process.argv[3];
assert(['checks','detail','late-decode'].includes(suite));
let source=readFileSync(new URL(`./canopysource64-${suite}.mjs`,import.meta.url),'utf8');
source=source.replaceAll('http://127.0.0.1:5333','http://127.0.0.1:5335')
 .replace("'./atrium36-browser.mjs'",JSON.stringify(new URL('./atrium36-browser.mjs',import.meta.url).href));
if(suite==='late-decode'){
 const start=source.indexOf("      const moduleURL=");
 const end=source.indexOf("      const proto=",start);
 assert(start>0&&end>start,'exact old identity lookup must exist');
 source=source.slice(0,start)+
  "      const GLTFLoader=g.__canopy64GLTFLoader;\n"+
  "      if(typeof GLTFLoader!=='function')throw Error('Actual factory loader identity missing');\n"+
  source.slice(end);
}
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
