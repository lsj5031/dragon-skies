import {readFileSync} from 'node:fs';
let adapter=readFileSync(new URL('./woodland100-lifecycle.mjs',import.meta.url),'utf8');
adapter=adapter.replace("new URL('./woodland88-lifecycle.mjs',import.meta.url)",JSON.stringify(new URL('./woodland88-lifecycle.mjs',import.meta.url).pathname))
 .replace("new URL('./woodlanddepth71-browser.mjs',import.meta.url).href",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href));
const massProof=`
  const massAssembly=h.trial.group.getObjectByName('woodland101-selective-source-masses');
  const partition=await (await fetch('/woodland98/searsia_lucida/MATERIALS.json')).json();
  const massRaw=await (await fetch('/woodland98/searsia_lucida/searsia_lucida_author_LOD2.glb')).arrayBuffer(),view=new DataView(massRaw),jsonLength=view.getUint32(12,true),massNative=JSON.parse(new TextDecoder().decode(new Uint8Array(massRaw,20,jsonLength))),binOffset=20+jsonLength+8;
  for(let i=0;i<5;i++){
    const node=massNative.nodes.find(n=>n.name==='searsia_lucida_'+'abcde'[i]+'_LOD2');
    for(const [part,p] of massNative.meshes[node.mesh].primitives.entries()){
      const mesh=massAssembly.children.find(o=>o.name.endsWith(','+i+','+part)),entry={family:'shrub',variant:i,part};
      if(!mesh)throw Error('Missing native selective mass');
      const expectedMaterial=partition.variants[node.name].primitives[part].material,foliage=expectedMaterial.endsWith('_leaves'),m=mesh.material,d=mesh.customDepthMaterial;
      if(m.name!==expectedMaterial||m.alphaHash!==foliage||d.alphaHash!==foliage||d.alphaMap!==m.alphaMap||d.map!==m.map||m.map.image.width!==1024||m.normalMap.image.width!==1024||m.roughnessMap.image.width!==1024||foliage&&m.alphaMap.image.width!==1024)throw Error('Source shrub PBR/alpha/depth mismatch');
      for(const [key,ai] of Object.entries({position:p.attributes.POSITION,normal:p.attributes.NORMAL,uv:p.attributes.TEXCOORD_0,index:p.indices})){
        const a=massNative.accessors[ai],b=massNative.bufferViews[a.bufferView],offset=binOffset+(b.byteOffset??0)+(a.byteOffset??0),width=a.componentType===5123?2:4,n=key==='index'?1:key==='uv'?2:3;
        const expected=await hash(new Uint8Array(massRaw,offset,a.count*width*n)),actual=await hash((key==='index'?mesh.geometry.index:mesh.geometry.attributes[key]).array);
        if(actual!==expected)throw Error('Source shrub geometry changed');entry[key]=actual;
      }geometryHashes.push(entry);
    }
  }
`;
const transform=`
source=source.replaceAll('woodland100:true','woodland101:true').replaceAll('woodland99:true','woodland100:true')
 .replace('q=s.woodland100','q=s.woodland101')
 .replaceAll('woodland100-native-low-cover','woodland101-connected-low-cover')
 .replace('woodland(?:99|100)-','woodland(?:100|101)-')
 .replace("if(s.woodland99||s.woodland98||s.woodland97||h.trial.group.getObjectByName('woodland99-irregular-mixed-groups'))","if(s.woodland100||s.woodland99||s.woodland98||s.woodland97)")
 .replace("if(!q.plants||q.variants.length!==4||!q.rockAnchors.length||q.addedTriangles>=428660||q.alphaTriangles!==q.addedTriangles||s.triangles!==baseline.triangles+q.triangleDeltaFrom99||q.maximumAbsoluteContactGap>.00005||q.maximumHeightAboveTerrain>.7||q.newSolidObstacles!==0)","if(!q.plants||q.cover.variants.length!==4||q.masses.plants>17||q.addedTriangles>2037781||q.alphaTriangles>1350000||s.triangles!==baseline.triangles+q.triangleDeltaFrom100||q.maximumAbsoluteContactGap>.00005||q.cover.maximumHeightAboveTerrain>.7||q.newSolidObstacles!==0)")
 .replace("r.url().includes('/forestasset63/fern_02/textures/fern_02_alpha_1k.png')","r.url().includes('/woodland98/searsia_lucida/textures/searsia_lucida_alpha_1k.png')")
 .replace('const owned=new Set();assembly.traverse',${JSON.stringify(massProof)}+'const owned=new Set();for(const assembly of [h.trial.group.getObjectByName("woodland101-connected-low-cover"),massAssembly])assembly.traverse')
 .replaceAll('whole-final100.png','whole-final101.png');
`;
adapter=adapter.replace("await import('data:text/javascript;base64,'",transform+"\nawait import('data:text/javascript;base64,'");
await import('data:text/javascript;base64,'+Buffer.from(adapter).toString('base64'));
