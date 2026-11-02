import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodland104-lifecycle.mjs',import.meta.url),'utf8').replace("new URL('./woodland103-lifecycle.mjs',import.meta.url)",JSON.stringify(new URL('./woodland103-lifecycle.mjs',import.meta.url).pathname));
for(const file of ['woodland100-lifecycle.mjs','woodland88-lifecycle.mjs','woodlanddepth71-browser.mjs']){
 const suffix=file==='woodlanddepth71-browser.mjs'?'.href':'.pathname',key=`new URL('./${file}',import.meta.url)${suffix}`,value=file==='woodlanddepth71-browser.mjs'?new URL('./'+file,import.meta.url).href:new URL('./'+file,import.meta.url).pathname;
 const i=source.lastIndexOf(key);if(i<0)throw Error('Missing106 lifecycle URL');source=source.slice(0,i)+JSON.stringify(value)+source.slice(i+key.length);
}
source=source.replaceAll('104','106').replace("replaceAll('woodland102:true','woodland103:true')","replaceAll('woodland102:true','woodland105:true')").replaceAll('q.triangleDeltaFrom103','q.triangleDeltaFrom105');
const start=source.indexOf('const active=`'),end=source.indexOf('\n`;',start);if(start<0||end<0)throw Error('Missing106proof boundary');
const active=`
 const changed106=coast106Snapshots.filter(r=>r.mesh.material.name==='woodland106-world-rock-face-03');
 if(changed106.length!==2||!coast106GeometryExact()||!s.woodland106.coherence.showing||s.woodland106.coherence.extraTriangles!==0||s.woodland105||s.woodland104)throw Error('106 geometry/owner or old chart assignment');
 const m106=changed106[0].mesh.material,gl106=r.getContext();
 if(changed106[1].mesh.material!==m106||m106.color.getHex()!==0xffffff||m106.metalness!==0||m106.roughness!==1||m106.roughnessMap!==m106.aoMap)throw Error('106 native PBR/shared owner');
 for(const t of [m106.map,m106.normalMap,m106.roughnessMap])if(t.image.width!==1024||t.image.height!==1024||t.wrapS!==1000||t.wrapT!==1000)throw Error('106 source1Ktile maps');
 const program106=r.properties.get(m106).currentProgram,fragment106=gl106.getShaderSource(program106.fragmentShader),vertex106=gl106.getShaderSource(program106.vertexShader);
 if(!vertex106.includes('vRock106Position=(modelMatrix*vec4(transformed,1.)).xyz')||!fragment106.includes('mat3 rock106Frame')||!fragment106.includes('rock106Frame(-vViewPosition,baseNormal,uv)')||!fragment106.includes('basis*detail'))throw Error('106 actual compiled world/normal basis absent');
 const png106=r.domElement.toDataURL('image/png'),maps106=[m106.map,m106.normalMap,m106.roughnessMap];
 maps106.forEach((t,i)=>{t.repeat.set(7+i,3+i);t.offset.set(.173*i+.2,.41);t.rotation=.73;});
 g.__cam();gl106.finish();
 if(r.domElement.toDataURL('image/png')!==png106)throw Error('106 image still depends on atlas UV transforms');
 maps106.forEach(t=>{t.repeat.set(1,1);t.offset.set(0,0);t.rotation=0;});g.__cam();gl106.finish();
 if(r.domElement.toDataURL('image/png')!==png106)throw Error('106 transform test failed exact restoration');
 for(const r of coast106Snapshots)if(r.root.position.x>100&&r.mesh.material!==r.material)throw Error('106 outside material changed');
 if(h.trial.group.getObjectByName('woodland103-pine-forest-contact').children.some(o=>o.material.name!=='rock_moss_set_02'||o.material===m106))throw Error('106 native small-rock atlas changed');
 const tile106Disposals=Array.from(new Set([m106,...maps106]),resource=>{const receipt={type:resource.type??'Texture',count:0};resource.addEventListener('dispose',()=>receipt.count++);return receipt;});
 if(tile106Disposals.length!==4)throw Error('106 owner resource count');
`;
source=source.slice(0,start)+'const active='+JSON.stringify(active)+';'+source.slice(end+3);
source=source.replace('sharedNativeMaterial:true','worldProjectionAndDerivativeBasis:true,atlasTransformImageIndependent:true,nativeSmallRockMaterialUnchanged:true,tileDisposals:tile106Disposals');
const additions="source=source.replace(\"r.url().includes('/woodland103/rock_moss_set_02/textures/rock_moss_set_02_rough_1k.jpg')\",\"r.url().includes('/src/rendering/assets/rock_face_03_arm_1k.jpg')\").replace(\"if(disposals.some(r=>r.count!==1))\",\"if(tile106Disposals.some(r=>r.count!==1))throw Error('106 tile disposal');if(disposals.some(r=>r.count!==1))\");";
source=source.replace('const additions=', 'const extra106='+JSON.stringify(additions)+';\nconst additions=').replace('const escaped=additions.', 'const escaped=(additions+extra106).');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
