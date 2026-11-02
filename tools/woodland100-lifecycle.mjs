import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodland88-lifecycle.mjs',import.meta.url),'utf8')
 .replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replaceAll('h.load({woodland88:true})','h.load({woodland100:true})')
 .replace('h.load({woodland79:true})','h.load({woodland99:true})')
 .replace("r.url().includes('/ground-trial/grass_path_2/')","r.url().includes('/forestasset63/fern_02/textures/fern_02_alpha_1k.png')")
 .replace("u.includes('/woodland87/')","u.includes('/woodland87/')||u.includes('/forestasset63/fern_02/')")
 .replace('if(o.isInstancedMesh)list.push','if(o.isInstancedMesh&&!/^woodland(?:99|100)-/.test(o.name))list.push')
 .replace("if(s.triangles!==baseline.triangles-19156||s.woodland88.removedMaskBytes!==16777216)throw Error('Overlay subtraction mismatch');",`
  const q=s.woodland100,assembly=h.trial.group.getObjectByName('woodland100-native-low-cover');
  if(s.woodland99||s.woodland98||s.woodland97||h.trial.group.getObjectByName('woodland99-irregular-mixed-groups'))throw Error('Upright shrub assignment retained');
  if(!q.plants||q.variants.length!==4||!q.rockAnchors.length||q.addedTriangles>=428660||q.alphaTriangles!==q.addedTriangles||s.triangles!==baseline.triangles+q.triangleDeltaFrom99||q.maximumAbsoluteContactGap>.00005||q.maximumHeightAboveTerrain>.7||q.newSolidObstacles!==0)throw Error('Low cover source/cost/contact gate failed '+JSON.stringify(q));
  const hash=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength))),v=>v.toString(16).padStart(2,'0')).join('');
  const originalHashes={};for(const [k,a] of Object.entries({...geometry.attributes,index:geometry.index}))originalHashes[k]=await hash(a.array);
  const native=await (await fetch('/forestasset63/fern_02/fern_02_1k.gltf')).json(),raw=await (await fetch('/forestasset63/fern_02/fern_02.bin')).arrayBuffer(),geometryHashes=[];
  for(let i=0;i<4;i++){
    const primitive=native.meshes[native.nodes[i].mesh].primitives[0],mesh=assembly.children.find(o=>o.name.endsWith(','+i)),entry={variant:i,name:native.nodes[i].name};
    if(!mesh)throw Error('Missing native fern variant');
    const m=mesh.material,d=mesh.customDepthMaterial;
    if(m.name!=='fern_02'||m.alphaTest!==.5||m.transparent||m.metalness!==0||m.side!==2||d.alphaTest!==.5||d.alphaMap!==m.alphaMap||d.map!==m.map||d.side!==m.side||m.map.image.width!==1024||m.normalMap.image.width!==1024||m.roughnessMap.image.width!==1024||m.alphaMap.image.width!==1024)throw Error('Native PBR/MASK/private depth changed');
    for(const [key,accessorIndex] of Object.entries({position:primitive.attributes.POSITION,normal:primitive.attributes.NORMAL,uv:primitive.attributes.TEXCOORD_0,index:primitive.indices})){
      const a=native.accessors[accessorIndex],b=native.bufferViews[a.bufferView],offset=(b.byteOffset??0)+(a.byteOffset??0),width=a.componentType===5123?2:4,n=key==='index'?1:key==='uv'?2:3;
      const expected=await hash(new Uint8Array(raw,offset,a.count*width*n)),actual=await hash((key==='index'?mesh.geometry.index:mesh.geometry.attributes[key]).array);
      if(actual!==expected)throw Error('Native source geometry altered '+key);entry[key]=actual;
    }geometryHashes.push(entry);
  }
  const owned=new Set();assembly.traverse(o=>{if(o.isMesh){owned.add(o);owned.add(o.geometry);owned.add(o.material);owned.add(o.customDepthMaterial);for(const v of Object.values(o.material))if(v?.isTexture)owned.add(v);}});
  const disposals=Array.from(owned,resource=>{const receipt={type:resource.type??'Texture',count:0};resource.addEventListener('dispose',()=>receipt.count++);return receipt;});
 `)
 .replace("if(t.geometry!==geometry||c.resolve!==collision[1]||c.triCount!==collision[4])throw Error('Physical terrain/collision changed');",`
  if(t.geometry!==geometry||c.resolve!==collision[1]||c.triCount!==collision[4])throw Error('Physical terrain/collision changed');
  for(const [k,a] of Object.entries({...geometry.attributes,index:geometry.index}))if(await hash(a.array)!==originalHashes[k])throw Error('Original terrain bytes changed');
  const uniforms=r.properties.get(t.material).uniforms;for(const [i,name] of ['Diffuse','Normal','Arm'].entries())if(uniforms['floor96'+name]?.value!==h.trial.ground96.maps[i])throw Error('96 floor ownership changed');
 `)
 .replace("h.dispose();h.dispose();if(!grove88Exact()||s.disposals!==1)throw Error('Dispose leaked ownership');",`
  h.dispose();h.dispose();if(!grove88Exact()||s.disposals!==1)throw Error('Dispose leaked ownership');
  if(disposals.some(r=>r.count!==1))throw Error('Cover resource not disposed exactly once');
 `)
 .replace('const shadowTarget=sun.shadow.map,data=',"const finalPNG=r.domElement.toDataURL('image/png');const shadowTarget=sun.shadow.map,data=")
 .replace('shadowMap:[2048,2048],nonClearShadowPixels:nonClear','finalPNG,shadowMap:[2048,2048],nonClearShadowPixels:nonClear,source:{geometryHashes,originalHashes,disposals,state:q}')
 .replace("report.checks.push('load OFF leaves",`writeFileSync(resolve(out,'whole-final100.png'),Buffer.from(report.owner.finalPNG.split(',')[1],'base64'));delete report.owner.finalPNG;
 report.checks.push('load OFF leaves`)
 .replace('subtract19156 overlay triangles/16MiB masks','remove99 upright assignment; exact source Fern02 low cover; strict alpha/cost/height/contact; original96 floor; once-owned resources');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
process.exit(process.exitCode??0);
