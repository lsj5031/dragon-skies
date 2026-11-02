import * as THREE from 'three';

const outline=[[18.05,579.75],[18.68,579.52],[19.28,579.68],[19.95,580.3],[19.8,581.14],[19.02,581.48],[18.12,581.02]];
function distance(x,z){
  let inside=false,nearest=Infinity;
  for(let i=0,j=outline.length-1;i<outline.length;j=i++){
    const [a,b]=outline[i],[c,d]=outline[j],dx=c-a,dz=d-b;
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
    const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
    nearest=Math.min(nearest,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  return inside?nearest:-nearest;
}

export async function createSoil94({bytes,guard,urls,resources,group,state,heightAt}){
  // Remove the failed above-ground canopy assignment, including instance buffers.
  const leaves=group.getObjectByName('woodland93-native-leaf-patch'),removed=new Set();
  if(!leaves)throw Error('Soil94 requires direct93 assignment');
  leaves.traverse(o=>{if(o.isMesh){removed.add(o);removed.add(o.geometry);removed.add(o.material);for(const t of Object.values(o.material))if(t?.isTexture)removed.add(t);}});
  leaves.removeFromParent();
  for(const r of removed){resources.delete(r);r.dispose();}
  state.triangles-=54400;state.woodland93.supersededBy94=true;
  const base='/woodland94/forrest_ground_03/';
  const meta=JSON.parse(new TextDecoder().decode(await bytes(base+'height129.json')));
  const raw=await bytes(base+'height129.u16'),height=new Uint16Array(raw);
  if(height.length!==129*129||meta.sourceScaleMeters!==.035)throw Error('Soil94 invalid authored height field');
  const textures=await Promise.all(['diff','nor_gl','arm'].map(async channel=>{
    const data=await bytes(base+`forrest_ground_03_${channel}_1k.jpg`),url=URL.createObjectURL(new Blob([data],{type:'image/jpeg'}));urls.add(url);
    const map=await new THREE.TextureLoader().loadAsync(url);resources.add(map);guard();
    map.wrapS=map.wrapT=THREE.RepeatWrapping;if(channel==='diff')map.colorSpace=THREE.SRGBColorSpace;return map;
  }));
  guard();
  const positions=[],uv=[],indices=[],clearances=[],edgeWeights=[],n=128;
  for(let row=0;row<=n;row++)for(let col=0;col<=n;col++){
    const x=18+col/n*2,z=581.5-row/n*2,d=distance(x,z);
    const t=Math.max(0,Math.min(1,d/.14)),weight=t*t*(3-2*t);
    const relief=(height[row*129+col]-meta.minimum)/65535*meta.sourceScaleMeters*weight;
    // Original terrain remains the gameplay surface. New art settles onto it.
    positions.push(x,heightAt(x,z)+.0015+relief,z);uv.push(col/n,row/n);
    clearances.push(.0015+relief);edgeWeights.push(weight);
  }
  for(let row=0;row<n;row++)for(let col=0;col<n;col++){
    const a=row*129+col,b=a+1,c=a+129,d=c+1;
    for(const tri of [[a,b,c],[b,d,c]])if(tri.every(i=>distance(positions[i*3],positions[i*3+2])>0))indices.push(...tri);
  }
  const geometry=new THREE.BufferGeometry();resources.add(geometry);
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();
  const material=new THREE.MeshStandardMaterial({map:textures[0],normalMap:textures[1],aoMap:textures[2],roughnessMap:textures[2],metalnessMap:textures[2],roughness:1,metalness:0});
  resources.add(material);material.name='woodland94-native-pine-needle-soil';
  const mesh=new THREE.Mesh(geometry,material);mesh.name='woodland94-source-height-soil';
  mesh.customDepthMaterial=group.getObjectByName('woodland91-authored-litter').children[0].children[0].customDepthMaterial;
  group.add(mesh);state.triangles+=indices.length/3;
  state.woodland94={patches:1,source:base,triangles:indices.length/3,removedGreenTriangles:54400,triangleDeltaFrom93:indices.length/3-54400,
    geometryBytes:positions.length*4+uv.length*4+positions.length*4+geometry.index.array.byteLength,sourceTextures:3,
    sourceScaleMeters:meta.sourceScaleMeters,sourceMidlevel:meta.sourceMidlevel,nativeTileMeters:2,sampleSpacingMeters:2/128,
    maximumClearance:Math.max(...clearances),minimumClearance:Math.min(...clearances),edgeWidthMeters:.14,outline,
    sourceHeightMinimum:meta.minimum,sourceHeightMaximum:meta.maximum,
    policy:'one connected source-height soil/needle patch, native2m UV and authored35mm displacement scale; source minimum translated to original ground;14cm geometric taper to1.5mm contact seam; no new gameplay collider; small raised passable visual surface, fullrig/log safety still release blockers'};
}
