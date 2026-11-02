import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
let source=readFileSync(new URL('./woodlandedge72-trial.mjs',import.meta.url),'utf8');
source=source.replaceAll('5349','5351').replaceAll('woodland72:true','woodland79:true').replaceAll('candidate72','candidate79')
 .replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(pathToFileURL(resolve(process.argv[2],'../transport-browser.mjs')).href))
 .replace('batches:t.group.children.filter','floor:t.state.woodland79,cull:t.state.woodland78,batches:t.group.children.filter')
 .replace("'actual four native LOD2 batches each contain exactly forty trees',report.accounting.batches.length===4&&report.accounting.batches.every(b=>b.count===40&&b.maps&&b.matrixBytes===2560)&&report.accounting.triangles===3299576",
 "'exact200native actors in72cells and192ferns with four terrain PBR layers',report.accounting.batches.length===72&&report.accounting.batches.every(b=>b.maps)&&report.accounting.batches.reduce((s,b)=>s+b.count,0)===800&&report.accounting.batches.reduce((s,b)=>s+b.matrixBytes,0)===51200&&report.accounting.triangles===12087896+report.accounting.floor.extraTriangles&&report.accounting.floor.extraTriangles===299136+report.accounting.floor.layers.reduce((s,l)=>s+l.triangles,0)&&report.accounting.floor.plants===192")
 .replace('report.accounting.twig.length===9','report.accounting.twig.length===8+report.accounting.cull.cells')
 .replace('all eight near and one background','all eight near and every cell background')
 .replace('report.accounting.decodedMaps===7','report.accounting.decodedMaps===10')
 .replace('all six grass/litter PBR textures','all nine asset PBR maps and four79masks');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
