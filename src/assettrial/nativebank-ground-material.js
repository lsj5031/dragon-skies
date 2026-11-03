import * as THREE from 'three';
import {BANK_CENTER} from './nativebank-terrain.js';

// One local woodland context, inside the acquired source terrain domain.
export const AUTHORED_GROUND_CONTEXT={center:BANK_CENTER,innerRadius:32,outerRadius:48,uvBounds:[-33,79,532,640]};
export function authoredGroundContextWeight(x,z,y,normalY=1){
 const radius=Math.hypot(x-BANK_CENTER[0],z-BANK_CENTER[1]);
 return (1-THREE.MathUtils.smoothstep(radius,32,48))*THREE.MathUtils.smoothstep(y,0,2)*(1-THREE.MathUtils.smoothstep(1-normalY,.18,.52));
}

export async function loadAuthoredGroundLayers({own,signal}){
 const response=await fetch('/__forestscene/ground-material.json',{signal});
 if(response.status===404)return null;
 if(!response.ok)throw Error('Authored ground manifest HTTP '+response.status);
 const manifest=await response.json();
 if(manifest.licenseID!=='CC0-1.0'||manifest.layers[0].scale!==150||manifest.layers[1].scale!==22)throw Error('Unexpected authored ground provenance/scale');
 const results=await Promise.allSettled(manifest.files.map(async entry=>{
  const r=await fetch('/__forestscene/ground/'+entry.file,{signal});if(!r.ok)throw Error('Authored ground texture HTTP '+r.status);
  const bytes=await r.arrayBuffer(),digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('');
  if(digest!==entry.sha256)throw Error('Authored ground texture hash mismatch '+entry.file);
  const image=await createImageBitmap(new Blob([bytes],{type:'image/png'}),{premultiplyAlpha:'none',colorSpaceConversion:'none'}),texture=new THREE.Texture(image);own(texture);
  if(signal.aborted)throw Error('Authored ground cancelled');
  texture.name=entry.file;texture.flipY=false;texture.colorSpace=entry.file.endsWith('-color.png')?THREE.SRGBColorSpace:THREE.NoColorSpace;texture.wrapS=texture.wrapT=entry.file==='ground-masks.png'?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;texture.needsUpdate=true;
  return [entry.file,texture];
 }));
 const failed=results.find(r=>r.status==='rejected');if(failed)throw failed.reason;
 return {textures:Object.fromEntries(results.map(r=>r.value)),manifest};
}

// Restore the two ground branches omitted by glTF's exported rocky-trail fallback.
export function authoredGroundShader(shader,declarations,layers,rockColor,rockNormal,rockRough){
 for(const [uniform,file] of Object.entries({floorLeaves:'forest_leaves_04-color.png',floorLeavesNR:'forest_leaves_04-normal-rough.png',floorSoil:'forest_ground_04-color.png',floorSoilNR:'forest_ground_04-normal-rough.png',floorHeight:'forest-leaves-height.png',floorMasks:'ground-masks.png'})){declarations.push('uniform sampler2D '+uniform+';');shader.uniforms[uniform]={value:layers.textures[file]};}
 return {
  setup:`vec2 leafUv=vGroveUv*150.0+vec2(0.0,-149.0),soilUv=vGroveUv*22.0+vec2(0.0,-21.0);
vec2 authoredMask=texture2D(floorMasks,vGroveUv).rg;
vec4 leafNR=texture2D(floorLeavesNR,leafUv),soilNR=texture2D(floorSoilNR,soilUv);
vec3 floorColor=mix(mix(texture2D(floorLeaves,leafUv).rgb,texture2D(floorSoil,soilUv).rgb,authoredMask.r),${rockColor},authoredMask.g);
vec3 floorNormal=mix(mix(leafNR.xyz*2.0-1.0,soilNR.xyz*2.0-1.0,authoredMask.r),${rockNormal},authoredMask.g);
float floorRough=mix(mix(leafNR.a,soilNR.a,authoredMask.r),${rockRough},authoredMask.g);
float leafRelief=texture2D(floorHeight,leafUv).r;
float floorDomain=(1.0-smoothstep(32.0,48.0,length(vWPos.xz-vec2(${BANK_CENTER[0].toFixed(1)},${BANK_CENTER[1].toFixed(1)}))))*smoothstep(0.0,2.0,vWPos.y)*(1.0-smoothstep(0.18,0.52,1.0-vWNrm.y));
float floorCoverage=clamp(floorDomain+(leafRelief-0.5)*4.0*floorDomain*(1.0-floorDomain),0.0,1.0);`,
  color:'floorColor',normal:'floorNormal',roughness:'floorRough',coverage:'floorCoverage'
 };
}
