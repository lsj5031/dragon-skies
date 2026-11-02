import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodland102-capture.mjs',import.meta.url),'utf8');
for(const [pattern,value] of [["new URL('./woodland88-capture.mjs',import.meta.url)",new URL('./woodland88-capture.mjs',import.meta.url).pathname],["new URL('./woodlandedge72-capture.mjs',import.meta.url).pathname",new URL('./woodlandedge72-capture.mjs',import.meta.url).pathname],["new URL('./woodlanddepth71-browser.mjs',import.meta.url).href",new URL('./woodlanddepth71-browser.mjs',import.meta.url).href]]){
 const i=source.lastIndexOf(pattern);if(i<0)throw Error('Missing capture adapter URL');source=source.slice(0,i)+JSON.stringify(value)+source.slice(i+pattern.length);
}
source=source.replace('candidate?{woodland102:true}:{woodland101:true}','candidate?{woodland104:true}:{woodland103:true}').replace("candidate?'after102':'before101'","candidate?'after104':'before103'");
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
