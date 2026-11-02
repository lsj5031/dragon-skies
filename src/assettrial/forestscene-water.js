import * as THREE from 'three';
import {riverTransmissionPars} from './forestscene-water-refraction.js';

// Source river_flow: IOR1.333, transmission1, volume absorption(.8,.8,.8)/.1,
// procedural bump. UV1/UV2 flow attributes did not survive the glTF export.
export function createRiverTranslation({root,scene,renderer,time=0,sourceCamera}){
 const targets=[];root.traverse(o=>{if(o.isMesh&&[o.material].flat().some(m=>m.name==='river_flow'))targets.push({mesh:o,original:o.material});});
 if(!targets.length)throw Error('Authored river_flow mesh not found');
 const terrain=root.getObjectByName('terrain_main');if(!terrain)throw Error('Authored terrain_main unavailable for water depth');
 root.updateMatrixWorld(true);
 const box=new THREE.Box3().setFromObject(terrain),span=box.getSize(new THREE.Vector3()),size=257;
 const sums=new Float64Array(size*size),counts=new Uint32Array(size*size),data=new Float32Array(size*size),p=new THREE.Vector3();
 terrain.traverse(o=>{if(!o.isMesh)return;const a=o.geometry.attributes.position;
  for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);const x=Math.max(0,Math.min(size-1,Math.round((p.x-box.min.x)/span.x*(size-1)))),z=Math.max(0,Math.min(size-1,Math.round((p.z-box.min.z)/span.z*(size-1)))),index=z*size+x;sums[index]+=p.y;counts[index]++;}
 });
 let populated=0;for(let i=0;i<data.length;i++){data[i]=counts[i]?sums[i]/counts[i]:box.min.y;if(counts[i])populated++;}
 const sourcePopulated=populated;let valid=Uint8Array.from(counts,n=>n?1:0);
 // The displaced terrain grid leaves a few empty raster cells. Extend nearby
 // measured heights instead of treating those holes as a fictitious deep bed.
 while(populated<data.length){
  const next=data.slice(),nextValid=valid.slice();let added=0;
  for(let i=0;i<data.length;i++)if(!valid[i]){
   let sum=0,n=0;for(const j of [i%size?i-1:-1,i%size<size-1?i+1:-1,i-size,i+size])if(j>=0&&j<data.length&&valid[j]){sum+=data[j];n++;}
   if(n){next[i]=sum/n;nextValid[i]=1;added++;}
  }
  if(!added)throw Error('Terrain depth has no usable samples');
  data.set(next);valid=nextValid;populated+=added;
 }
 const ground=new THREE.DataTexture(data,size,size,THREE.RedFormat,THREE.FloatType);ground.minFilter=ground.magFilter=THREE.NearestFilter;ground.generateMipmaps=false;ground.needsUpdate=true;
 const uniforms={uRiverGround:{value:ground},uRiverBounds:{value:new THREE.Vector4(box.min.x,box.min.z,span.x,span.z)},uRiverSize:{value:size},uRiverTime:{value:time}};
 const material=new THREE.MeshPhysicalMaterial({name:'river_flow_runtime_translation',color:new THREE.Color(1,1,1),metalness:0,roughness:.045,ior:1.333,transmission:1,thickness:1,attenuationColor:new THREE.Color(.8,.8,.8),attenuationDistance:10,transparent:true,opacity:1,depthWrite:false,side:THREE.DoubleSide});
 let compiledUniforms;
 material.onBeforeCompile=shader=>{
  compiledUniforms=shader.uniforms;
  Object.assign(shader.uniforms,uniforms);
  shader.fragmentShader=shader.fragmentShader.replace('#include <transmission_pars_fragment>',riverTransmissionPars(THREE.ShaderChunk.transmission_pars_fragment));
  shader.vertexShader='varying vec3 vRiverWorld;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvRiverWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
  shader.fragmentShader=/* glsl */`
   varying vec3 vRiverWorld;
   uniform sampler2D uRiverGround;
   uniform vec4 uRiverBounds;
   uniform float uRiverSize,uRiverTime;
   float riverGround(vec2 p){
    vec2 q=clamp((p-uRiverBounds.xy)/uRiverBounds.zw,0.0,1.0)*(uRiverSize-1.0);
    vec2 i=floor(q),f=fract(q);
    float a=texture2D(uRiverGround,(i+.5)/uRiverSize).r;
    float b=texture2D(uRiverGround,(i+vec2(1.5,.5))/uRiverSize).r;
    float c=texture2D(uRiverGround,(i+vec2(.5,1.5))/uRiverSize).r;
    float d=texture2D(uRiverGround,(i+1.5)/uRiverSize).r;
    return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);
   }
  `+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',/* glsl */`
   #include <normal_fragment_maps>
   vec2 riverP=vRiverWorld.xz;
   float riverDistance=length(cameraPosition-vRiverWorld);
   float riverDetail=1.0-smoothstep(35.0,160.0,riverDistance);
   vec2 riverSlope=vec2(7.0,3.2)*cos(dot(riverP,vec2(7.0,3.2))-uRiverTime*1.7)*.009;
   riverSlope+=vec2(-2.4,9.1)*cos(dot(riverP,vec2(-2.4,9.1))+uRiverTime*.9)*.006;
   normal=normalize(normal+mat3(viewMatrix)*vec3(-riverSlope.x,0.0,-riverSlope.y)*riverDetail);
   float riverDepth=max(0.0,vRiverWorld.y-riverGround(vRiverWorld.xz));
   diffuseColor.a*=smoothstep(.015,.22,riverDepth);
  `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <transmission_fragment>',THREE.ShaderChunk.transmission_fragment.replace('material.thickness = thickness;','material.thickness = clamp(riverDepth, .02, 6.0);'));
 };
 material.customProgramCacheKey=()=> 'authored-river-physical-depth-valid-refraction-v2';
 let cube,environment,disposed=false,enabled=false;
 const originalVisibility=targets.map(t=>t.mesh.visible),probePosition=new THREE.Vector3(),anchor=new THREE.Vector3();
 sourceCamera?.getWorldPosition(anchor);let nearest=Infinity;
 for(const {mesh} of targets){const a=mesh.geometry.attributes.position;
  for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);const distance=(p.x-anchor.x)**2+(p.z-anchor.z)**2;if(distance<nearest){nearest=distance;probePosition.copy(p);}}
 }
 probePosition.y+=1.5;
 try{
  cube=new THREE.WebGLCubeRenderTarget(128,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
  const camera=new THREE.CubeCamera(.1,700,cube);camera.position.copy(probePosition);
  const pmrem=new THREE.PMREMGenerator(renderer);
  try{targets.forEach(t=>{t.mesh.visible=false;});camera.update(renderer,scene);environment=pmrem.fromCubemap(cube.texture);material.envMap=environment.texture;}
  finally{targets.forEach((t,i)=>{t.mesh.visible=originalVisibility[i];});pmrem.dispose();}
 }catch(error){material.dispose();ground.dispose();environment?.dispose();cube?.dispose();throw error;}
 const report={role:'approximate source-semantics translation, not Cycles fidelity',meshes:targets.map(t=>t.mesh.name),ior:1.333,transmission:1,roughness:.045,absorptionColor:[.8,.8,.8],absorptionDensity:.1,attenuationDistance:10,depthClamp:[.02,6],shoreFade:[.015,.22],time,groundSize:size,groundSourcePopulated:sourcePopulated,groundFilled:populated-sourcePopulated,groundPopulated:populated,groundSamples:size*size,groundTextureBytes:data.byteLength,cubeSize:128,probePosition:probePosition.toArray(),sourceGeometryUnchanged:true,missingSourceAttributes:['UV1','UV2'],replacement:'world-space analytic ripple normals; sampled terrain height with explicit neighbour-filled raster holes; fixed local scene-reflection probe'};
 report.refractionFallback={borderTexels:12,policy:'blend radiance to unbent surface sample when refracted screen coordinate exits viewport or crosses behind camera',extraRenderTargets:0,extraTransmissionSamples:1};
 function show(on=true){if(disposed)throw Error('Water translation disposed');enabled=on;for(const t of targets)t.mesh.material=on?material:t.original;}
 function dispose(){
  if(disposed)return;
  for(const t of targets)if(t.mesh.material===material)t.mesh.material=t.original;
  // Three caches the transmission target per camera, even after material disposal.
  // This isolated renderer has no other transmissive owner; release its GPU storage.
  // Three reinitializes this same cached target when a later water owner renders.
  compiledUniforms?.transmissionSamplerMap?.value?.renderTarget?.dispose();
  material.dispose();ground.dispose();environment.dispose();cube.dispose();disposed=true;enabled=false;
 }
 return {material,report,show,dispose,update(t){uniforms.uRiverTime.value=t;report.time=t;},get enabled(){return enabled;},get disposed(){return disposed;},originalsIntact(){return targets.every(t=>t.mesh.material===t.original);}};
}
