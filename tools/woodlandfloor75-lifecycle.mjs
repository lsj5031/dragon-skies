import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodlandedge72-trial.mjs',import.meta.url),'utf8');
source=source.replaceAll('woodland72:true','woodland75:true').replaceAll('candidate72','candidate75')
 .replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replace('batches:t.group.children.filter','floor:t.state.woodland75,batches:t.group.children.filter')
 .replace("'actual four native LOD2 batches each contain exactly forty trees',report.accounting.batches.length===4&&report.accounting.batches.every(b=>b.count===40&&b.maps&&b.matrixBytes===2560)&&report.accounting.triangles===3299576",
 "'actual four native LOD2 batches retain exactly200trees plus measured bounded floor detail',report.accounting.batches.length===4&&report.accounting.batches.every(b=>b.count===200&&b.maps&&b.matrixBytes===12800)&&report.accounting.triangles===12087896+report.accounting.floor.extraTriangles&&report.accounting.floor.plants===192")
 .replace('report.accounting.decodedMaps===7','report.accounting.decodedMaps===10')
 .replace('all six grass/litter PBR textures','all nine grass/litter/soil PBR textures');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
