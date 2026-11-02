import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodland104-lifecycle.mjs',import.meta.url),'utf8').replace("new URL('./woodland103-lifecycle.mjs',import.meta.url)",JSON.stringify(new URL('./woodland103-lifecycle.mjs',import.meta.url).pathname));
for(const file of ['woodland100-lifecycle.mjs','woodland88-lifecycle.mjs','woodlanddepth71-browser.mjs']){
 const suffix=file==='woodlanddepth71-browser.mjs'?'.href':'.pathname',key=`new URL('./${file}',import.meta.url)${suffix}`,value=file==='woodlanddepth71-browser.mjs'?new URL('./'+file,import.meta.url).href:new URL('./'+file,import.meta.url).pathname;
 const i=source.lastIndexOf(key);if(i<0)throw Error('Missing105 lifecycle URL');source=source.slice(0,i)+JSON.stringify(value)+source.slice(i+key.length);
}
source=source.replaceAll('104','105');
source=source.replace('const coast105Snapshots=[];', "const {metricRepeat105}=await import('/src/assettrial/canopysource105-tile.js');const coast105Snapshots=[];");
const start=source.indexOf('const active=`'),end=source.indexOf('\n`;',start);
if(start<0||end<0)throw Error('Missing105 active proof boundary');
const active=`
 const changed105=coast105Snapshots.filter(r=>r.mesh.material.name==='woodland105-tileable-rock-face-03');
 if(changed105.length!==2||!coast105GeometryExact()||!s.woodland105.coherence.showing||s.woodland105.coherence.extraTriangles!==0||s.woodland104)throw Error('105 geometry/material owner or rejected104 assignment');
 for(const r of changed105){
  const m=r.mesh.material,expected=metricRepeat105(r.mesh).repeat;
  if(m.color.getHex()!==0xffffff||m.metalness!==0||m.roughness!==1||m.roughnessMap!==m.aoMap||m.transparent)throw Error('105 nonnative material treatment');
  for(const t of [m.map,m.normalMap,m.roughnessMap])if(t.image.width!==1024||t.image.height!==1024||t.wrapS!==1000||t.wrapT!==1000||Math.abs(t.repeat.x-expected)>1e-10||t.repeat.x!==t.repeat.y)throw Error('105 tile maps/metric repeat invalid');
 }
 for(const r of coast105Snapshots)if(r.root.position.x>100&&r.mesh.material!==r.material)throw Error('105 touched outside material');
 const small105=h.trial.group.getObjectByName('woodland103-pine-forest-contact');
 if(small105.children.some(o=>o.material.name!=='rock_moss_set_02'||changed105.some(r=>r.mesh.material===o.material)))throw Error('105 altered native small-rock atlas');
 const tile105Disposals=Array.from(new Set(changed105.flatMap(r=>{const m=r.mesh.material;return [m,m.map,m.normalMap,m.roughnessMap];})),resource=>{const receipt={type:resource.type??'Texture',count:0};resource.addEventListener('dispose',()=>receipt.count++);return receipt;});
 if(tile105Disposals.length!==8)throw Error('105 owned resource count');
`;
source=source.slice(0,start)+'const active='+JSON.stringify(active)+';'+source.slice(end+3);
source=source.replace('sharedNativeMaterial:true','tileablePBRAndMetricRepeat:true,nativeSmallRockMaterialUnchanged:true,tileDisposals:tile105Disposals');
const additions="source=source.replace(\"r.url().includes('/woodland103/rock_moss_set_02/textures/rock_moss_set_02_rough_1k.jpg')\",\"r.url().includes('/src/rendering/assets/rock_face_03_arm_1k.jpg')\").replace(\"if(disposals.some(r=>r.count!==1))\",\"if(tile105Disposals.some(r=>r.count!==1))throw Error('105 tile resource disposal');if(disposals.some(r=>r.count!==1))\");";
source=source.replace('const additions=', 'const extra105='+JSON.stringify(additions)+';\nconst additions=').replace('const escaped=additions.', 'const escaped=(additions+extra105).');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
