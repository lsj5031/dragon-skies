import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
let source=readFileSync(new URL('./woodlandedge72-trial.mjs',import.meta.url),'utf8');
source=source.replaceAll('5349','5351').replaceAll('woodland72:true','woodland80:true').replaceAll('candidate72','candidate80')
 .replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(pathToFileURL(new URL('./woodlanddepth71-browser.mjs',import.meta.url).pathname).href))
 .replace('batches:t.group.children.filter','floor:t.state.woodland79,cull:t.state.woodland78,contact:t.state.woodland80,batches:t.group.children.filter')
 .replace('filter(o=>o.isInstancedMesh).map','filter(o=>o.isInstancedMesh&&o.name.startsWith("woodland78-native-cell-")).map')
 .replace("'actual four native LOD2 batches each contain exactly forty trees',report.accounting.batches.length===4&&report.accounting.batches.every(b=>b.count===40&&b.maps&&b.matrixBytes===2560)&&report.accounting.triangles===3299576",
 "'all200complete native trees,192ferns and24complete acquired contact clasts',report.accounting.batches.length===72&&report.accounting.batches.every(b=>b.maps)&&report.accounting.batches.reduce((s,b)=>s+b.count,0)===800&&report.accounting.batches.reduce((s,b)=>s+b.matrixBytes,0)===51200&&report.accounting.triangles===12087896+report.accounting.floor.extraTriangles+report.accounting.contact.clastTriangles&&report.accounting.floor.plants===192&&report.accounting.contact.seats.length===208&&report.accounting.contact.clasts.length===24")
 .replace('report.accounting.twig.length===9','report.accounting.twig.length===8+report.accounting.cull.cells')
 .replace('all eight near and one background','all eight near and every cell background')
 .replace('report.accounting.decodedMaps===7','report.accounting.decodedMaps===10')
 .replace('all six grass/litter PBR textures','all nine asset PBR maps and four79masks')
 .replace('p.resources=resources;',`const borrowed=new Set();g.__world.map.coast.group.traverse(o=>{
   if(o.geometry)borrowed.add(o.geometry);for(const m of [o.material].flat().filter(Boolean)){borrowed.add(m);for(const v of Object.values(m))if(v?.isTexture)borrowed.add(v);}
  });p.borrowedCounts=[];for(const r of borrowed){resources.delete(r);const c={n:0};p.borrowedCounts.push(c);r.addEventListener('dispose',()=>c.n++);}p.resources=resources;`)
 .replace('report.pass=true;',`check('borrowed complete rock geometry/material/maps never disposed',await page.evaluate(()=>proof72.borrowedCounts.every(c=>c.n===0)));report.pass=true;`);
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
