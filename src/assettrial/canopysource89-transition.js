import * as THREE from 'three';
import {nativeCrownBounds} from './canopysource73-ownership.js';
import {removeFloorCopies88} from './canopysource88-grove.js';

export function createTransition89({material,group,resources,state,maps}){
  const near=state.placements.filter(p=>p.kind.includes('fir'));
  if(near.length!==8)throw Error('Transition89 requires unchanged eight-tree grove');
  const crowns=nativeCrownBounds(group).filter(b=>{
    const x=(b.min.x+b.max.x)/2,z=(b.min.z+b.max.z)/2;
    return near.some(p=>Math.hypot(p.x-x,p.z-z)<22);
  }).map(b=>({x:(b.min.x+b.max.x)/2,z:(b.min.z+b.max.z)/2,
    sx:(b.max.x-b.min.x)/2+3,sz:(b.max.z-b.min.z)/2+3}));
  if(crowns.length<8)throw Error('Transition89 crown support incomplete');
  const bounds={minX:Math.min(...crowns.map(c=>c.x-4*c.sx)),maxX:Math.max(...crowns.map(c=>c.x+4*c.sx)),
    minZ:Math.min(...crowns.map(c=>c.z-4*c.sz)),maxZ:Math.max(...crowns.map(c=>c.z+4*c.sz))};
  const ferns=[...state.woodland79.placements,...state.placements.filter(p=>p.kind.includes('fern'))];
  const size=256,data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const wx=THREE.MathUtils.lerp(bounds.minX,bounds.maxX,x/(size-1)),wz=THREE.MathUtils.lerp(bounds.minZ,bounds.maxZ,y/(size-1));
    let density=0,understory=0;
    for(const c of crowns)density+=Math.exp(-.5*(((wx-c.x)/c.sx)**2+((wz-c.z)/c.sz)**2));
    for(const f of ferns){const dx=wx-f.x,dz=wz-f.z;if(Math.abs(dx)<4&&Math.abs(dz)<4)understory+=Math.exp(-(dx*dx+dz*dz)/2);}
    const i=(y*size+x)*4;
    data[i]=Math.round(255*(1-Math.exp(-density*.8)));
    data[i+1]=Math.round(255*(1-Math.exp(-understory*.4)));data[i+3]=255;
  }
  const field=new THREE.DataTexture(data,size,size);field.minFilter=field.magFilter=THREE.LinearFilter;
  field.needsUpdate=true;resources.add(field);
  const subtraction=removeFloorCopies88({group,resources,state});
  const before=material.onBeforeCompile,key=material.customProgramCacheKey;
  material.name='woodland89-canopy-supported-transition';material.customProgramCacheKey=()=>key()+':transition89';
  const sample=(name,scale='')=>`(texture2D(${name},soilA${scale}).rgb*soilWeights.x+texture2D(${name},soilB${scale}).rgb*soilWeights.y+texture2D(${name},soilC${scale}).rgb*soilWeights.z)`;
  const normal=(name,scale='')=>`normalize(${['A','B','C'].map((p,i)=>
    `bankFrame(-vViewPosition,normal,soil${p}${scale})*normalize(texture2D(${name},soil${p}${scale}).xyz*2.-1.)*soilWeights.${'xyz'[i]}`).join('+')})`;
  material.onBeforeCompile=(shader,renderer)=>{
    before(shader,renderer);
    ['Diffuse','Normal','Arm'].forEach((channel,i)=>{shader.uniforms['litter'+channel].value=maps.grass_path_2[i];});
    shader.uniforms.groveField89={value:field};
    shader.uniforms.groveBounds89={value:new THREE.Vector4(bounds.minX,bounds.minZ,bounds.maxX-bounds.minX,bounds.maxZ-bounds.minZ)};
    if(!shader.fragmentShader.includes('woodlandLitter=0.;'))throw Error('Transition89 terrain hook missing');
    shader.fragmentShader=`
      uniform sampler2D groveField89;
      uniform vec4 groveBounds89;
      vec2 soilPoint89(vec2 uv,vec2 cell){
        float seed=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);
        float angle=seed*6.2831853;
        return mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*uv+
          vec2(fract(seed*17.31),fract(seed*43.17))*31.;
      }
    `+shader.fragmentShader.replace('woodlandLitter=0.;',`
      vec2 fieldUv=(vWPos.xz-groveBounds89.xy)/groveBounds89.zw;
      vec2 groveField=texture2D(groveField89,fieldUv).rg;
      vec2 grid=mat2(1.,0.,-.57735027,1.15470054)*vWPos.xz/6.;
      vec2 cell=floor(grid),f=fract(grid),a,b,c;
      vec3 soilWeights;
      if(f.x+f.y<1.){
        a=cell;b=cell+vec2(1.,0.);c=cell+vec2(0.,1.);
        soilWeights=vec3(1.-f.x-f.y,f.x,f.y);
      }else{
        a=cell+vec2(1.,1.);b=cell+vec2(0.,1.);c=cell+vec2(1.,0.);
        soilWeights=vec3(f.x+f.y-1.,1.-f.x,1.-f.y);
      }
      soilWeights*=soilWeights;soilWeights/=dot(soilWeights,vec3(1.));
      vec2 nativeUv=vec2(vWPos.x,-vWPos.z);
      vec2 soilA=soilPoint89(nativeUv,a),soilB=soilPoint89(nativeUv,b),soilC=soilPoint89(nativeUv,c);
      float nativeGrass=${sample('grassDiffuse','/1.4')}.g;
      float groveSampleWeight=smoothstep(0.,.15,groveField.r);
      // Crown falloff joins across actual trees; fern occupancy retains small
      // vegetation islands. Native source grass breaks the fine transition.
      woodlandLitter=clamp(groveField.r+(nativeGrass-.15)*3.*groveField.r*(1.-groveField.r),0.,1.);
      woodlandLitter*=1.-.22*groveField.g;
    `).replace('litterUv=vec2(vWPos.x,-vWPos.z)/2.1;','litterUv=vec2(vWPos.x,-vWPos.z);')
      .replace('texture2D(grassArm,grassUv).rgb',`mix(texture2D(grassArm,grassUv).rgb,${sample('grassArm','/1.4')},groveSampleWeight)`)
      .replace('texture2D(grassDiffuse,grassUv).rgb',`mix(texture2D(grassDiffuse,grassUv).rgb,${sample('grassDiffuse','/1.4')},groveSampleWeight)`)
      .replace('texture2D(litterArm,litterUv).rgb',sample('litterArm'))
      .replace('texture2D(litterDiffuse,litterUv).rgb',sample('litterDiffuse'))
      .replace('bankFrame(-vViewPosition,normal,litterUv)*litterN,woodlandLitter)',
        `${normal('litterNormal')},woodlandLitter)`)
      .replace('bankFrame(-vViewPosition,normal,grassUv)*grassN',
        `normalize(mix(bankFrame(-vViewPosition,normal,grassUv)*grassN,${normal('grassNormal','/1.4')},groveSampleWeight))`);
  };
  for(const t of maps.forest_floor){resources.delete(t);t.dispose();}
  state.woodland89={trees:208,ferns:240,addedTrees:0,addedTriangles:0,...subtraction,
    crownSupports:crowns.length,fernSupports:ferns.length,bounds,fieldSize:size,fieldBytes:data.byteLength,
    soilSamplePhases:3,soilTileMeters:1,grassTileMeters:1.4,spatialCellMeters:6,
    policy:'continuous actual-crown/fern density and native-map transition; no convex outline, root disks, tint or geometry changes'};
  return {field,bounds};
}
