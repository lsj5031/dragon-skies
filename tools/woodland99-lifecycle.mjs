import {readFileSync} from 'node:fs';
let adapter=readFileSync(new URL('./woodland98-lifecycle.mjs',import.meta.url),'utf8');
adapter=adapter.replace("new URL('./woodland88-lifecycle.mjs',import.meta.url)",JSON.stringify(new URL('./woodland88-lifecycle.mjs',import.meta.url).pathname))
 .replace("new URL('./woodlanddepth71-browser.mjs',import.meta.url).href",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href));
adapter=adapter.replace("await import('data:text/javascript;base64,'",`
source=source.replaceAll('woodland98:true','woodland99:true').replaceAll('woodland97:true','woodland98:true')
 .replace('q=s.woodland98','q=s.woodland99')
 .replaceAll('woodland98-authored-broad-masses','woodland99-irregular-mixed-groups')
 .replace("s.woodland97||h.trial.group.getObjectByName('woodland97-clustered-pass-through-understory')","s.woodland98||h.trial.group.getObjectByName('woodland98-authored-broad-masses')")
 .replace('q.plants!==192','q.plants>=192||q.alphaTriangles>=1425332')
 .replace('q.addedTriangles>=8721280','q.addedTriangles>=6840868')
 .replace('q.triangleDeltaFrom97','q.triangleDeltaFrom98')
 .replaceAll('woodland9[78]','woodland9[789]')
 .replace('for(let i=0;i<5;i++)','for(let i=0;i<7;i++)')
 .replace("'abcde'[i]","'abcdefg'[i]")
 .replaceAll('whole-final98.png','whole-final99.png');
await import('data:text/javascript;base64,'`);
await import('data:text/javascript;base64,'+Buffer.from(adapter).toString('base64'));
