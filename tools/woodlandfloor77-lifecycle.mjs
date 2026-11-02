import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
let source=readFileSync(new URL('./woodlandedge72-trial.mjs',import.meta.url),'utf8');
source=source.replaceAll('woodland72:true','woodland77:true').replaceAll('candidate72','candidate77')
 .replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(pathToFileURL(resolve(process.argv[2],'../transport-browser.mjs')).href))
 .replace('batches:t.group.children.filter','floor:t.state.woodland77,batches:t.group.children.filter')
 .replace("'actual four native LOD2 batches each contain exactly forty trees',report.accounting.batches.length===4&&report.accounting.batches.every(b=>b.count===40&&b.maps&&b.matrixBytes===2560)&&report.accounting.triangles===3299576",
 "'exact200native trees and192ferns plus four bounded ordinary-PBR layers',report.accounting.batches.length===4&&report.accounting.batches.every(b=>b.count===200&&b.maps&&b.matrixBytes===12800)&&report.accounting.triangles===12087896+report.accounting.floor.extraTriangles&&report.accounting.floor.extraTriangles===299136+report.accounting.floor.layers.reduce((s,l)=>s+l.triangles,0)&&report.accounting.floor.plants===192")
 .replace('report.accounting.decodedMaps===7','report.accounting.decodedMaps===10')
 .replace('all six grass/litter PBR textures','all nine asset PBR maps and four field masks');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
