import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodlandedge72-trial.mjs',import.meta.url),'utf8');
source=source.replaceAll('woodland72:true','woodland76:true').replaceAll('candidate72','candidate76')
 .replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replace('batches:t.group.children.filter','floor:t.state.woodland76,batches:t.group.children.filter')
 .replace("'actual four native LOD2 batches each contain exactly forty trees',report.accounting.batches.length===4&&report.accounting.batches.every(b=>b.count===40&&b.maps&&b.matrixBytes===2560)&&report.accounting.triangles===3299576",
 "'actual200native trees plus four bounded PBR pockets and unchanged192fern budget',report.accounting.batches.length===4&&report.accounting.batches.every(b=>b.count===200&&b.maps&&b.matrixBytes===12800)&&report.accounting.triangles===12087896+report.accounting.floor.extraTriangles&&report.accounting.floor.extraTriangles===300032&&report.accounting.floor.plants===192")
 .replace('report.accounting.decodedMaps===7','report.accounting.decodedMaps===10')
 .replace('all six grass/litter PBR textures','all nine grass/litter/soil PBR textures and four pocket masks');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
