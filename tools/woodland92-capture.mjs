import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodland88-capture.mjs',import.meta.url),'utf8');
source=source.replace("new URL('./woodlandedge72-capture.mjs',import.meta.url)",JSON.stringify(new URL('./woodlandedge72-capture.mjs',import.meta.url).pathname))
 .replace("new URL('./woodlanddepth71-browser.mjs',import.meta.url).href",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replace('candidate?{woodland88:true}:{woodland79:true}','candidate?{woodland92:true}:{woodland91:true}')
 .replace("process.argv.includes('--root')?\"['root']\":\"['whole','ground']\"","\"['whole','ground','root','asset']\"")
 .replace("else if(view==='root')","else if(view==='asset'){const y=g.__ground(23,583);g.__cam([27,y+2.6,590],[23,y+.45,583]);}else if(view==='root')")
 .replace("candidate?'after88':'before79'","candidate?'after92':'before91'");
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
