import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodland88-lifecycle.mjs',import.meta.url),'utf8');
source=source.replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replaceAll('h.load({woodland88:true})','h.load({woodland92:true})')
 .replace('const baseline=await h.load({woodland79:true})','const baseline=await h.load({woodland91:true})')
 .replace("if(r.url().includes('/ground-trial/grass_path_2/'))","if(r.url().includes('/woodland92/')&&r.url().endsWith('_diff_1k.jpg'))")
 .replace("u.includes('/woodland87/')","u.includes('/woodland87/')||u.includes('/woodland91/')||u.includes('/woodland92/')")
 .replace("if(s.triangles!==baseline.triangles-19156||s.woodland88.removedMaskBytes!==16777216)throw Error('Overlay subtraction mismatch');",`
  if(s.triangles!==baseline.triangles-3406||s.woodland92.addedBarkGeometryBytes!==1996188)throw Error('Support92 source budget mismatch');
  const assembly=h.trial.group.getObjectByName('woodland91-authored-litter'),meshes=[];
  assembly.traverse(o=>{if(o.isMesh)meshes.push(o);});
  if(meshes.length!==3)throw Error('Expected one intact log and two intact authored bark variants');
  const geometries=[...new Set(meshes.map(m=>m.geometry))],materials=[...new Set(meshes.map(m=>m.material))],
    depths=[...new Set(meshes.map(m=>m.customDepthMaterial))],textures=[...new Set(materials.flatMap(m=>Object.values(m).filter(v=>v?.isTexture)))];
  if(geometries.length!==3||materials.length!==2||textures.length!==6||depths.length!==1)throw Error('Source ownership mismatch');
  const geometryHashes=[];
  for(const geo of geometries){
   const item={};
   for(const [key,a] of Object.entries({...geo.attributes,index:geo.index})){
    const digest=await crypto.subtle.digest('SHA-256',a.array.buffer.slice(a.array.byteOffset,a.array.byteOffset+a.array.byteLength));
    item[key]=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
   }
   geometryHashes.push(item);
  }
  const disposals={geometry:[],material:[],texture:[],depth:[]};
  for(const [key,items] of Object.entries({geometry:geometries,material:materials,texture:textures,depth:depths}))
   items.forEach((o,i)=>{disposals[key][i]=0;o.addEventListener('dispose',()=>disposals[key][i]++);});
  assembly.updateWorldMatrix(true,true);
  const {Vector3}=await import('/node_modules/three/build/three.module.js'),v=new Vector3(),support=[];
  for(const mesh of meshes){
   const p=mesh.geometry.attributes.position,bins=Array(6).fill(Infinity),counts=Array(6).fill(0);
   let minimum=Infinity;
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);const gap=v.y-g.__ground(v.x,v.z),sx=p.getX(i);
    minimum=Math.min(minimum,gap);
    if(sx>-1.5&&sx<1.5){const k=Math.min(5,Math.floor((sx+1.5)/.5));bins[k]=Math.min(bins[k],gap);if(gap<.06)counts[k]++;}
   }
   if(Math.abs(minimum)>.00001)throw Error('Intact source burial or unsupported placement');
   support.push({minimum,bins,counts});
  }
  const separated=support[0].counts.flatMap((v,i)=>v>=10?[i]:[]);
  if(separated.length<3||separated.at(-1)-separated[0]<2)throw Error('Log lacks three separated body support regions at60mm');
 `)
 .replace("h.dispose();h.dispose();if(!grove88Exact()||s.disposals!==1)throw Error('Dispose leaked ownership');",`
  h.dispose();h.dispose();if(!grove88Exact()||s.disposals!==1)throw Error('Dispose leaked ownership');
  if(Object.values(disposals).flat().some(n=>n!==1))throw Error('Source resources not disposed exactly once');
 `)
 .replace('const shadowTarget=sun.shadow.map,data=',"const finalPNG=r.domElement.toDataURL('image/png');const shadowTarget=sun.shadow.map,data=")
 .replace('shadowMap:[2048,2048],nonClearShadowPixels:nonClear','finalPNG,shadowMap:[2048,2048],nonClearShadowPixels:nonClear,source:{geometryHashes,disposals,support}')
 .replace("report.checks.push('load OFF leaves", "writeFileSync(resolve(out,'whole-final92.png'),Buffer.from(report.owner.finalPNG.split(',')[1],'base64'));delete report.owner.finalPNG;\n report.checks.push('load OFF leaves")
 .replace('subtract19156 overlay triangles/16MiB masks','one intact log and two authored bark pieces;3406fewer triangles;three separated body support regions;source hashes and once-only geometry/material/texture/depth disposal');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
