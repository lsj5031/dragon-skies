import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
let source=readFileSync(new URL('./woodlandedge72-trial.mjs',import.meta.url),'utf8');
source=source.replaceAll('5349','5351').replaceAll('woodland72:true','woodland81:true').replaceAll('candidate72','candidate81')
 .replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(pathToFileURL(new URL('./woodlanddepth71-browser.mjs',import.meta.url).pathname).href))
 .replace('batches:t.group.children.filter','floor:t.state.woodland79,cull:t.state.woodland78,roots:t.state.woodland81,batches:t.group.children.filter')
 .replace("'actual four native LOD2 batches each contain exactly forty trees',report.accounting.batches.length===4&&report.accounting.batches.every(b=>b.count===40&&b.maps&&b.matrixBytes===2560)&&report.accounting.triangles===3299576",
 "'all200native trees and208adapted acquired roots, no added triangles or clasts',report.accounting.batches.length===72&&report.accounting.batches.every(b=>b.maps)&&report.accounting.batches.reduce((s,b)=>s+b.count,0)===800&&report.accounting.batches.reduce((s,b)=>s+b.matrixBytes,0)===51200&&report.accounting.triangles===12087896+report.accounting.floor.extraTriangles&&report.accounting.floor.plants===192&&report.accounting.roots.adaptations.length===208&&report.accounting.roots.clasts===0")
 .replace('report.accounting.twig.length===9','report.accounting.twig.length===8+report.accounting.cull.cells')
 .replace('all eight near and one background','all eight near and every cell background')
 .replace('report.accounting.decodedMaps===7','report.accounting.decodedMaps===10')
 .replace('all six grass/litter PBR textures','all nine asset PBR maps and four79masks');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
