import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodland88-lifecycle.mjs',import.meta.url),'utf8')
 .replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replaceAll('h.load({woodland88:true})','h.load({woodland97:true})')
 .replace('h.load({woodland79:true})','h.load({woodland96:true})')
 .replace("r.url().includes('/ground-trial/grass_path_2/')","r.url().includes('/woodland97/shrub_02/textures/shrub_02_alpha_1k.png')")
 .replace("u.includes('/woodland87/')","u.includes('/woodland87/')||u.includes('/woodland97/')")
 .replace('if(o.isInstancedMesh)list.push','if(o.isInstancedMesh&&!o.name.startsWith("woodland97-shrub-"))list.push')
 .replace("if(s.triangles!==baseline.triangles-19156||s.woodland88.removedMaskBytes!==16777216)throw Error('Overlay subtraction mismatch');",`
  const q=s.woodland97,assembly=h.trial.group.getObjectByName('woodland97-clustered-pass-through-understory');
  if(q.plants<1200||q.variants.length!==4||s.triangles!==baseline.triangles+q.addedTriangles||q.maximumAbsoluteContactGap>.00005||q.newSolidObstacles!==0)throw Error('Native clustered/contact/collision gate failed');
  if(assembly.children.reduce((n,o)=>n+o.count,0)!==q.plants)throw Error('Actual plant count mismatch');
  const hash=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength))),v=>v.toString(16).padStart(2,'0')).join('');
  const originalHashes={};for(const [k,a] of Object.entries({...geometry.attributes,index:geometry.index}))originalHashes[k]=await hash(a.array);
  const native=await (await fetch('/woodland97/shrub_02/shrub_02_1k.gltf')).json(),bin=await (await fetch('/woodland97/shrub_02/shrub_02.bin')).arrayBuffer();
  const geometryHashes=[];
  for(let i=0;i<4;i++){
    const mesh=assembly.children.find(o=>o.name.endsWith(','+i)),primitive=native.meshes[i].primitives[0],entry={};
    for(const [key,accessorIndex] of Object.entries({position:primitive.attributes.POSITION,normal:primitive.attributes.NORMAL,uv:primitive.attributes.TEXCOORD_0,index:primitive.indices})){
      const accessor=native.accessors[accessorIndex],view=native.bufferViews[accessor.bufferView],offset=(view.byteOffset??0)+(accessor.byteOffset??0);
      const width=key==='index'?2:4,components=key==='index'?1:key==='uv'?2:3;
      const expected=await hash(new Uint8Array(bin,offset,accessor.count*width*components)),actual=await hash((key==='index'?mesh.geometry.index:mesh.geometry.attributes[key]).array);
      if(actual!==expected)throw Error('Original native shrub attribute mismatch '+i+' '+key);entry[key]=actual;
    }geometryHashes.push(entry);
  }
  const owned=new Set();assembly.traverse(o=>{if(o.isMesh){owned.add(o);owned.add(o.geometry);owned.add(o.material);owned.add(o.customDepthMaterial);for(const v of Object.values(o.material))if(v?.isTexture)owned.add(v);}});
  const disposals=Array.from(owned,resource=>{const receipt={type:resource.type??'Texture',count:0};resource.addEventListener('dispose',()=>receipt.count++);return receipt;});
 `)
 .replace("if(t.geometry!==geometry||c.resolve!==collision[1]||c.triCount!==collision[4])throw Error('Physical terrain/collision changed');",`
  if(t.geometry!==geometry||c.resolve!==collision[1]||c.triCount!==collision[4])throw Error('Physical terrain/collision changed');
  for(const [k,a] of Object.entries({...geometry.attributes,index:geometry.index}))if(await hash(a.array)!==originalHashes[k])throw Error('Original terrain bytes changed');
  const uniforms=r.properties.get(t.material).uniforms;
  for(const [i,name] of ['Diffuse','Normal','Arm'].entries())if(uniforms['floor96'+name]?.value!==h.trial.ground96.maps[i])throw Error('96 floor ownership changed');
 `)
 .replace("h.dispose();h.dispose();if(!grove88Exact()||s.disposals!==1)throw Error('Dispose leaked ownership');",`
  h.dispose();h.dispose();if(!grove88Exact()||s.disposals!==1)throw Error('Dispose leaked ownership');
  if(disposals.some(r=>r.count!==1))throw Error('New understory resource not disposed exactly once');
 `)
 .replace('const shadowTarget=sun.shadow.map,data=',"const finalPNG=r.domElement.toDataURL('image/png');const shadowTarget=sun.shadow.map,data=")
 .replace('shadowMap:[2048,2048],nonClearShadowPixels:nonClear','finalPNG,shadowMap:[2048,2048],nonClearShadowPixels:nonClear,source:{geometryHashes,originalHashes,disposals,state:q}')
 .replace("report.checks.push('load OFF leaves",`writeFileSync(resolve(out,'whole-final97.png'),Buffer.from(report.owner.finalPNG.split(',')[1],'base64'));delete report.owner.finalPNG;
 report.checks.push('load OFF leaves`)
 .replace('subtract19156 overlay triangles/16MiB masks','four exact original shrub variants; clustered plants; source-triangle contact; unchanged96 floor; exactly-once resources');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
process.exit(process.exitCode??0);
