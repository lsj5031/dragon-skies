import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createSky } from '/src/world/sky.js';
import { createOcean } from '/src/world/ocean.js';
import { makeSpire, createRocks } from '/src/world/rocks.js';
import { PAL, SUN_DIR } from '/src/palette.js';
const sunDirection = new THREE.Vector3(SUN_DIR.x, SUN_DIR.y, SUN_DIR.z);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, stencil: false });
renderer.setPixelRatio(1);
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(PAL.sky.horizon, 1100, 6200);
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.5, 12000);
const lights = [];
function directional(color, intensity, position) {
  const light = new THREE.DirectionalLight(color, intensity);
  light.position.fromArray(position); scene.add(light, light.target);
  lights.push({ type: light.type, color, intensity, position });
}
directional('#ffe2b4', 2.85, sunDirection.clone().multiplyScalar(400).toArray());
const hemi = new THREE.HemisphereLight('#f7d8e4', '#b3a894', 1.5); scene.add(hemi);
lights.push({ type: hemi.type, sky: '#f7d8e4', ground: '#b3a894', intensity: 1.5 });
directional('#e4e0cc', 0.42, [60, -300, 90]);
directional('#ffcf9a', 0.85, [270, 75, -150]);
const sky = createSky({ sunDir: sunDirection });
const ocean = createOcean({ sunDir: sunDirection, segments: 160 });
ocean.mesh.position.y = -1.4;
scene.add(sky.mesh, ocean.mesh);
const baseline = new THREE.Group(), trial = new THREE.Group();
scene.add(baseline, trial);
const referenceRocks = createRocks({ seed: 4 });
const baselineMaterial = referenceRocks.mesh.children[0].children[0].material;
// Existing procedural rock generator, a component reference, not the game's terrain.
for (const [x,z,h,r,s] of [[-12,-5,6,8,1],[8,5,4,10,2],[0,-14,3,14,3]]) {
  const rock = new THREE.Mesh(makeSpire({height:h,baseRadius:r,topRadius:r*0.7,rings:18,sides:14,seed:s}), baselineMaterial);
  rock.position.set(x,0,z); baseline.add(rock);
}
const loader = new GLTFLoader();
const loaded = await Promise.all(['coast_rocks_02','namaqualand_boulder_02'].map(id => loader.loadAsync(`/asset-trial-env1/${id}/${id}_2k.gltf`)));
const stats = [];
for (const [i,gltf] of loaded.entries()) {
  const object = gltf.scene;
  const bounds = new THREE.Box3().setFromObject(object), center = bounds.getCenter(new THREE.Vector3());
  const geometry = new Set(), materials = new Set(), textures = new Set(); let triangles = 0, bytes = 0;
  object.traverse(o => {
    if (!o.isMesh) return;
    triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count)/3;
    if (!geometry.has(o.geometry)) {
      geometry.add(o.geometry);
      bytes += Object.values(o.geometry.attributes).reduce((n,a)=>n+a.array.byteLength,0)+(o.geometry.index?.array.byteLength??0);
    }
    for (const m of [o.material].flat()) { materials.add(m); for (const v of Object.values(m)) if (v?.isTexture) textures.add(v); }
  });
  stats.push({id:i===0?'coast_rocks_02':'namaqualand_boulder_02',triangles,geometryBytes:bytes,materials:materials.size,textures:[...textures].map(t=>({name:t.name,width:t.image.width,height:t.image.height,rgba8MipBytes:Math.ceil(t.image.width*t.image.height*4*4/3)})),animations:gltf.animations.length, bounds:{min:bounds.min.toArray(),max:bounds.max.toArray()}});
  object.position.sub(center);
  if (i === 0) { object.position.y += center.y; trial.add(object); }
  else {
    const holder = new THREE.Group(); holder.add(object); holder.scale.setScalar(5);
    const second = holder.clone(); second.rotation.y=1.7; second.scale.setScalar(3);
    trial.updateMatrixWorld(true);
    const groundRay = new THREE.Raycaster();
    for (const [rock,x,z] of [[holder,-11,-5],[second,12,6]]) {
      groundRay.set(new THREE.Vector3(x,60,z),new THREE.Vector3(0,-1,0));
      const hit=groundRay.intersectObject(loaded[0].scene,true)[0];
      if(!hit)throw new Error('Boulder placement requires a scan surface hit');
      rock.position.set(x,hit.point.y+(bounds.max.y-bounds.min.y)*rock.scale.y/2-0.08,z);
      trial.add(rock);
    }
  }
}
const materials = new Set(); trial.traverse(o=>{if(o.material) for(const m of [o.material].flat())materials.add(m);});
const original = new Map([...materials].map(m=>[m,{color:m.color.clone(),normal:m.normalScale.clone(),roughness:m.roughness}]));
const controls = new OrbitControls(camera, renderer.domElement); controls.target.set(0,1,0);
const views = {near:{position:[-34,15,43],target:[-4,1,0]},far:{position:[-78,43,108],target:[0,1,0]},orbit:{position:[45,24,-47],target:[0,1,0]},detail:{position:[-24,7,12],target:[-11,2,-5]}};
function render(mode='adapted',view='near',time=4.5) {
  baseline.visible = mode === 'baseline'; trial.visible = mode !== 'baseline';
  for(const m of materials){const src=original.get(m);m.color.copy(src.color);m.normalScale.copy(src.normal);m.roughness=src.roughness;if(mode==='adapted'){m.color.multiply(new THREE.Color('#efd7b7'));m.normalScale.multiplyScalar(0.7);m.roughness=Math.max(m.roughness,0.85);}}
  camera.position.fromArray(views[view].position); controls.target.fromArray(views[view].target); camera.lookAt(controls.target); camera.updateMatrixWorld(true);
  for(const o of [ocean.mesh,sky.mesh]) if(o.material.uniforms?.uTime)o.material.uniforms.uTime.value=time;
  document.getElementById('label').textContent = `${mode === 'baseline'?'Existing procedural rock component': mode==='raw'?'Acquired scans · original materials':'Acquired scans · warm material adaptation'} / ${view}`;
  renderer.render(scene,camera);
  return {mode,view,time,camera:{position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),target:controls.target.toArray(),fov:camera.fov,near:camera.near,far:camera.far,aspect:camera.aspect},lights,renderer:{three:THREE.REVISION,toneMapping:renderer.toneMapping,exposure:renderer.toneMappingExposure,colorSpace:renderer.outputColorSpace,width:innerWidth,height:innerHeight},environmentIntensity:scene.environmentIntensity,environmentReady:!!scene.environment,memory:{...renderer.info.memory},render:{...renderer.info.render},shaderFailures:renderer.info.programs.filter(p=>p.diagnostics?.runnable===false).length,assetStats:stats,animationNote:'Static assets: 0 clips/skins. Orbit views and ocean-time samples are not authored model animation.'};
}
controls.addEventListener('change',()=>renderer.render(scene,camera));
render();
await window.__renderingReadyPromise;
window.assetStudy={render,stats,scene,camera,renderer};
window.__ready=true;
render();
