import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodlandedge72-trial.mjs',import.meta.url),'utf8');
source=source.replaceAll('woodland72:true','woodland74:true').replaceAll('candidate72','candidate74')
 .replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replace("batches:t.group.children.filter", "expectedTrees:t.state.woodland74.backgroundTrees,expectedTriangles:t.state.triangles,batches:t.group.children.filter")
 .replace("'actual four native LOD2 batches each contain exactly forty trees',report.accounting.batches.length===4&&report.accounting.batches.every(b=>b.count===40&&b.maps&&b.matrixBytes===2560)&&report.accounting.triangles===3299576",
 "'actual four native LOD2 batches exactly cover the bounded actor parcel',report.accounting.expectedTrees>40&&report.accounting.expectedTrees<=240&&report.accounting.batches.length===4&&report.accounting.batches.every(b=>b.count===report.accounting.expectedTrees&&b.maps&&b.matrixBytes===report.accounting.expectedTrees*64)&&report.accounting.triangles===1102496+report.accounting.expectedTrees*54927");
// Per-source source triangles are pinned, not an arbitrary enlarged budget.
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
