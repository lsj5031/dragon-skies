// Reuse the predecessor's real rendering/lifecycle assertions, adding shared
// instance ownership and an original boundary camera. No visual acceptance gate.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodlandcoherence67-trial.mjs',import.meta.url),'utf8');
source=source.replaceAll('http://127.0.0.1:5339','http://127.0.0.1:5341')
 .replace("'./atrium36-browser.mjs'",JSON.stringify(new URL('./atrium36-browser.mjs',import.meta.url).href))
 .replaceAll('woodland67:true','woodland68:true')
 .replaceAll('woodland66:true','woodland67:true')
 .replaceAll('before66','before67')
 .replace("['whole','ground','crown']","['whole','ground','crown','boundary']")
 .replace("if(view==='crown'){","if(view==='boundary'){const y=g.__ground(70,560);g.__cam([100,y+16,622],[38,y+5,540]);}else if(view==='crown'){")
 .replace('if(o.geometry)resources.add(o.geometry);','if(o.isInstancedMesh)resources.add(o);if(o.geometry)resources.add(o.geometry);')
 .replace('lifecycle.twig.length===8','lifecycle.twig.length===9')
 .replace("check('no uncaught page errors'",`
 const depth=await page.evaluate(async()=>{
  const h=__canopy64;await h.load({woodland68:true});h.show(true);
  const batches=h.trial.group.children.filter(o=>o.isInstancedMesh);
  const original=[];h.trial.group.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh)original.push(o);});
  return {state:h.trial.state.woodland68,batches:batches.length,
   shared:batches.every(b=>original.some(o=>o.geometry===b.geometry&&o.material===b.material)),
   full:batches.every(b=>b.count===h.trial.state.woodland68.backgroundTrees),
   maps:batches.every(b=>b.material.map?.colorSpace==='srgb'&&b.material.normalMap&&b.material.roughnessMap)};
 });report.depth=depth;
 check('bounded background source instancing, no geometry or material duplicates',depth.shared&&depth.full&&depth.maps&&depth.batches===4&&depth.state.backgroundTrees>0&&depth.state.backgroundTrees<=40);
 check('no uncaught page errors'`);
assert(source.includes("bounded background source instancing"));
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
