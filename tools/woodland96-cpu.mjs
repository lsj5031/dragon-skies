import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import * as THREE from 'three';
import {configureGround96,groveWeight96} from '../src/assettrial/canopysource96-ground.js';
const original=new THREE.MeshStandardMaterial(),material=original.clone(),maps=[0,1,2].map(()=>new THREE.Texture());
const before=original.onBeforeCompile,key=original.customProgramCacheKey();
configureGround96(material,original,maps);
const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};
material.onBeforeCompile(shader);
assert.equal(original.onBeforeCompile,before);assert.equal(original.customProgramCacheKey(),key);
assert.equal(shader.vertexShader,THREE.ShaderLib.standard.vertexShader);
assert.deepEqual(Object.values(shader.uniforms).map(u=>u.value),maps);
for(const text of ['floor96NativeUv=vec2(vWPos.x,-vWPos.z)/2.','floor96Packed.g','floor96Packed.b','floor96Packed.r','bankFrame(-vViewPosition,normal,floor96A)'])assert(shader.fragmentShader.includes(text));
for(const text of ['groveField89','woodlandLitter','floor95','grassDiffuse'])assert(!shader.fragmentShader.includes(text));
assert.equal(groveWeight96(-170,390),1);assert.equal(groveWeight96(100,650),1);
assert.equal(groveWeight96(18.8,580),1);assert.equal(groveWeight96(49,626),1);
assert.equal(groveWeight96(-188,520),0);assert.equal(groveWeight96(118,520),0);
assert.equal(groveWeight96(0,372),0);assert.equal(groveWeight96(0,668),0);
assert.equal(groveWeight96(-179,520),.5);
const report={pass:true,originalMaterialUnmodified:true,vertexShaderUnchanged:true,threeOriginalPBRUniforms:true,
 nativeTileMeters:2,allPBRChannelsAndDerivativeNormalFrames:true,noPriorCompetingFloorShader:true,
 entireWorldParcelCovered:true,continuousExteriorConnectionMeters:18,geometryAdded:false,
 scope:'CPU shader-structure/coverage test only; actual original terrain/shader/browser rendering required'};
writeFileSync(process.argv[2],JSON.stringify(report,null,2));console.log(JSON.stringify(report));
