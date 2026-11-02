import * as THREE from 'three';

function hull(points){
  const sorted=points.map(p=>[p.x,p.z]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const half=rows=>{const h=[];for(const p of rows){while(h.length>1&&cross(h.at(-2),h.at(-1),p)<=0)h.pop();h.push(p);}return h.slice(0,-1);};
  return [...half(sorted),...half([...sorted].reverse())];
}

export function removeFloorCopies88({group,resources,state}){
  const details=group.getObjectByName('woodland79-floor-detail');
  let removedTriangles=0,removedMaskBytes=0;
  // Retain all192 fern instances. Remove the old transparent terrain copies.
  for(const mesh of [...details.children].filter(o=>!o.isInstancedMesh)){
    removedTriangles+=mesh.geometry.attributes.position.count/3;
    removedMaskBytes+=mesh.material.alphaMap.image.data.byteLength;
    for(const owned of [mesh.geometry,mesh.material.alphaMap,mesh.material]){
      resources.delete(owned);owned.dispose();
    }
    mesh.removeFromParent();
  }
  state.triangles-=removedTriangles;
  return {removedFloorTriangles:removedTriangles,removedMaskBytes};
}

export function createGrove88({terrain,material,group,resources,state,maps}){
  const roots=state.placements.filter(p=>p.kind.includes('fir'));
  if(roots.length!==8)throw Error('Grove88 requires the eight unchanged near trees');
  const boundary=hull(roots),subtraction=removeFloorCopies88({group,resources,state});
  const edges=boundary.map((a,i)=>{
    const b=boundary[(i+1)%boundary.length],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
    return `groveDistance=max(groveDistance,dot(vWPos.xz-vec2(${a[0].toFixed(6)},${a[1].toFixed(6)}),vec2(${(dz/length).toFixed(8)},${(-dx/length).toFixed(8)})));`;
  }).join('\n');
  const before=material.onBeforeCompile,key=material.customProgramCacheKey;
  material.name='woodland88-contiguous-asset-backed-grove';
  material.customProgramCacheKey=()=>key()+':grove88';
  material.onBeforeCompile=(shader,renderer)=>{
    before(shader,renderer);
    ['Diffuse','Normal','Arm'].forEach((channel,i)=>{
      shader.uniforms['litter'+channel].value=maps.grass_path_2[i];
    });
    if(!shader.fragmentShader.includes('woodlandLitter=0.;'))throw Error('Grove88 terrain blend hook missing');
    shader.fragmentShader=shader.fragmentShader.replace('woodlandLitter=0.;',`
      float groveDistance=-1e6;
      ${edges}
      // Break the grove edge with the actual grass roughness/AO pattern.
      // One joined substrate, not separate root-distance islands.
      float edgeAsset=texture2D(grassDiffuse,grassUv*.07).g;
      float edgeBreak=(edgeAsset-.15)*20.;
      woodlandLitter=1.-smoothstep(-3.,10.,groveDistance+edgeBreak);
    `).replace('litterUv=vec2(vWPos.x,-vWPos.z)/2.1;',`
      litterUv=vec2(vWPos.x,-vWPos.z);
      vec2 soilUvB=mat2(.819152,-.573576,.573576,.819152)*litterUv+vec2(17.31,-11.17);
      float soilPhase=clamp(.2+edgeAsset*2.,.25,.75);
    `).replace('texture2D(litterArm,litterUv).rgb',
      'mix(texture2D(litterArm,litterUv).rgb,texture2D(litterArm,soilUvB).rgb,soilPhase)')
      .replace('texture2D(litterDiffuse,litterUv).rgb',
        'mix(texture2D(litterDiffuse,litterUv).rgb,texture2D(litterDiffuse,soilUvB).rgb,soilPhase)')
      .replace('bankFrame(-vViewPosition,normal,litterUv)*litterN,woodlandLitter)',
        'normalize(mix(bankFrame(-vViewPosition,normal,litterUv)*litterN,bankFrame(-vViewPosition,normal,soilUvB)*normalize(texture2D(litterNormal,soilUvB).xyz*2.-1.),soilPhase)),woodlandLitter)');
  };
  // The rejected autumn-leaf assignment is not kept resident in the soil trial.
  for(const texture of maps.forest_floor){resources.delete(texture);texture.dispose();}
  state.woodland88={trees:208,ferns:240,nearTrees:8,addedTrees:0,boundary,
    ...subtraction,addedGeometryBytes:0,
    addedTextureBytes:0,textureSources:['grass001','grass_path_2'],tileMeters:[1.4,1],soilPhases:2,
    policy:'one continuous forest-floor surface on original terrain, asset-map edge blend; no tinted overlays, disks, root warp or extra burial'};
}

// Reuse the game's existing solar light and Three shadow-map support. No
// relighting, replacement sun, tone mapping, camera or collision modifications.
export function createGroveShadows88({scene,renderer,terrain,group,rocks}){
  const sun=scene.children.find(o=>o.isDirectionalLight);
  if(!sun||sun.castShadow||sun.shadow.map)throw Error('Grove88 requires an unowned original sun');
  const shadow=sun.shadow,camera=shadow.camera;
  const oldRenderer=Object.fromEntries(['enabled','type','autoUpdate','needsUpdate'].map(k=>[k,renderer.shadowMap[k]]));
  const oldCamera=Object.fromEntries(['left','right','top','bottom','near','far'].map(k=>[k,camera[k]]));
  const oldSize=shadow.mapSize.clone(),oldBias=[shadow.bias,shadow.normalBias],flags=new Map();
  const box=new THREE.Box3(new THREE.Vector3(-12,-10,525),new THREE.Vector3(62,55,606));
  sun.updateMatrixWorld(true);sun.target.updateMatrixWorld(true);shadow.updateMatrices(sun);
  const fitted=new THREE.Box3();
  for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])
    fitted.expandByPoint(new THREE.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse));
  Object.assign(camera,{left:fitted.min.x-4,right:fitted.max.x+4,bottom:fitted.min.y-4,top:fitted.max.y+4,
    near:Math.max(.1,-fitted.max.z-20),far:Math.max(50,-fitted.min.z+20)});
  camera.updateProjectionMatrix();shadow.mapSize.set(2048,2048);
  shadow.bias=-.00008;shadow.normalBias=.025;
  const configure=o=>{
    if(!o.isMesh||flags.has(o))return;
    flags.set(o,[o.castShadow,o.receiveShadow]);o.receiveShadow=true;
    // Native-cell trees cast only where their unchanged bounds touch the grove.
    const caster=!o.isInstancedMesh||!o.name.startsWith('woodland78-native-cell-')||
      new THREE.Box3().setFromObject(o).intersectsBox(box);
    o.castShadow=caster;
  };
  configure(terrain);group.updateWorldMatrix(true,true);group.traverse(configure);rocks?.traverse(configure);
  sun.castShadow=true;
  Object.assign(renderer.shadowMap,{enabled:true,type:THREE.PCFSoftShadowMap,autoUpdate:true,needsUpdate:true});
  let disposed=false;
  return {state:{mapSize:2048,depthPasses:1,solarLightUnchanged:true,
    camera:{left:camera.left,right:camera.right,bottom:camera.bottom,top:camera.top,near:camera.near,far:camera.far},
    shadowCasters:[...flags.keys()].filter(o=>o.castShadow).length},
    dispose(){
      if(disposed)return;disposed=true;
      for(const [o,values] of flags)[o.castShadow,o.receiveShadow]=values;
      sun.castShadow=false;Object.assign(camera,oldCamera);camera.updateProjectionMatrix();
      shadow.map?.dispose();shadow.map=null;shadow.mapPass?.dispose();shadow.mapPass=null;
      shadow.mapSize.copy(oldSize);[shadow.bias,shadow.normalBias]=oldBias;
      Object.assign(renderer.shadowMap,oldRenderer);
    }};
}
