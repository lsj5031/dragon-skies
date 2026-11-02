import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodland88-lifecycle.mjs',import.meta.url),'utf8')
 .replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replaceAll('h.load({woodland88:true})','h.load({woodland98:true})')
 .replace('h.load({woodland79:true})','h.load({woodland97:true})')
 .replace("r.url().includes('/ground-trial/grass_path_2/')","r.url().includes('/woodland98/searsia_lucida/textures/searsia_lucida_alpha_1k.png')")
 .replace("u.includes('/woodland87/')","u.includes('/woodland87/')||u.includes('/woodland98/')")
 .replace('if(o.isInstancedMesh)list.push','if(o.isInstancedMesh&&!/^woodland9[78]-/.test(o.name))list.push')
 .replace("if(s.triangles!==baseline.triangles-19156||s.woodland88.removedMaskBytes!==16777216)throw Error('Overlay subtraction mismatch');",`
  const q=s.woodland98,assembly=h.trial.group.getObjectByName('woodland98-authored-broad-masses');
  if(s.woodland97||h.trial.group.getObjectByName('woodland97-clustered-pass-through-understory'))throw Error('Failed97 assignment retained');
  if(q.plants!==192||q.variants.length!==7||q.addedTriangles>=8721280||s.triangles!==baseline.triangles+q.triangleDeltaFrom97||q.maximumAbsoluteContactGap>.00005||q.newSolidObstacles!==0)throw Error('Authored mass/cost/contact/collision gate failed '+JSON.stringify({plants:q.plants,triangles:q.addedTriangles,gap:q.maximumAbsoluteContactGap}));
  const hash=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength))),v=>v.toString(16).padStart(2,'0')).join('');
  const originalHashes={};for(const [k,a] of Object.entries({...geometry.attributes,index:geometry.index}))originalHashes[k]=await hash(a.array);
  const partition=await (await fetch('/woodland98/searsia_lucida/MATERIALS.json')).json();
  const raw=await (await fetch('/woodland98/searsia_lucida/searsia_lucida_author_LOD2.glb')).arrayBuffer(),view=new DataView(raw),jsonLength=view.getUint32(12,true),native=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,20,jsonLength))),binOffset=20+jsonLength+8,geometryHashes=[];
  for(let i=0;i<5;i++){
    const node=native.nodes.find(n=>n.name==='searsia_lucida_'+'abcde'[i]+'_LOD2'),primitives=native.meshes[node.mesh].primitives;
    for(let part=0;part<primitives.length;part++){
      const primitive=primitives[part],mesh=assembly.children.find(o=>o.name.endsWith(','+i+','+part)),entry={variant:i,part};
      if(!mesh)throw Error('Missing physical LOD2 primitive');
      const expectedMaterial=partition.variants[node.name].primitives[part].material,foliage=expectedMaterial.endsWith('_leaves'),m=mesh.material,d=mesh.customDepthMaterial;
      if(m.name!==expectedMaterial||m.alphaHash!==foliage||d.alphaHash!==foliage||d.alphaMap!==m.alphaMap||d.map!==m.map||m.map.image.width!==1024||m.normalMap.image.width!==1024||m.roughnessMap.image.width!==1024||foliage&&m.alphaMap.image.width!==1024)throw Error('Proven source PBR/alpha/depth material assignment changed');
      for(const [key,accessorIndex] of Object.entries({position:primitive.attributes.POSITION,normal:primitive.attributes.NORMAL,uv:primitive.attributes.TEXCOORD_0,index:primitive.indices})){
        const accessor=native.accessors[accessorIndex],bufferView=native.bufferViews[accessor.bufferView],offset=binOffset+(bufferView.byteOffset??0)+(accessor.byteOffset??0),width=accessor.componentType===5123?2:4,components=key==='index'?1:key==='uv'?2:3;
        const expected=await hash(new Uint8Array(raw,offset,accessor.count*width*components)),actual=await hash((key==='index'?mesh.geometry.index:mesh.geometry.attributes[key]).array);
        if(actual!==expected)throw Error('Authored LOD2 geometry changed '+i+' '+part+' '+key);entry[key]=actual;
      }geometryHashes.push(entry);
    }
  }
  const owned=new Set();assembly.traverse(o=>{if(o.isMesh){owned.add(o);owned.add(o.geometry);owned.add(o.material);owned.add(o.customDepthMaterial);for(const v of Object.values(o.material))if(v?.isTexture)owned.add(v);}});
  const disposals=Array.from(owned,resource=>{const receipt={type:resource.type??'Texture',count:0};resource.addEventListener('dispose',()=>receipt.count++);return receipt;});
 `)
 .replace("if(t.geometry!==geometry||c.resolve!==collision[1]||c.triCount!==collision[4])throw Error('Physical terrain/collision changed');",`
  if(t.geometry!==geometry||c.resolve!==collision[1]||c.triCount!==collision[4])throw Error('Physical terrain/collision changed');
  for(const [k,a] of Object.entries({...geometry.attributes,index:geometry.index}))if(await hash(a.array)!==originalHashes[k])throw Error('Original terrain changed');
  const uniforms=r.properties.get(t.material).uniforms;for(const [i,name] of ['Diffuse','Normal','Arm'].entries())if(uniforms['floor96'+name]?.value!==h.trial.ground96.maps[i])throw Error('96 floor ownership changed');
 `)
 .replace("h.dispose();h.dispose();if(!grove88Exact()||s.disposals!==1)throw Error('Dispose leaked ownership');",`
  h.dispose();h.dispose();if(!grove88Exact()||s.disposals!==1)throw Error('Dispose leaked ownership');
  if(disposals.some(r=>r.count!==1))throw Error('Mass resource not disposed exactly once');
 `)
 .replace('const shadowTarget=sun.shadow.map,data=',"const finalPNG=r.domElement.toDataURL('image/png');const shadowTarget=sun.shadow.map,data=")
 .replace('shadowMap:[2048,2048],nonClearShadowPixels:nonClear','finalPNG,shadowMap:[2048,2048],nonClearShadowPixels:nonClear,source:{geometryHashes,originalHashes,disposals,state:q}')
 .replace("report.checks.push('load OFF leaves",`writeFileSync(resolve(out,'whole-final98.png'),Buffer.from(report.owner.finalPNG.split(',')[1],'base64'));delete report.owner.finalPNG;
 report.checks.push('load OFF leaves`)
 .replace('subtract19156 overlay triangles/16MiB masks','remove97 assignment; exact authored LOD2 source; lower triangle cost; original triangle contact; unchanged96 floor; once-owned resources');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
process.exit(process.exitCode??0);
