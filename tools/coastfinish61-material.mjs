import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createShoreTransition61} from '../src/assettrial/coastfinish61.js';
const diffuse=new THREE.Texture(),ground=new THREE.Texture();
const original=new THREE.ShaderMaterial({uniforms:{uTime:{value:0},uGround:{value:ground}},
  vertexShader:'vec3 pos = wp.xyz;',
  fragmentShader:'// ---- haze into the horizon'});
const ocean={mesh:{material:original}},uniforms={uSandDiffuse:{value:diffuse}};
const t=createShoreTransition61(ocean,uniforms);let owned=0,borrowed=0;
t.material.addEventListener('dispose',()=>owned++);
for(const resource of [original,diffuse,ground])resource.addEventListener('dispose',()=>borrowed++);
assert.equal(t.material.uniforms.uTime,original.uniforms.uTime);
assert.equal(t.material.uniforms.uGround,original.uniforms.uGround);
assert.equal(t.material.uniforms.uShoreSand,uniforms.uSandDiffuse);
assert.match(t.material.fragmentShader,/exp\(-depth \* vec3/);
assert.match(t.material.fragmentShader,/vec2\(vWorld.x, -vWorld.z\) \/ 1.5/);
assert.match(t.material.vertexShader,/h \*= shoal/);
t.show(true);assert.equal(ocean.mesh.material,t.material);
t.show(false);assert.equal(ocean.mesh.material,original);
t.show(true);t.dispose();t.dispose();t.show(true);
assert.equal(ocean.mesh.material,original);assert.equal(t.state.disposals,1);
assert.equal(owned,1);assert.equal(borrowed,0);
console.log(JSON.stringify({status:'PASS',liveUniforms:true,nativeScale:true,
  exactMaterialRestore:true,ownedDisposals:owned,borrowedDisposals:borrowed}));
