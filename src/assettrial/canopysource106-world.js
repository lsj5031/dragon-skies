import * as THREE from 'three';
import {createContacts103} from './canopysource103-contact.js';
import {loadRockMaps105} from './canopysource105-tile.js';
import {PATCH74} from './canopysource74-patch.js';

// WebGL adapter of installed Three180 TriplanarTextures XYZ/abs-normal blend.
// Reuse its maintained derivative frame, not the old atlas's tangent basis.
export function configureWorld106(material){
  const chunk=THREE.ShaderChunk.normalmap_pars_fragment,start=chunk.indexOf('mat3 getTangentFrame('),end=chunk.indexOf('\n\t}',start);
  if(start<0||end<0)throw Error('106 Three derivative tangent-frame hook missing');
  const frame=chunk.slice(start,end+3).replace('getTangentFrame','rock106Frame');
  material.customProgramCacheKey=()=> 'woodland106-world-triplanar-native27m-v1';
  material.onBeforeCompile=shader=>{
    const swap=(stage,hook,replacement)=>{
      if(!shader[stage].includes(hook))throw Error('106 missing Three hook '+hook);
      shader[stage]=shader[stage].replace(hook,replacement);
    };
    shader.vertexShader='varying vec3 vRock106Position;\n'+shader.vertexShader;
    swap('vertexShader','#include <worldpos_vertex>','#include <worldpos_vertex>\nvRock106Position=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='varying vec3 vRock106Position;\nvec3 rock106Weights,rock106Arm;vec2 rock106X,rock106Y,rock106Z;\n'+shader.fragmentShader;
    const sample=name=>`(texture2D(${name},rock106X).rgb*rock106Weights.x+texture2D(${name},rock106Y).rgb*rock106Weights.y+texture2D(${name},rock106Z).rgb*rock106Weights.z)`;
    swap('fragmentShader','#include <normalmap_pars_fragment>',`#include <normalmap_pars_fragment>
      ${frame}
      vec3 rock106Mapped(vec2 uv,vec3 baseNormal,float side){
        mat3 basis=rock106Frame(-vViewPosition,baseNormal,uv);
        #if defined(DOUBLE_SIDED) && !defined(FLAT_SHADED)
          basis[0]*=side;basis[1]*=side;
        #endif
        vec3 detail=texture2D(normalMap,uv).xyz*2.-1.;detail.xy*=normalScale;
        return normalize(basis*detail);
      }
    `);
    swap('fragmentShader','#include <map_fragment>',`
      vec3 rock106P=vRock106Position/27.;
      rock106X=rock106P.yz;rock106Y=rock106P.zx;rock106Z=rock106P.xy;
      rock106Weights=abs(inverseTransformDirection(normalize(vNormal),viewMatrix));
      rock106Weights/=dot(rock106Weights,vec3(1.));
      rock106Arm=${sample('roughnessMap')};
      diffuseColor.rgb*=${sample('map')};
    `);
    swap('fragmentShader','#include <roughnessmap_fragment>','float roughnessFactor=roughness*rock106Arm.g;');
    swap('fragmentShader','#include <normal_fragment_maps>',`
      normal=normalize(rock106Mapped(rock106X,normal,faceDirection)*rock106Weights.x+
        rock106Mapped(rock106Y,normal,faceDirection)*rock106Weights.y+
        rock106Mapped(rock106Z,normal,faceDirection)*rock106Weights.z);
    `);
    const ao=THREE.ShaderChunk.aomap_fragment;
    if(!ao.includes('texture2D( aoMap, vAoMapUv ).r'))throw Error('106 AO hook missing');
    swap('fragmentShader','#include <aomap_fragment>',ao.replace('texture2D( aoMap, vAoMapUv ).r','rock106Arm.r'));
  };
}

export function ownWorld106(rocks,maps,resources){
  const roots=rocks?.children.filter(o=>o.position.x>=PATCH74.minX&&o.position.x<=PATCH74.maxX&&o.position.z>=PATCH74.minZ&&o.position.z<=PATCH74.maxZ)??[],records=[];
  for(const root of roots)root.traverse(mesh=>{if(mesh.isMesh)records.push({mesh,original:mesh.material});});
  if(roots.length!==2||records.length!==2||maps.length!==3||maps.some(t=>t.image?.width!==1024||t.image?.height!==1024))throw Error('106 requires two original solids and three decoded1Ksource maps');
  for(const t of maps){resources.add(t);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,1);t.anisotropy=8;t.needsUpdate=true;}
  const [map,normalMap,arm]=maps,material=new THREE.MeshStandardMaterial({name:'woodland106-world-rock-face-03',map,normalMap,roughnessMap:arm,aoMap:arm,metalness:0,roughness:1,side:records[0].original.side});
  configureWorld106(material);resources.add(material);
  const state={roots:2,meshes:2,sourceMaterial:'rock_face_03',showing:false,extraTriangles:0,extraGeometryBytes:0,sourceImages:3,textureObjects:3,materialObjects:1,nativeTileMeters:27,
    mapping:'world-space XYZ triplanar, installed Three abs-normal blend; derivative TBN per projected plane, common view-space normal blend; no atlas UV or transform sampling',
    policy:'103 actors; remove105 atlas-chart repeat assumption; shared native RockFace03 PBR on continuous world coordinates; unchanged solids,26small native rocks and plants',
    limitation:'three-axis crossfade can soften or ghost source cracks on oblique faces; triplanar is not a uniquely authored unwrap; original shape/contact/composition unchanged'};
  let disposed=false;
  const show=on=>{if(disposed&&on)return;for(const r of records)r.mesh.material=on?material:r.original;state.showing=!!on;};
  return {state,show,dispose(){if(disposed)return;show(false);disposed=true;}};
}

export async function createWorld106(args){
  await createContacts103(args);
  const maps=await loadRockMaps105(args),owner=ownWorld106(args.rocks,maps,args.resources),base=args.state.woodland103;
  delete args.state.woodland103;
  args.state.woodland106={...base,coherence:owner.state,triangleDeltaFrom105:0,policy:owner.state.policy};
  delete args.state.woodland106.triangleDeltaFrom102;
  return owner;
}
