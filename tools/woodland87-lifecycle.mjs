import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodland86-lifecycle.mjs',import.meta.url),'utf8');
source=source.replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replaceAll('/woodland85/island_tree_original_leaves.glb','/woodland87/tree_small_02.glb')
 .replaceAll('/woodland85/','/woodland87/')
 .replaceAll('woodland86:true','woodland87:true')
 .replaceAll('s.woodland86','s.woodland87?.collision')
 .replaceAll('34787','28293')
 .replaceAll("'island_tree_01'","'tree_small_02_trunk'")
 .replaceAll("'island_tree_01_leaves'","'tree_small_02_leaves'");
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
