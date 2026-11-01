import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodlandedge72-capture.mjs',import.meta.url),'utf8');
source=source.replaceAll('woodland72:true','woodland73:true').replaceAll('woodland71:true','woodland72:true')
 .replaceAll('after72','after73').replaceAll('before71','before72')
 .replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href));
// Select the established comparison view before loading, so ownership is
// evaluated from that actual view without editing any camera implementation.
source=source.replace("const start=performance.now(),s=await h.load",`
    const initialY=g.__ground(24,584);
    if(view==='whole')g.__cam([49,28,626],[24,12,586]);
    else if(view==='crown')g.__cam([32,initialY+10,593],[24,initialY+10,584]);
    else g.__cam([31,12,609],[23,8,588]);
    r.getContext().finish();
    const start=performance.now(),s=await h.load`);
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
