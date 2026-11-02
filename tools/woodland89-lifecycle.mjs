import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodland88-lifecycle.mjs',import.meta.url),'utf8');
source=source.replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replace('const baseline=await h.load({woodland79:true})','const baseline=await h.load({woodland88:true})')
 .replaceAll('h.load({woodland88:true})','h.load({woodland89:true})')
 .replace('const baseline=await h.load({woodland89:true})','const baseline=await h.load({woodland88:true})')
 .replace('s.triangles!==baseline.triangles-19156||s.woodland88.removedMaskBytes!==16777216',
  's.triangles!==baseline.triangles||s.woodland89.removedMaskBytes!==16777216||s.woodland89.fieldBytes!==262144||s.woodland89.fernSupports!==240')
 .replace('subtract19156 overlay triangles/16MiB masks','same88triangles;256KiBfield supports240ferns');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
