import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodland86-contact.mjs',import.meta.url),'utf8');
source=source.replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replace('fixed?{woodland86:true}:{woodland85:true}','{woodland87:true}')
 .replaceAll("'island_tree_01'","'tree_small_02_trunk'");
if(process.argv.includes('--remaining'))source=source.replace("['fast','grazing','embedded','foliage-pass']","['grazing','embedded','foliage-pass']");
if(!process.argv.includes('--fixed'))throw Error('87 exact collider proof requires --fixed');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
