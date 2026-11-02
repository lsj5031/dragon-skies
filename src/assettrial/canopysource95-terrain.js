import * as THREE from 'three';

const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function sourceWeight95(x,z){
  return smooth(Math.min(x-18,20-x,z-579.5,581.5-z)/.45);
}
export function sourceRelief95(x,z,height,minimum){
  const weight=sourceWeight95(x,z);if(!weight)return 0;
  const u=Math.max(0,Math.min(128,(x-18)*64)),v=Math.max(0,Math.min(128,(581.5-z)*64));
  const a=Math.min(127,Math.floor(u)),b=Math.min(127,Math.floor(v)),s=u-a,t=v-b;
  const lerp=(x,y,t)=>x+(y-x)*t;
  const value=lerp(lerp(height[b*129+a],height[b*129+a+1],s),lerp(height[(b+1)*129+a],height[(b+1)*129+a+1],s),t);
  return (value-minimum)/65535*.035*weight;
}

// Conforming local red/green refinement. Every marked edge has ONE midpoint
// index shared by both faces, including faces outside the source footprint.
export function refineTerrain95(original,height,minimum){
  const names=Object.keys(original.attributes),arrays=Object.fromEntries(names.map(k=>[k,Array.from(original.attributes[k].array)]));
  const positions=arrays.position,baseY=Array.from({length:positions.length/3},(_,i)=>positions[i*3+1]);
  let indices=Array.from(original.index.array),rounds=0;
  const edgeKey=(a,b)=>a<b?a+':'+b:b+':'+a;
  const midpoint=(a,b,cache)=>{
    const key=edgeKey(a,b);if(cache.has(key))return cache.get(key);
    const i=positions.length/3;
    for(const name of names){const size=original.attributes[name].itemSize,array=arrays[name];for(let k=0;k<size;k++)array.push((array[a*size+k]+array[b*size+k])/2);}
    baseY.push((baseY[a]+baseY[b])/2);cache.set(key,i);return i;
  };
  for(;rounds<14;rounds++){
    const marked=new Map();
    for(let i=0;i<indices.length;i+=3){
      const tri=indices.slice(i,i+3),xs=tri.map(k=>positions[k*3]),zs=tri.map(k=>positions[k*3+2]);
      if(Math.max(...xs)<18||Math.min(...xs)>20||Math.max(...zs)<579.5||Math.min(...zs)>581.5)continue;
      for(let e=0;e<3;e++){
        const a=tri[e],b=tri[(e+1)%3];
        if(Math.hypot(positions[a*3]-positions[b*3],positions[a*3+2]-positions[b*3+2])>Math.SQRT2/64+1e-8)midpoint(a,b,marked);
      }
    }
    if(!marked.size)break;
    const next=[];
    for(let i=0;i<indices.length;i+=3){
      const [a,b,c]=indices.slice(i,i+3),p=marked.get(edgeKey(a,b)),q=marked.get(edgeKey(b,c)),r=marked.get(edgeKey(c,a));
      const mask=(p!==undefined?1:0)|(q!==undefined?2:0)|(r!==undefined?4:0);
      const faces=[[[a,b,c]],[[a,p,c],[p,b,c]],[[b,q,a],[q,c,a]],[[b,q,p],[a,p,c],[p,q,c]],
        [[c,r,b],[r,a,b]],[[a,p,r],[c,r,b],[r,p,b]],[[c,r,q],[b,q,a],[q,r,a]],[[a,p,r],[p,b,q],[r,q,c],[p,q,r]]][mask];
      for(const face of faces)next.push(...face);
    }
    indices=next;
  }
  if(rounds===14)throw Error('Terrain95 source refinement did not converge');
  let maximumRelief=0,displacedVertices=0;
  const reliefs=new Float32Array(positions.length/3),e=1/128;
  for(let i=0;i<reliefs.length;i++){
    // Sample the coordinates actually stored/rendered, not pre-Float32 midpoints.
    const x=Math.fround(positions[i*3]),z=Math.fround(positions[i*3+2]),relief=sourceRelief95(x,z,height,minimum);
    positions[i*3]=x;positions[i*3+2]=z;
    reliefs[i]=relief;positions[i*3+1]=baseY[i]+relief;
    if(relief>0){
      displacedVertices++;maximumRelief=Math.max(maximumRelief,relief);
      const dx=(sourceRelief95(x+e,z,height,minimum)-sourceRelief95(x-e,z,height,minimum))/(2*e);
      const dz=(sourceRelief95(x,z+e,height,minimum)-sourceRelief95(x,z-e,height,minimum))/(2*e);
      const normal=new THREE.Vector3(arrays.normal[i*3]-dx*arrays.normal[i*3+1],arrays.normal[i*3+1],arrays.normal[i*3+2]-dz*arrays.normal[i*3+1]).normalize();
      normal.toArray(arrays.normal,i*3);
    }
  }
  const geometry=new THREE.BufferGeometry();
  for(const name of names)geometry.setAttribute(name,new THREE.Float32BufferAttribute(arrays[name],original.attributes[name].itemSize));
  geometry.setIndex(indices);geometry.computeBoundingSphere();
  return {geometry,baseY:new Float32Array(baseY),reliefs,rounds,displacedVertices,maximumRelief,
    addedTriangles:(indices.length-original.index.count)/3,originalVertices:original.attributes.position.count};
}

export async function createTerrain95({terrain,material,bytes,resources,group,state}){
  const overlay=group.getObjectByName('woodland94-source-height-soil');
  if(!overlay)throw Error('Terrain95 requires one direct94 overlay');
  const maps=[overlay.material.map,overlay.material.normalMap,overlay.material.roughnessMap];
  const meta=JSON.parse(new TextDecoder().decode(await bytes('/woodland94/forrest_ground_03/height129.json')));
  const height=new Uint16Array(await bytes('/woodland94/forrest_ground_03/height129.u16'));
  if(height.length!==16641||meta.sourceScaleMeters!==.035)throw Error('Terrain95 invalid original source height');
  overlay.removeFromParent();
  for(const r of [overlay.geometry,overlay.material]){resources.delete(r);r.dispose();}
  state.triangles-=state.woodland94.triangles;state.woodland94.supersededBy95=true;
  const original=terrain.geometry,result=refineTerrain95(original,height,meta.minimum);
  resources.add(result.geometry);state.triangles+=result.addedTriangles;
  const before=material.onBeforeCompile,key=material.customProgramCacheKey;
  material.name='woodland95-continuous-terrain-owned-litter';material.customProgramCacheKey=()=>key()+':terrain95';
  material.onBeforeCompile=(shader,renderer)=>{
    before(shader,renderer);
    ['Diffuse','Normal','Arm'].forEach((name,i)=>{shader.uniforms['floor95'+name]={value:maps[i]};});
    shader.fragmentShader=`
      uniform sampler2D floor95Diffuse,floor95Normal,floor95Arm;
      float floor95Weight;vec2 floor95Uv;
    `+shader.fragmentShader.replace('diffuseColor.rgb=mix(diffuseColor.rgb,woodlandDiffuse,woodlandCoverage);',`
      diffuseColor.rgb=mix(diffuseColor.rgb,woodlandDiffuse,woodlandCoverage);
      vec2 floor95Edge=min(vWPos.xz-vec2(18.,579.5),vec2(20.,581.5)-vWPos.xz);
      floor95Weight=smoothstep(0.,.45,min(floor95Edge.x,floor95Edge.y));
      floor95Uv=vec2((vWPos.x-18.)/2.,(581.5-vWPos.z)/2.);
      diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(floor95Diffuse,floor95Uv).rgb,floor95Weight);
    `).replace('metalnessFactor=mix(metalnessFactor,woodlandArm.b,woodlandCoverage);',`
      metalnessFactor=mix(metalnessFactor,woodlandArm.b,woodlandCoverage);
      vec3 floor95Packed=texture2D(floor95Arm,floor95Uv).rgb;
      roughnessFactor=mix(roughnessFactor,floor95Packed.g,floor95Weight);
      metalnessFactor=mix(metalnessFactor,floor95Packed.b,floor95Weight);
    `).replace('#include <clearcoat_normal_fragment_begin>',`
      vec3 floor95N=normalize(texture2D(floor95Normal,floor95Uv).xyz*2.-1.);
      normal=normalize(mix(normal,bankFrame(-vViewPosition,normal,floor95Uv)*floor95N,floor95Weight));
      #include <clearcoat_normal_fragment_begin>
    `).replace('reflectedLight.indirectDiffuse*=mix(1.,woodlandArm.r,woodlandCoverage);',`
      reflectedLight.indirectDiffuse*=mix(1.,woodlandArm.r,woodlandCoverage);
      reflectedLight.indirectDiffuse*=mix(1.,texture2D(floor95Arm,floor95Uv).r,floor95Weight);
    `);
    if(!shader.fragmentShader.includes('vec2 floor95Edge='))throw Error('Terrain95 continuous terrain hook missing');
  };
  const geometryBytes=Object.values(result.geometry.attributes).reduce((n,a)=>n+a.array.byteLength,0)+result.geometry.index.array.byteLength;
  state.woodland95={removedOverlayActors:1,overlayActors:0,terrainVisualSurfaces:1,originalGeometryUUID:original.uuid,
    originalTerrainTriangles:original.index.count/3,visualTerrainTriangles:result.geometry.index.count/3,
    addedTerrainTriangles:result.addedTriangles,removedOverlayTriangles:state.woodland94.triangles,
    triangleDeltaFrom94:result.addedTriangles-state.woodland94.triangles,originalVertices:result.originalVertices,
    visualVertices:result.geometry.attributes.position.count,displacedVertices:result.displacedVertices,
    maximumRelief:result.maximumRelief,geometryBytes,rounds:result.rounds,nativeTileMeters:2,authoredScaleMeters:.035,
    sourceSampleSpacingMeters:1/64,maximumEdgeMeters:Math.SQRT2/64,materialConnectionMeters:.45,originalGeometryUnmodified:true,
    policy:'ONE existing terrain owner; shared-index conforming local refinement and authored source height; exact original planar substrate outside source; same continuous owned material; unchanged static gameplay collision envelope'};
  return {geometry:result.geometry,original,baseY:result.baseY,reliefs:result.reliefs,maps,
    show(on){terrain.geometry=on?result.geometry:original;},dispose(){terrain.geometry=original;}};
}
