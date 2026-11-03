import * as THREE from 'three';
import {BANK_TRANSLATION,BANK_CENTER} from './nativebank-terrain.js';
import {createSourceGroundSampler} from './nativebank-ground-support.js';
import {authoredGroundShader} from './nativebank-ground-material.js';

// One field, anchored only to the existing authored contacts. No noise, new
// placements, alpha skirt or displaced render-only surface.
export function createGroveContactField(rows,falloff=2){
 const contacts=rows.map(r=>({x:r.matrixBlender[0][3]+BANK_TRANSLATION[0],z:-r.matrixBlender[1][3]+BANK_TRANSLATION[2],pad:r.family.endsWith('Tree')?1.2:.65})),grid=new Map(),cell=4;
 for(const c of contacts)for(let x=Math.floor((c.x-c.pad-falloff)/cell);x<=Math.floor((c.x+c.pad+falloff)/cell);x++)for(let z=Math.floor((c.z-c.pad-falloff)/cell);z<=Math.floor((c.z+c.pad+falloff)/cell);z++){const key=x+','+z;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(c);}
 return {contacts,sample(x,z){let weight=0;for(const c of grid.get(Math.floor(x/cell)+','+Math.floor(z/cell))??[]){const t=THREE.MathUtils.clamp((Math.hypot(x-c.x,z-c.z)-c.pad)/falloff,0,1);weight=Math.max(weight,1-t*t*(3-2*t));if(weight===1)break;}return weight;}};
}

// Barycentric sampling retains the actual original triangles and their colors,
// rather than the controller's analytic approximation to the ground.
function originalSampler(geometry){
 const p=geometry.attributes.position,ix=geometry.index,grid=new Map(),cell=4;
 for(let i=0;i<ix.count;i+=3){
  const ids=[0,1,2].map(k=>ix.getX(i+k)),xs=ids.map(id=>p.getX(id)),zs=ids.map(id=>p.getZ(id));
  if(Math.max(...xs)<1||Math.min(...xs)>45||Math.max(...zs)<566||Math.min(...zs)>610)continue;
  for(let x=Math.floor(Math.min(...xs)/cell);x<=Math.floor(Math.max(...xs)/cell);x++)for(let z=Math.floor(Math.min(...zs)/cell);z<=Math.floor(Math.max(...zs)/cell);z++){const key=x+','+z;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(ids);}
 }
 return (x,z)=>{
  for(const ids of grid.get(Math.floor(x/cell)+','+Math.floor(z/cell))??[]){
   const [a,b,c]=ids,ax=p.getX(a),az=p.getZ(a),bx=p.getX(b),bz=p.getZ(b),cx=p.getX(c),cz=p.getZ(c),det=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);
   if(Math.abs(det)<1e-12)continue;
   const u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/det,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/det;
   if(u< -1e-5||v< -1e-5||u+v>1+1e-5)continue;
   const weights=[u,v,1-u-v],color=geometry.attributes.color,normal=geometry.attributes.normal;
   return {height:ids.reduce((n,id,k)=>n+p.getY(id)*weights[k],0),color:[0,1,2].map(k=>color?ids.reduce((n,id,j)=>n+color.getComponent(id,k)*weights[j],0):1),normal:[0,1,2].map(k=>ids.reduce((n,id,j)=>n+normal.getComponent(id,k)*weights[j],0))};
  }
  throw Error('Missing original ground sample '+x+','+z);
 };
}

function sourceUVProjection(mesh){
 const p=mesh.geometry.attributes.position,uv=mesh.geometry.attributes.uv,points=[];
 for(let i=0;i<p.count;i++){
  const v=new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);points.push({x:v.x,z:v.z,u:uv.getX(i),v:uv.getY(i)});
  if(points.length<3)continue;
  const a=points[0],b=points[1],c=points.at(-1),det=(b.x-a.x)*(c.z-a.z)-(c.x-a.x)*(b.z-a.z);
  if(Math.abs(det)>1e-6)return (x,z)=>{
   const s=((x-a.x)*(c.z-a.z)-(c.x-a.x)*(z-a.z))/det,t=((b.x-a.x)*(z-a.z)-(x-a.x)*(b.z-a.z))/det;
   return [a.u+s*(b.u-a.u)+t*(c.u-a.u),a.v+s*(b.v-a.v)+t*(c.v-a.v)];
  };
 }
 throw Error('Source ground UV projection is degenerate');
}

export function createGroveGroundTransition({joined,original,originalMaterial,source,rows,own,groundLayers}){
 const field=createGroveContactField(rows),sample=originalSampler(original),project=sourceUVProjection(source),sourceSample=createSourceGroundSampler(source),geometry=joined.geometry.clone(),p=geometry.attributes.position,weights=[],uvs=[],baseNormals=[],oldNormals=geometry.attributes.normal.array.slice();let changed=0;
 const color=geometry.attributes.color;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),inside=x>=1&&x<=45&&z>=566&&z<=610,w=inside?field.sample(x,z):0,authored=inside?sourceSample(x,z):null;weights.push(w);uvs.push(...(authored?authored.uv:project(x,z)));
  if(!inside)continue;
  const old=sample(x,z);baseNormals[i]=old.normal;p.setY(i,old.height+((joined.report.sourceTrianglePatch?authored.height:p.getY(i))-old.height)*w);for(let k=0;k<3;k++)color.setComponent(i,k,old.color[k]);changed++;
 }
 geometry.setAttribute('groveWeight',new THREE.Float32BufferAttribute(weights,1));geometry.setAttribute('groveUv',new THREE.Float32BufferAttribute(uvs,2));geometry.clearGroups();geometry.addGroup(0,geometry.index.count,0);geometry.computeVertexNormals();
 if(groundLayers){const apron=createGroveContactField(rows,4),coverage=[];for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),edge=THREE.MathUtils.smoothstep(Math.min(x-1,45-x,z-566,610-z),0,2);coverage.push(apron.sample(x,z)*edge);}geometry.setAttribute('groveCoverage',new THREE.Float32BufferAttribute(coverage,1));}
 for(let i=0;i<p.count;i++)for(let k=0;k<3;k++){const base=baseNormals[i]?.[k]??oldNormals[i*3+k];geometry.attributes.normal.setComponent(i,k,base+(geometry.attributes.normal.getComponent(i,k)-base)*weights[i]);}
 geometry.computeBoundingBox();geometry.computeBoundingSphere();own(geometry);
 const material=originalMaterial.clone(),m=source.material;material.name='Authored contact-backed continuous grove ground';own(material);
 material.customProgramCacheKey=()=>originalMaterial.customProgramCacheKey()+(groundLayers?':authored-grove-ground-layers-v2':':authored-grove-contact-ground-v1');
 material.onBeforeCompile=(shader,renderer)=>{
  originalMaterial.onBeforeCompile.call(material,shader,renderer);
  const declarations=['varying float vGroveWeight;','varying vec2 vGroveUv;','uniform vec3 groveColor;','uniform float groveRoughness,groveMetalness,groveAOIntensity;','uniform vec2 groveNormalScale;'];
  shader.vertexShader='attribute float groveWeight;attribute vec2 groveUv;'+(groundLayers?'attribute float groveCoverage;':'')+'varying float vGroveWeight;varying vec2 vGroveUv;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGroveWeight='+(groundLayers?'groveCoverage':'groveWeight')+';vGroveUv=groveUv;');
  Object.assign(shader.uniforms,{groveColor:{value:m.color},groveRoughness:{value:m.roughness},groveMetalness:{value:m.metalness},groveNormalScale:{value:m.normalScale},groveAOIntensity:{value:m.aoMapIntensity}});
  const tex=(name,texture)=>{if(!texture)return '';texture.updateMatrix();shader.uniforms[name]={value:texture};shader.uniforms[name+'Matrix']={value:texture.matrix};declarations.push('uniform sampler2D '+name+';uniform mat3 '+name+'Matrix;');return 'texture2D('+name+',('+name+'Matrix*vec3(vGroveUv,1.0)).xy)';};
  const diffuse=tex('groveDiffuse',m.map),normal=tex('groveNormal',m.normalMap),rough=tex('groveRough',m.roughnessMap),metal=tex('groveMetal',m.metalnessMap),ao=tex('groveAO',m.aoMap);
  const floor=groundLayers?authoredGroundShader(shader,declarations,groundLayers,'groveColor'+(diffuse?'*'+diffuse+'.rgb':''),normal?normal+'.xyz*2.0-1.0':'vec3(0.0,0.0,1.0)','groveRoughness'+(rough?'*'+rough+'.g':'')):null,coverage=floor?.coverage??'vGroveWeight';
  shader.fragmentShader=declarations.join('\n')+'\n'+shader.fragmentShader
   .replace('#include <alphamap_fragment>','#include <alphamap_fragment>\n'+(floor?.setup??'')+'\ndiffuseColor.rgb=mix(diffuseColor.rgb,'+(floor?.color??'groveColor'+(diffuse?'*'+diffuse+'.rgb':''))+','+coverage+');')
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,'+(floor?.roughness??'groveRoughness'+(rough?'*'+rough+'.g':''))+','+coverage+');metalnessFactor=mix(metalnessFactor,groveMetalness'+(metal?'*'+metal+'.b':'')+','+coverage+');')
   .replace('#include <clearcoat_normal_fragment_begin>',(normal||floor?'vec3 gn='+(floor?.normal??normal+'.xyz*2.0-1.0')+';gn.xy*=groveNormalScale;mat3 gf=bankFrame(-vViewPosition,normal,vGroveUv);normal=normalize(mix(normal,gf*normalize(gn),'+coverage+'));\n':'')+'#include <clearcoat_normal_fragment_begin>')
   .replace('#include <aomap_fragment>','#include <aomap_fragment>\n'+(ao?'reflectedLight.indirectDiffuse*=mix(1.0,1.0+('+ao+'.r-1.0)*groveAOIntensity,'+coverage+');':''));
 };
 return {field,geometry,material,textures:groundLayers?Object.values(groundLayers.textures):[],report:{contacts:rows.length,changedVertices:changed,bounds:[1,45,566,610],falloffMeters:2,authoredMaterials:groundLayers?{layers:groundLayers.manifest.layers,license:groundLayers.manifest.licenseID,files:groundLayers.manifest.files.map(f=>({file:f.file,sha256:f.sha256})),materialApron:4,geometryUnchanged:true}:null,policy:'contact geometry unchanged; optional original authored forest-floor layers and relief-driven material apron; original scene shader outside footprint'}};
}
