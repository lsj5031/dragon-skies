import * as THREE from 'three';
import {PATCH74} from './canopysource74-patch.js';

export function groveWeight96(x,z){
  const d=Math.min(x-PATCH74.minX,PATCH74.maxX-x,z-PATCH74.minZ,PATCH74.maxZ-z);
  const t=Math.max(0,Math.min(1,(d+18)/18));return t*t*(3-2*t);
}

// Replace the old floor shader, not another layer over its root/fern assignments.
export function configureGround96(material,original,maps){
  material.name='woodland96-native-grove-forest-ground';
  material.customProgramCacheKey=()=>original.customProgramCacheKey()+':ground96';
  material.onBeforeCompile=(shader,renderer)=>{
    original.onBeforeCompile.call(material,shader,renderer);
    ['Diffuse','Normal','Arm'].forEach((name,i)=>{shader.uniforms['floor96'+name]={value:maps[i]};});
    const sample=name=>`(texture2D(${name},floor96A).rgb*floor96Weights.x+texture2D(${name},floor96B).rgb*floor96Weights.y+texture2D(${name},floor96C).rgb*floor96Weights.z)`;
    shader.fragmentShader=`
      uniform sampler2D floor96Diffuse,floor96Normal,floor96Arm;
      float floor96Weight;
      vec2 floor96A,floor96B,floor96C;
      vec3 floor96Weights,floor96Packed;
      vec2 floor96Point(vec2 uv,vec2 cell){
        float seed=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);
        float angle=seed*6.2831853;
        return mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*uv+
          vec2(fract(seed*17.31),fract(seed*43.17))*31.;
      }
    `+shader.fragmentShader.replace('#include <alphamap_fragment>',`
      #include <alphamap_fragment>
      vec2 floor96Edge=min(vWPos.xz-vec2(${PATCH74.minX}.,${PATCH74.minZ}.),vec2(${PATCH74.maxX}.,${PATCH74.maxZ}.)-vWPos.xz);
      floor96Weight=smoothstep(-18.,0.,min(floor96Edge.x,floor96Edge.y));
      vec2 floor96Grid=mat2(1.,0.,-.57735027,1.15470054)*vWPos.xz/6.;
      vec2 floor96Cell=floor(floor96Grid),floor96F=fract(floor96Grid),a,b,c;
      if(floor96F.x+floor96F.y<1.){
        a=floor96Cell;b=a+vec2(1.,0.);c=a+vec2(0.,1.);
        floor96Weights=vec3(1.-floor96F.x-floor96F.y,floor96F.x,floor96F.y);
      }else{
        a=floor96Cell+vec2(1.,1.);b=floor96Cell+vec2(0.,1.);c=floor96Cell+vec2(1.,0.);
        floor96Weights=vec3(floor96F.x+floor96F.y-1.,1.-floor96F.x,1.-floor96F.y);
      }
      floor96Weights*=floor96Weights;floor96Weights/=dot(floor96Weights,vec3(1.));
      vec2 floor96NativeUv=vec2(vWPos.x,-vWPos.z)/2.;
      floor96A=floor96Point(floor96NativeUv,a);floor96B=floor96Point(floor96NativeUv,b);floor96C=floor96Point(floor96NativeUv,c);
      floor96Packed=${sample('floor96Arm')};
      diffuseColor.rgb=mix(diffuseColor.rgb,${sample('floor96Diffuse')},floor96Weight);
    `).replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,floor96Packed.g,floor96Weight);
      metalnessFactor=mix(metalnessFactor,floor96Packed.b,floor96Weight);
    `).replace('#include <clearcoat_normal_fragment_begin>',`
      vec3 floor96N=normalize(
        bankFrame(-vViewPosition,normal,floor96A)*normalize(texture2D(floor96Normal,floor96A).xyz*2.-1.)*floor96Weights.x+
        bankFrame(-vViewPosition,normal,floor96B)*normalize(texture2D(floor96Normal,floor96B).xyz*2.-1.)*floor96Weights.y+
        bankFrame(-vViewPosition,normal,floor96C)*normalize(texture2D(floor96Normal,floor96C).xyz*2.-1.)*floor96Weights.z);
      normal=normalize(mix(normal,floor96N,floor96Weight));
      #include <clearcoat_normal_fragment_begin>
    `).replace('#include <aomap_fragment>',`
      #include <aomap_fragment>
      reflectedLight.indirectDiffuse*=mix(1.,floor96Packed.r,floor96Weight);
    `);
    if(!shader.fragmentShader.includes('vec2 floor96NativeUv='))throw Error('Ground96 terrain hook missing');
  };
}

export async function createGround96({composition,bytes,guard,urls,resources,group,state}){
  const logs=group.getObjectByName('woodland91-authored-litter'),bark=logs.children.slice(1),removed=new Set();
  if(bark.length!==2)throw Error('Ground96 requires direct92 supported log and bark');
  for(const wrapper of bark){
    wrapper.traverse(o=>{if(o.isMesh){removed.add(o.geometry);removed.add(o.material);for(const v of Object.values(o.material))if(v?.isTexture)removed.add(v);}});
    wrapper.removeFromParent();
  }
  for(const resource of removed){resources.delete(resource);resource.dispose();}
  state.triangles-=79722;state.woodland92.supersededBy96=true;
  const maps=await Promise.all(['diff','nor_gl','arm'].map(async channel=>{
    const data=await bytes(`/woodland94/forrest_ground_03/forrest_ground_03_${channel}_1k.jpg`);
    const url=URL.createObjectURL(new Blob([data],{type:'image/jpeg'}));urls.add(url);
    const map=await new THREE.TextureLoader().loadAsync(url);resources.add(map);guard();
    map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=8;
    if(channel==='diff')map.colorSpace=THREE.SRGBColorSpace;return map;
  }));
  guard();
  const retired=[...composition.maps.grass001,...composition.maps.grass_path_2,composition.transition.field];
  for(const map of retired){resources.delete(map);map.dispose();}
  delete composition.maps.grass001;delete composition.maps.grass_path_2;composition.transition=null;
  configureGround96(composition.material,composition.original,maps);
  state.woodland89.supersededBy96=true;
  state.woodland96={terrainVisualSurfaces:1,overlayActors:0,terrainMaterialOwners:1,
    removedFloorAssignments:['Grass001','grass_path_2','local2mForestGround03'],
    activeFloorAssignment:'ForestGround03 / Rob Tuytel / PolyHaven CC0',retiredTextures:retired.length,
    sourceTextures:3,nativeTileMeters:2,spatialCellMeters:6,soilSamplePhases:3,
    bounds:{...PATCH74},coreAreaSquareMeters:70200,exteriorConnectionMeters:18,
    addedGeometryBytes:0,addedTriangles:0,removed95RefinementTriangles:36684,
    triangleDeltaFrom95:-36684,removed95GeometryBytes:4919940,geometryReliefMeters:0,
    policy:'ONE original indexed terrain and existing owned material; replace competing floor assignments with native2m ForestGround03 PBR over entire fixed woodland74 parcel; source-preserving three-phase projection; no tint, overlays, new relief or collision change'};
  return {material:composition.material,maps,weight:groveWeight96};
}
