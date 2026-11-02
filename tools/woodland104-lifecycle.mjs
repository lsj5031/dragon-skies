import {readFileSync} from 'node:fs';
let adapter=readFileSync(new URL('./woodland103-lifecycle.mjs',import.meta.url),'utf8');
for(const [pattern,value] of [["new URL('./woodland100-lifecycle.mjs',import.meta.url)",new URL('./woodland100-lifecycle.mjs',import.meta.url).pathname],["new URL('./woodland88-lifecycle.mjs',import.meta.url).pathname",new URL('./woodland88-lifecycle.mjs',import.meta.url).pathname],["new URL('./woodlanddepth71-browser.mjs',import.meta.url).href",new URL('./woodlanddepth71-browser.mjs',import.meta.url).href]]){
 const i=adapter.lastIndexOf(pattern);if(i<0)throw Error('Missing lifecycle adapter URL');adapter=adapter.slice(0,i)+JSON.stringify(value)+adapter.slice(i+pattern.length);
}
adapter=adapter.replaceAll('woodland103:true','woodland104:true').replaceAll('woodland102:true','woodland103:true')
 .replaceAll('q=s.woodland103','q=s.woodland104').replaceAll('woodland(?:102|103)-','woodland(?:103|104)-')
 .replaceAll('if(s.woodland102||','if(s.woodland103||s.woodland102||').replaceAll('q.triangleDeltaFrom102','q.triangleDeltaFrom103')
 .replaceAll('q.addedTriangles>1051433','q.addedTriangles!==904380').replaceAll('whole-final103.png','whole-final104.png');
const snapshot=`
 const coast104Snapshots=[];
 for(const root of g.__world.map.coast.group.children)root.traverse(mesh=>{
  if(mesh.isMesh)coast104Snapshots.push({root,mesh,material:mesh.material,geometry:mesh.geometry,visible:mesh.visible,rootVisible:root.visible,depth:mesh.customDepthMaterial,cast:mesh.castShadow,receive:mesh.receiveShadow,matrix:Array.from(mesh.matrixWorld.elements),
   attributes:Object.entries({...mesh.geometry.attributes,index:mesh.geometry.index}).map(([name,a])=>({name,attribute:a,values:Array.from(a.array)}))});
 });
 window.coast104GeometryExact=()=>coast104Snapshots.every(r=>r.mesh.geometry===r.geometry&&r.mesh.visible===r.visible&&r.root.visible===r.rootVisible&&r.mesh.customDepthMaterial===r.depth&&r.matrix.every((v,i)=>v===r.mesh.matrixWorld.elements[i])&&r.attributes.every(a=>{
  const actual=a.name==='index'?r.mesh.geometry.index:r.mesh.geometry.attributes[a.name];return actual===a.attribute&&a.values.every((v,i)=>v===actual.array[i]);}));
 window.coast104Exact=()=>coast104GeometryExact()&&coast104Snapshots.every(r=>r.mesh.material===r.material&&r.mesh.castShadow===r.cast&&r.mesh.receiveShadow===r.receive);
`;
const active=`
 const native104=h.trial.group.getObjectByName('woodland103-pine-forest-contact').children[0].material;
 const changed104=coast104Snapshots.filter(r=>r.mesh.material===native104);
 if(changed104.length!==2||!coast104GeometryExact()||!s.woodland104.coherence.showing||s.woodland104.coherence.extraTriangles!==0)throw Error('104 collidable geometry/material owner mismatch');
 for(const r of coast104Snapshots)if(r.root.position.x>100&&r.mesh.material!==r.material)throw Error('104 touched outside rock material');
 if(h.trial.group.getObjectByName('woodland103-pine-forest-contact').children.some(o=>o.material!==native104))throw Error('104 large/small materials not shared native PBR');
`;
const additions="source=source.replace("+JSON.stringify('window.grove88Exact=()=>t.material')+","+JSON.stringify(snapshot+'\nwindow.grove88Exact=()=>coast104Exact()&&t.material')+")"+
 ".replace("+JSON.stringify('const material=t.material;h.show(true);g.__cam();r.getContext().finish();')+","+JSON.stringify('const material=t.material;h.show(true);g.__cam();r.getContext().finish();'+active)+")"+
 ".replace("+JSON.stringify('source:{geometryHashes,originalHashes,disposals,state:q}')+","+JSON.stringify('source:{geometryHashes,originalHashes,disposals,state:q,coastMaterial104:{changedMeshes:2,sharedNativeMaterial:true,originalGeometryAttributesUVAndMatrices:true,outsideMaterialExact:true,restorationInAllFaultCases:true}}')+");";
const marker="\n`;\nadapter=adapter.replace";if(!adapter.includes(marker))throw Error('Missing lifecycle transform boundary');
const escaped=additions.replaceAll('\\','\\\\').replaceAll('`','\\`').replaceAll('${','\\${');
adapter=adapter.replace(marker,"\n"+escaped+marker);
await import('data:text/javascript;base64,'+Buffer.from(adapter).toString('base64'));
