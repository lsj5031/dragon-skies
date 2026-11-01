// Preserve predecessor assertions and matched states; compare native LOD2 to 68.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodlandcoherence67-trial.mjs',import.meta.url),'utf8');
source=source.replaceAll('http://127.0.0.1:5339','http://127.0.0.1:5343')
 .replace("'./atrium36-browser.mjs'",JSON.stringify(new URL('./atrium36-browser.mjs',import.meta.url).href))
 .replaceAll('woodland67:true','woodland69:true').replaceAll('woodland66:true','woodland68:true')
 .replaceAll('before66','before68')
 .replace("['whole','ground','crown']","['whole','ground','crown','boundary']")
 .replace("if(view==='crown'){","if(view==='boundary'){const y=g.__ground(70,560);g.__cam([100,y+16,622],[38,y+5,540]);}else if(view==='crown'){")
 .replace('if(o.geometry)resources.add(o.geometry);','if(o.isInstancedMesh)resources.add(o);if(o.geometry)resources.add(o.geometry);')
 .replace('lifecycle.twig.length===8','lifecycle.twig.length===9')
 .replace("check('no uncaught page errors'",`
 const depth=await page.evaluate(async()=>{
  const h=__canopy64;await h.load({woodland69:true});h.show(true);
  const batches=h.trial.group.children.filter(o=>o.isInstancedMesh);
  return {state:h.trial.state.woodland69,total:h.trial.state.triangles,
   batches:batches.map(b=>({count:b.count,triangles:b.geometry.index.count/3,
    geometryBytes:Object.values(b.geometry.attributes).reduce((s,a)=>s+a.array.byteLength,0)+b.geometry.index.array.byteLength,
    material:b.material.name,alphaHash:b.material.alphaHash,depthWrite:b.material.depthWrite,
    maps:!!(b.material.map&&b.material.normalMap&&b.material.roughnessMap)}))};
 });report.depth=depth;
 check('40 native background trees in four bounded source batches with fewer triangles',depth.state.backgroundTrees===40&&depth.batches.length===4&&depth.batches.every(b=>b.count===40&&b.maps)&&depth.state.savedTriangles>0&&depth.total<6241056);
 check('no uncaught page errors'`);
assert(source.includes('40 native background trees'));
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
