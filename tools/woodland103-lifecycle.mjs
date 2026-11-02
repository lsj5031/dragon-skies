import {readFileSync} from 'node:fs';
let adapter=readFileSync(new URL('./woodland100-lifecycle.mjs',import.meta.url),'utf8')
 .replace("new URL('./woodland88-lifecycle.mjs',import.meta.url)",JSON.stringify(new URL('./woodland88-lifecycle.mjs',import.meta.url).pathname))
 .replace("new URL('./woodlanddepth71-browser.mjs',import.meta.url).href",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href));
const rockProof=`
 const rocks103=h.trial.group.getObjectByName('woodland103-pine-forest-contact'),native103=await(await fetch('/woodland103/rock_moss_set_02/rock_moss_set_02_1k.gltf')).json(),raw103=await(await fetch('/woodland103/rock_moss_set_02/rock_moss_set_02.bin')).arrayBuffer();
 if(!q.contacts.placements.every(p=>p.minimum<0&&p.maximum>0&&p.maximum<=1.05&&p.below>0&&p.above>0))throw Error('103 lacks physical terrain crossing');
 for(let i=0;i<7;i++){
  const mesh=rocks103.children.find(o=>o.name.startsWith('woodland103-rock-'+i+'-'));if(!mesh)throw Error('Missing native103 variant '+i);
  const primitive=native103.meshes[native103.nodes[i].mesh].primitives[0],entry={family:'pine-forest-rock',variant:i},m=mesh.material,d=mesh.customDepthMaterial;
  if(m.name!=='rock_moss_set_02'||m.side!==2||m.metalness!==0||m.transparent||m.map.image.width!==1024||m.normalMap.image.width!==1024||m.roughnessMap.image.width!==1024||d.side!==m.side||d.alphaMap||d.alphaTest)throw Error('103 original PBR/private depth mismatch');
  for(const [key,ai] of Object.entries({position:primitive.attributes.POSITION,normal:primitive.attributes.NORMAL,uv:primitive.attributes.TEXCOORD_0,index:primitive.indices})){
   const a=native103.accessors[ai],b=native103.bufferViews[a.bufferView],offset=(a.byteOffset??0)+(b.byteOffset??0),width=a.componentType===5123?2:4,n=key==='index'?1:key==='uv'?2:3;
   const expected=await hash(new Uint8Array(raw103,offset,a.count*width*n)),actual=await hash((key==='index'?mesh.geometry.index:mesh.geometry.attributes[key]).array);if(expected!==actual)throw Error('103 source geometry changed');entry[key]=actual;
  }geometryHashes.push(entry);
 }
`;
const transform=`
source=source.replaceAll('woodland100:true','woodland103:true').replaceAll('woodland99:true','woodland102:true')
 .replace("u.includes('/woodland87/')||u.includes('/forestasset63/fern_02/')","u.includes('/woodland87/')||u.includes('/forestasset63/fern_02/')||u.includes('/woodland103/')")
 .replace('q=s.woodland100','q=s.woodland103').replaceAll('woodland100-native-low-cover','woodland103-native-low-cover')
 .replace('woodland(?:99|100)-','woodland(?:102|103)-')
 .replace("if(s.woodland99||s.woodland98||s.woodland97||h.trial.group.getObjectByName('woodland99-irregular-mixed-groups'))","if(s.woodland102||s.woodland101||s.woodland99||s.woodland98||s.woodland97)")
 .replace("if(!q.plants||q.variants.length!==4||!q.rockAnchors.length||q.addedTriangles>=428660||q.alphaTriangles!==q.addedTriangles||s.triangles!==baseline.triangles+q.triangleDeltaFrom99||q.maximumAbsoluteContactGap>.00005||q.maximumHeightAboveTerrain>.7||q.newSolidObstacles!==0)","if(!q.plants||q.cover.variants.length!==4||!q.contacts.meshes||q.addedTriangles>1051433||q.alphaTriangles!==q.cover.addedTriangles||s.triangles!==baseline.triangles+q.triangleDeltaFrom102||q.maximumAbsoluteContactGap>.00005||q.cover.maximumHeightAboveTerrain>.7||q.newSolidObstacles!==0)")
 .replace("r.url().includes('/forestasset63/fern_02/textures/fern_02_alpha_1k.png')","r.url().includes('/woodland103/rock_moss_set_02/textures/rock_moss_set_02_rough_1k.jpg')")
 .replace('const owned=new Set();',${JSON.stringify(rockProof)}+'const owned=new Set();')
 .replace('const disposals=',"rocks103.traverse(o=>{if(o.isMesh)for(const r of [o.geometry,o.material,o.customDepthMaterial,...Object.values(o.material).filter(v=>v?.isTexture)])owned.add(r);});const disposals=")
 .replaceAll('whole-final100.png','whole-final103.png');
source=source.replace('remove99 upright assignment; exact source Fern02 low cover; strict alpha/cost/height/contact; original96 floor; once-owned resources','remove102 Karoo shrubs; exact native Pine Forest contact rocks/Fern02; physical burial/source PBR/private depth/cost; original96 floor; once-owned resources');
`;
adapter=adapter.replace("await import('data:text/javascript;base64,'",transform+"\nawait import('data:text/javascript;base64,'");
await import('data:text/javascript;base64,'+Buffer.from(adapter).toString('base64'));
