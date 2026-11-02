import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodland88-capture.mjs',import.meta.url),'utf8');
source=source.replace("new URL('./woodlandedge72-capture.mjs',import.meta.url)",JSON.stringify(new URL('./woodlandedge72-capture.mjs',import.meta.url).pathname))
 .replace("new URL('./woodlanddepth71-browser.mjs',import.meta.url).href",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replace('candidate?{woodland88:true}:{woodland79:true}','candidate?{woodland90:true}:{woodland89:true}')
 .replace("process.argv.includes('--root')?\"['root']\":\"['whole','ground']\"",process.argv.includes('--walk')?"\"['walk0','walk1','walk2']\"":"\"['whole','ground','root','boundary']\"")
 .replace("else if(view==='root')","else if(view.startsWith('walk')){const k=Number(view.slice(-1)),x=29-k*3,z=608-k*3,y=g.__ground(x,z);g.__cam([x,y+2.2,z],[x-8,y+.35,z-9]);}else if(view==='boundary'){const y=g.__ground(21,599);g.__cam([29,y+2.2,608],[21,y+.35,599]);}else if(view==='root')")
 .replace("candidate?'after88':'before79'","candidate?'after90':'before89'");
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
