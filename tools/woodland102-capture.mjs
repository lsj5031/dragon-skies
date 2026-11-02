import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodland88-capture.mjs',import.meta.url),'utf8');
source=source.replace("new URL('./woodlandedge72-capture.mjs',import.meta.url)",JSON.stringify(new URL('./woodlandedge72-capture.mjs',import.meta.url).pathname))
 .replace("new URL('./woodlanddepth71-browser.mjs',import.meta.url).href",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replace('candidate?{woodland88:true}:{woodland79:true}','candidate?{woodland102:true}:{woodland101:true}')
 .replace("process.argv.includes('--root')?\"['root']\":\"['whole','ground']\"","\"['whole','ground','root']\"")
 .replace("candidate?'after88':'before79'","candidate?'after102':'before101'");
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
process.exit(process.exitCode??0);
