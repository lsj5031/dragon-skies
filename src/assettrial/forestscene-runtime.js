import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {instanceAuthoredRenderScene} from './forestscene-render-layer.js';
import {createRiverTranslation} from './forestscene-water.js';
const renderer=new THREE.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true,alpha:false,stencil:false});
renderer.setPixelRatio(1);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;renderer.setClearColor('#64717e');
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,.1,2000);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;
const sunDir=new THREE.Vector3(-.78,.30,.42).normalize();
const sun=new THREE.DirectionalLight('#ffe2b4',2.85);sun.position.copy(sunDir).multiplyScalar(400);scene.add(sun,sun.target);
scene.add(new THREE.HemisphereLight('#f7d8e4','#b3a894',1.5));
const bounce=new THREE.DirectionalLight('#e4e0cc',.42);bounce.position.set(.2,-1,.3).multiplyScalar(300);scene.add(bounce);
const rim=new THREE.DirectionalLight('#ffcf9a',.85);rim.position.set(.9,.25,-.5).multiplyScalar(300);scene.add(rim);
const status=document.querySelector('#status'),state={status:'OFF',showing:false,error:null,revision:0,view:'orbit',angle:0,dragon:false,time:0,volumeExcluded:false};
let root,sourceCamera,controller,subsetController,subsetRoot,renderController,renderRoot,water,dragon,dragonModule,bounds=new THREE.Box3(),disposed=false;
const lifetime={geometries:0,materials:0,textures:0,bitmaps:0,instancedMeshes:0};
function release(object){
 if(!object)return;
 object.removeFromParent();
 const geometry=new Set(),material=new Set(),texture=new Set(),bitmap=new Set();
 object.traverse(o=>{if(o.isInstancedMesh){o.dispose();lifetime.instancedMeshes++;}if(o.geometry)geometry.add(o.geometry);for(const m of [o.material].flat().filter(Boolean)){material.add(m);for(const t of Object.values(m))if(t?.isTexture)texture.add(t);}});
 for(const t of texture){if(t.source?.data?.close)bitmap.add(t.source.data);t.dispose();}
 for(const r of [...geometry,...material])r.dispose();
 for(const b of bitmap)b.close();
 lifetime.geometries+=geometry.size;lifetime.materials+=material.size;lifetime.textures+=texture.size;lifetime.bitmaps+=bitmap.size;
}
function render(){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);renderer.render(scene,camera);status.textContent=`${state.status}${state.error?' · '+state.error:''}`;}
function inventory(){
 const geometries=new Set(),materials=new Set(),textures=new Set(),names=[];let triangles=0,meshes=0,instances=0;
 root?.traverse(o=>{names.push({name:o.name,type:o.type});if(o.isMesh){meshes++;geometries.add(o.geometry);const n=o.isInstancedMesh?o.count:1;instances+=n;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*n;for(const m of [o.material].flat()){materials.add(m);for(const t of Object.values(m))if(t?.isTexture)textures.add(t);}}});
 const arrays=new Set(),buffers=new Set();for(const g of geometries){if(g.index)arrays.add(g.index.array);for(const a of Object.values(g.attributes))arrays.add(a.array);}
 for(const a of arrays)buffers.add(a.buffer);
 let texturePixels=0;for(const t of textures){const i=t.source?.data;texturePixels+=(i?.width??0)*(i?.height??0);}
 return {meshes,instances,triangles,geometries:geometries.size,materials:materials.size,textures:textures.size,geometryArrayBytes:[...arrays].reduce((n,a)=>n+a.byteLength,0),backingArrayBufferBytes:[...buffers].reduce((n,b)=>n+b.byteLength,0),texturePixels,estimatedRGBA8MipBytes:Math.ceil(texturePixels*4*4/3),names,bounds:bounds.isEmpty()?null:{min:bounds.min.toArray(),max:bounds.max.toArray()},memory:{...renderer.info.memory},render:{...renderer.info.render},disposed:{...lifetime},state:{...state},baseline:{toneMapping:'NoToneMapping',sun:['#ffe2b4',2.85],hemi:['#f7d8e4','#b3a894',1.5],bounce:['#e4e0cc',.42],rim:['#ffcf9a',.85],time:state.time,collision:false}};
}
function setView(view='orbit',angle=0){
 state.view=view;state.angle=angle;const center=bounds.isEmpty()?new THREE.Vector3():bounds.getCenter(new THREE.Vector3()),size=bounds.isEmpty()?new THREE.Vector3(30,20,30):bounds.getSize(new THREE.Vector3()),span=Math.max(size.x,size.z);
 camera.fov=50;
 if(view==='ground'&&sourceCamera){sourceCamera.updateWorldMatrix(true,false);sourceCamera.getWorldPosition(camera.position);const direction=sourceCamera.getWorldDirection(new THREE.Vector3());controls.target.copy(camera.position).addScaledVector(direction,25);camera.fov=sourceCamera.fov;}
 else if(view==='above'){controls.target.copy(center);camera.position.copy(center).add(new THREE.Vector3(span*.15,span*.85+size.y,span*.25));}
 else{controls.target.copy(center);camera.position.copy(center).add(new THREE.Vector3(span*.6,span*.32,span*.72).applyAxisAngle(new THREE.Vector3(0,1,0),angle));}
 camera.updateProjectionMatrix();controls.update();render();
}
function dispose(){
 water?.dispose();water=null;state.water=false;state.waterReport=null;
 state.revision++;controller?.abort();subsetController?.abort();renderController?.abort();controller=null;subsetController=null;renderController=null;release(root);root=null;subsetRoot=null;renderRoot=null;state.renderSlice=false;state.renderSlicePhase='idle';state.renderSliceSummary=null;state.subset=false;sourceCamera=null;bounds.makeEmpty();state.showing=false;state.status='OFF';state.phase='idle';state.error=null;
 if(dragon)dragon.group.visible=false;state.dragon=false;renderer.renderLists.dispose();render();
}
async function load({url='/__forestscene/pine-forest-scene.glb',timeoutMs=90000}={}){
 if(disposed)throw Error('Sample destroyed');
 dispose();const revision=state.revision,abort=new AbortController();controller=abort;const timer=setTimeout(()=>abort.abort(new Error('GLB load timeout')),timeoutMs);
 state.status='loading';state.phase='fetching';render();const began=performance.now();
 try{
  const response=await fetch(url,{signal:abort.signal});if(!response.ok)throw Error(`GLB HTTP ${response.status}`);
  const buffer=await response.arrayBuffer();if(revision!==state.revision)return state;
  state.phase='parsing';const asset=await new GLTFLoader().parseAsync(buffer,'');
  if(revision!==state.revision||abort.signal.aborted){release(asset.scene);if(revision===state.revision)throw abort.signal.reason;return state;}
  root=asset.scene;root.traverse(o=>{if(o.isLight)o.visible=false;});
  scene.add(root);setVolumeExcluded(state.volumeExcluded);bounds.setFromObject(root);sourceCamera=asset.cameras.find(c=>c.name==='Camera1')??asset.cameras[0];state.status='loaded';state.phase='ready';state.showing=true;state.error=null;state.loadMs=performance.now()-began;state.bytes=buffer.byteLength;setView();return state;
 }catch(error){if(revision===state.revision){state.status='failed';state.phase='fallback';state.error=String(error.message??error);render();}return state;}
 finally{clearTimeout(timer);if(controller===abort)controller=null;}
}
async function loadSubset(){
 if(!root||state.status!=='loaded')throw Error('Load the base scene first');
 if(subsetRoot||subsetController)return;
 const revision=state.revision,parent=root,abort=new AbortController();subsetController=abort;
 const timer=setTimeout(()=>abort.abort(new Error('Subset timeout')),60000);
 try{
  const response=await fetch('/__forestscene/authored-proxy-subset.glb',{signal:abort.signal});if(!response.ok)throw Error('Subset HTTP '+response.status);
  const asset=await new GLTFLoader().parseAsync(await response.arrayBuffer(),'');
  if(revision!==state.revision||parent!==root||abort.signal.aborted){release(asset.scene);return;}
  subsetRoot=asset.scene;root.add(subsetRoot);state.subset=true;state.subsetRole='Original authored bounded viewport proxies, not render-quality vegetation';render();
 }catch(error){if(revision===state.revision){state.error=String(error.message??error);render();}}
 finally{clearTimeout(timer);if(subsetController===abort)subsetController=null;}
}
function show(on=true){if(root){root.visible=on;state.showing=on;}render();}
async function loadRenderSlice(){
 if(!root||state.status!=='loaded')throw Error('Load the base scene first');
 if(renderRoot||renderController)return;
 const revision=state.revision,parent=root,abort=new AbortController();renderController=abort;
 const timer=setTimeout(()=>abort.abort(new Error('Render slice timeout')),90000);
 try{
  state.renderSlicePhase='fetching';
  const response=await fetch('/__forestscene/authored-render-slice.glb',{signal:abort.signal});if(!response.ok)throw Error('Render slice HTTP '+response.status);
  const buffer=await response.arrayBuffer();if(revision!==state.revision)return;
  state.renderSlicePhase='parsing';const asset=await new GLTFLoader().parseAsync(buffer,'');
  if(revision!==state.revision||parent!==root){release(asset.scene);return;}
  if(abort.signal.aborted){release(asset.scene);throw abort.signal.reason;}
  renderRoot=instanceAuthoredRenderScene(asset.scene);root.add(renderRoot);state.renderSlice=true;state.renderSliceSummary=renderRoot.userData.summary;state.renderSlicePhase='ready';state.error=null;render();
 }catch(error){if(revision===state.revision){state.renderSlicePhase='failed';state.error=String(error.message??error);render();}}
 finally{clearTimeout(timer);if(renderController===abort)renderController=null;}
}
function showRenderSlice(on=true){if(renderRoot){renderRoot.visible=on;state.renderSlice=on;}render();}
function setWater(on=true){
 if(!root||state.status!=='loaded')throw Error('Load the authored scene first');
 if(renderer.getContext().isContextLost())throw Error('Water unavailable during WebGL context loss');
 if(on&&!water)water=createRiverTranslation({root,scene,renderer,time:state.time,sourceCamera});
 water?.update(state.time);water?.show(on);state.water=!!water?.enabled;state.waterReport=water?.report??null;render();
}
function setVolumeExcluded(on=false){state.volumeExcluded=on;const fog=root?.getObjectByName('fog');if(fog)fog.visible=!on;document.querySelector('#volume').checked=on;render();}
async function showDragon(on=true,{nearSource=false}={}){
 if(!root||state.status!=='loaded')throw Error('Load the authored scene first');
 const revision=state.revision;
 if(!dragon){
  dragonModule??=await import('../dragon/dragon.js');
  if(revision!==state.revision||disposed)return;
  dragonModule.setMembraneSun(sunDir);
  dragon=new dragonModule.Dragon({start:new THREE.Vector3(),seed:2.1});
  dragon.update(1/120);state.time=1/120;scene.add(dragon.group);
 }
 if(revision!==state.revision||disposed)return;
 const terrain=root.getObjectByName('terrain_main'),center=bounds.getCenter(new THREE.Vector3());
 if((state.subset||nearSource)&&sourceCamera){sourceCamera.getWorldPosition(center);center.addScaledVector(sourceCamera.getWorldDirection(new THREE.Vector3()),5);}
 const ray=new THREE.Raycaster(new THREE.Vector3(center.x,bounds.max.y+10,center.z),new THREE.Vector3(0,-1,0));
 const hit=terrain?ray.intersectObject(terrain,true)[0]:null;
 const y=hit?.point.y??bounds.min.y;dragon.group.position.set(center.x,y+8,center.z);dragon.group.quaternion.identity();dragon.group.visible=on;state.dragon=on;
 state.dragonPlacement={position:dragon.group.position.toArray(),role:'static airborne sample, not collision-safe flight',terrainHit:!!hit};
 controls.target.copy(dragon.group.position);camera.position.copy(dragon.group.position).add(new THREE.Vector3(18,9,24));camera.fov=35;camera.updateProjectionMatrix();controls.update();render();
}
function capture(){render();renderer.getContext().finish();return renderer.domElement.toDataURL('image/png');}
function destroy(){if(disposed)return;dispose();disposed=true;release(dragon?.group);dragon=null;controls.dispose();renderer.dispose();removeEventListener('resize',resize);}
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();render();}
controls.addEventListener('change',render);
renderer.domElement.addEventListener('webglcontextrestored',()=>{if(water){const enabled=water.enabled;water.dispose();water=null;state.water=false;state.waterReport=null;if(enabled)setWater(true);}});
document.querySelector('#load').onclick=()=>void load();document.querySelector('#dispose').onclick=dispose;
document.querySelector('#toggle').onclick=()=>show(!state.showing);
document.querySelector('#dragon').onclick=()=>{void showDragon(!state.dragon).catch(e=>{state.error=e.message;render();});};
document.querySelector('#volume').onchange=e=>setVolumeExcluded(e.target.checked);
document.querySelector('#subset').onclick=()=>void loadSubset().catch(e=>{state.error=e.message;render();});
document.querySelector('#render-slice').onclick=()=>void loadRenderSlice().catch(e=>{state.error=e.message;render();});
document.querySelector('#render-toggle').onclick=()=>showRenderSlice(!state.renderSlice);
document.querySelector('#water').onclick=()=>{try{setWater(!state.water);}catch(e){state.error=e.message;render();}};
document.querySelector('#view').onchange=e=>setView(e.target.value);
addEventListener('resize',resize);addEventListener('pagehide',destroy,{once:true});
window.__forestScene={scene,camera,renderer,controls,state,load,show,dispose,destroy,setView,showDragon,setVolumeExcluded,loadSubset,loadRenderSlice,showRenderSlice,setWater,capture,inventory,get root(){return root;},get dragon(){return dragon;},get renderRoot(){return renderRoot;},get water(){return water;}};resize();setView();
