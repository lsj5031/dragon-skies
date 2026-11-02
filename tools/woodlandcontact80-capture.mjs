import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
let source=readFileSync(new URL('./woodlandedge72-capture.mjs',import.meta.url),'utf8');
source=source.replaceAll('5349','5351')
 .replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(pathToFileURL(new URL('./woodlanddepth71-browser.mjs',import.meta.url).pathname).href))
 .replace("['whole','crown','ground']","['whole','ground','contact','rock']")
 .replace('candidate?{woodland72:true}:{woodland71:true}','candidate?{woodland80:true}:{woodland79:true}')
 .replace('h.trial.group.children.filter(o=>o.isInstancedMesh)','h.trial.group.children.filter(o=>o.isInstancedMesh&&o.name.startsWith("woodland78-native-cell-"))')
 .replace('batches.length!==4||batches.some(b=>b.count!==40)','batches.length!==72||batches.reduce((s,b)=>s+b.count,0)!==800')
 .replace("else if(view==='crown')g.__cam([32,y+10,593],[24,y+10,584]);","else if(view==='contact'){const y=g.__ground(28.5,579);g.__cam([34,y+2.1,586],[28.5,y+.3,579]);}else if(view==='rock'){const y=g.__ground(24,575);g.__cam([29,y+2.4,582],[22,y+.5,573]);}")
 .replaceAll('after72','after80').replaceAll('before71','before79');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
