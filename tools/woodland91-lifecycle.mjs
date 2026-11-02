import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodland88-lifecycle.mjs',import.meta.url),'utf8');
source=source.replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replaceAll('h.load({woodland88:true})','h.load({woodland91:true})')
 .replace('const baseline=await h.load({woodland79:true})','const baseline=await h.load({woodland90:true})')
 .replace("if(r.url().includes('/ground-trial/grass_path_2/'))","if(r.url().includes('/woodland91/')&&r.url().endsWith('_diff_1k.jpg'))")
 .replace("u.includes('/woodland87/')","u.includes('/woodland87/')||u.includes('/woodland91/')")
 .replace("if(s.triangles!==baseline.triangles-19156||s.woodland88.removedMaskBytes!==16777216)throw Error('Overlay subtraction mismatch');",`
  if(s.triangles!==baseline.triangles+166256||s.woodland91.geometryBytes!==1974352)throw Error('Authored litter budget mismatch');
  const logs=h.trial.group.getObjectByName('woodland91-authored-litter'),meshes=[];
  logs.traverse(o=>{if(o.isMesh)meshes.push(o);});
  if(meshes.length!==2||meshes[0].geometry!==meshes[1].geometry||meshes[0].material!==meshes[1].material)throw Error('Whole log shared source ownership mismatch');
  const geo=meshes[0].geometry,mat=meshes[0].material,textures=[...new Set(Object.values(mat).filter(v=>v?.isTexture))];
  const geometryHashes={};
  for(const [key,a] of Object.entries({...geo.attributes,index:geo.index})){
    const digest=await crypto.subtle.digest('SHA-256',a.array.buffer.slice(a.array.byteOffset,a.array.byteOffset+a.array.byteLength));
    geometryHashes[key]=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
  }
  let geometryDisposals=0,materialDisposals=0,textureDisposals=0;
  geo.addEventListener('dispose',()=>geometryDisposals++);mat.addEventListener('dispose',()=>materialDisposals++);
  textures.forEach(t=>t.addEventListener('dispose',()=>textureDisposals++));
  logs.updateWorldMatrix(true,true);const v=new g.__three.THREE.Vector3();
 `)
 .replace("const v=new g.__three.THREE.Vector3();","const {Vector3}=await import('/node_modules/three/build/three.module.js');const v=new Vector3();let minimumClearance=Infinity;for(const mesh of meshes){const p=mesh.geometry.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);minimumClearance=Math.min(minimumClearance,v.y-g.__ground(v.x,v.z));}}if(minimumClearance<-.00001||minimumClearance>.00001)throw Error('Whole source terrain support seating failed');")
 .replace("h.dispose();h.dispose();if(!grove88Exact()||s.disposals!==1)throw Error('Dispose leaked ownership');",`
  h.dispose();h.dispose();if(!grove88Exact()||s.disposals!==1)throw Error('Dispose leaked ownership');
  if(geometryDisposals!==1||materialDisposals!==1||textureDisposals!==textures.length)throw Error('Shared litter resources not disposed exactly once');
 `)
 .replace('const shadowTarget=sun.shadow.map,data=',"const finalPNG=r.domElement.toDataURL('image/png');const shadowTarget=sun.shadow.map,data=")
 .replace('shadowMap:[2048,2048],nonClearShadowPixels:nonClear','finalPNG,shadowMap:[2048,2048],nonClearShadowPixels:nonClear,litter:{geometryHashes,geometryDisposals,materialDisposals,textureDisposals,textures:textures.length,minimumClearance}')
 .replace("report.checks.push('load OFF leaves", "writeFileSync(resolve(out,'whole-final91.png'),Buffer.from(report.owner.finalPNG.split(',')[1],'base64'));delete report.owner.finalPNG;\n report.checks.push('load OFF leaves")
 .replace('subtract19156 overlay triangles/16MiB masks','two intact shared source logs;166256added triangles/1974352geometrybytes; exact source vertex support seating and once-only resource disposal');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
