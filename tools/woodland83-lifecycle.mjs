import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodlandedge72-trial.mjs',import.meta.url),'utf8');
source=source.replaceAll('5349','5351').replaceAll('woodland72:true','woodland83:true').replaceAll('candidate72','candidate83')
 .replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replace("p.kind.includes('fir')","(p.kind.includes('fir')||p.kind.includes('island-tree'))")
 .replace('batches:t.group.children.filter','rooted:t.state.woodland83,floor:t.state.woodland79,cull:t.state.woodland78,batches:t.group.children.filter')
 .replace("'actual four native LOD2 batches each contain exactly forty trees',report.accounting.batches.length===4&&report.accounting.batches.every(b=>b.count===40&&b.maps&&b.matrixBytes===2560)&&report.accounting.triangles===3299576",
 "'one complete new Island Tree, seven nearB,200nativeB,192+48ferns',report.accounting.batches.length===72&&report.accounting.batches.every(b=>b.maps)&&report.accounting.batches.reduce((s,b)=>s+b.count,0)===800&&report.accounting.batches.reduce((s,b)=>s+b.matrixBytes,0)===51200&&report.accounting.triangles===12087896+report.accounting.floor.extraTriangles+1599403-128464&&report.accounting.floor.plants===192&&report.accounting.rooted.replacements===1&&report.accounting.rooted.sourceTriangles===1599403")
 .replace('report.accounting.twig.length===9','report.accounting.twig.length===7+report.accounting.cull.cells')
 .replace('all eight near and one background','all seven nearB and every background cell')
 .replace('report.accounting.decodedMaps===7','report.accounting.decodedMaps===10')
 .replace('loads OFF with eight intact author trees','loads OFF with seven firs and one complete different rooted tree')
 .replace('all six grass/litter PBR textures','all explicit ground/fern maps and embedded rooted-tree PBR')
 .replace('/\\/canopysource64\\/fir|','/\\/woodland83\\/|\\/canopysource64\\/fir|');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
