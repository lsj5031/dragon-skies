import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodlandedge72-capture.mjs',import.meta.url),'utf8');
source=source.replaceAll('woodland72:true','woodland74:true').replaceAll('woodland71:true','woodland72:true')
 .replaceAll('after72','after74').replaceAll('before71','before72')
 .replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replace("if(batches.length!==4||batches.some(b=>b.count!==40))throw Error('Actual source budget violated');",`
    const expected=candidate?s.woodland74.backgroundTrees:40;
    if(batches.length!==4||batches.some(b=>b.count!==expected))throw Error('Actual source occupancy violated');
    if(candidate&&(expected<1||expected>240))throw Error('Bounded parcel occupancy violated');`);
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
