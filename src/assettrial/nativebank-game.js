import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createCollision} from '../world/collision.js';
import {instanceAuthoredRenderScene} from './forestscene-render-layer.js';
import {createRiverTranslation} from './forestscene-water.js';
import {createNativeBankTrees} from './nativebank-trees.js';
import {applyNativePineTranslucency} from './nativebank-pine-translucency.js';
import {createGroveGroundTransition} from './nativebank-ground-transition.js';
import {loadAuthoredGroundLayers} from './nativebank-ground-material.js';
import {installNativeEmbeddedImages} from './nativebank-images.js';
import {createNativeNeighbourStand} from './nativebank-neighbour-stand.js';
import {createNativeGroveShadows} from './nativebank-scene-shadows.js';
import {BANK_TRANSLATION,BANK_CENTER,BANK_RADIUS,BANK_RING,joinBankTerrain,clipBankGeometry,subtractBankGeometry} from './nativebank-terrain.js';

export function createNativeBank({scene,renderer,camera,existingSceneShadows,world,timeoutMs=60000,nativeTrees=true,nativePineTranslucency=false,nativeGrove=false,nativeGroveShadows=false,nativeNeighbourStand=false}){
 const bankRadius=nativeGrove?18:BANK_RADIUS;
 const state={status:'loading',showing:false,triangles:0,error:null,role:'native terrain/river and pass-through ground vegetation; native trees excluded, no new solid obstacles'};
 const {map,collision,marks,rocks}=world,terrain=map.terrain,originalGeometry=terrain.geometry,originalMaterial=terrain.material;
 const root=new THREE.Group();root.name='native_bank_game_trial';root.visible=false;scene.add(root);
 let resources=new Set(),water,joined,index,sampler,sourceCamera,saved,prepared,retired=[],forestSaved,finished=false,cancel,pineTransport,groundTransition,baselineJoined,baselineIndex,transitionIndex,groundEnabled=true,sceneShadows,neighbourStand,shadowsRequested=nativeGroveShadows;
 const controller=new AbortController(),cancelled=new Promise(r=>{cancel=r;});
 const forest=map.group.getObjectByName('forest'),transform=new THREE.Matrix4().makeTranslation(...BANK_TRANSLATION);
 const timer=setTimeout(()=>{if(!finished){state.error='Native bank load timeout';dispose();state.status='failed';}},timeoutMs);
 const released=new WeakSet(),registered=new WeakSet(),closedImages=new WeakSet();let pending=[];
 state.ownership={registered:0,released:0,lateReleased:0,live:0,closedImages:0};
 function release(r){if(released.has(r))return;released.add(r);r.dispose();state.ownership.released++;if(r.isTexture&&r.source?.data?.close&&!closedImages.has(r.source.data)){closedImages.add(r.source.data);r.source.data.close();state.ownership.closedImages++;}}
 function own(r){if(!r?.dispose)return;if(!registered.has(r)){registered.add(r);state.ownership.registered++;}if(released.has(r))return;if(controller.signal.aborted){release(r);state.ownership.lateReleased++;}else resources.add(r);state.ownership.live=resources.size;}
 function collect(object,set=resources){const add=r=>set===resources?own(r):set.add(r);object.traverse(o=>{if(o.isInstancedMesh)add(o);if(o.geometry)add(o.geometry);for(const m of [o.material].flat().filter(Boolean)){add(m);for(const v of Object.values(m))if(v?.isTexture)add(v);}});return set;}
 function free(set){for(const r of set)release(r);}
 function guard(){if(controller.signal.aborted)throw Error('Native bank cancelled');}
 async function asset(url){
  const response=await fetch(url,{signal:controller.signal});if(!response.ok)throw Error('Native bank HTTP '+response.status);
  // Register resolved dependencies, not only the completed scene: a failed or
  // cancelled parse can still finish another material/geometry asynchronously.
  const loader=new GLTFLoader().register(parser=>{
   const report={url,transport:'embedded bytes directly to ImageBitmap',images:[],errors:[]};(state.assetLoads??=[]).push(report);
   installNativeEmbeddedImages(parser,{own,guard,report});
   const get=parser.getDependency.bind(parser),geometries=parser.loadGeometries.bind(parser);
   parser.getDependency=(type,id)=>get(type,id).then(value=>{if(type==='texture'&&!value)throw Error('Native bank missing texture '+url+'#'+id);if(type==='texture'||type==='material')own(value);if((type==='mesh'||type==='scene')&&value)collect(value);return value;});
   parser.loadGeometries=primitives=>geometries(primitives).then(values=>{values.forEach(own);return values;});
   return {name:'NativeBankResourceOwnership'};
  });
  const parsed=await loader.parseAsync(await response.arrayBuffer(),'');collect(parsed.scene);guard();return parsed;
 }
 function descriptorsMatch(expected){return Object.entries(expected).every(([k,d])=>{const actual=Object.getOwnPropertyDescriptor(collision,k);return actual?.value===d.value&&actual?.get===d.get;});}
 function show(on=true){
  if(state.status!=='loaded'||on===state.showing)return;
  if(on){
   if(terrain.geometry!==originalGeometry||terrain.material!==originalMaterial||!descriptorsMatch(prepared))throw Error('Native bank refuses changed terrain/collision owner');
   saved=Object.getOwnPropertyDescriptors(collision);Object.defineProperties(collision,Object.getOwnPropertyDescriptors(index));
   terrain.geometry=joined.geometry;terrain.material=groundTransition&&groundEnabled?groundTransition.material:[originalMaterial,sampler.material];
   for(const r of retired)r.object.visible=false;
   if(forestSaved){forest.instanceMatrix.array.set(forestSaved.hidden);forest.instanceMatrix.needsUpdate=true;}
   root.visible=true;state.showing=true;
   try{
    // The grove is a ground/vegetation unit, not a water or reflection trial.
    if(nativeGrove){if(shadowsRequested){sceneShadows=createNativeGroveShadows({scene,renderer,camera,map,existingOwner:existingSceneShadows});state.sceneShadows={active:true,cascades:2,mapSize:2048,owner:'maintained scene CSM solar replacement'};}return;}
    if(!water){
     let foreign=false;scene.traverse(o=>{if(o.isMesh)for(const m of [o.material].flat())if(m?.transmission>0)foreign=true;});
     if(foreign)throw Error('Native bank refuses shared transmission target ownership');
     water=createRiverTranslation({root,scene,renderer,time:0,sourceCamera});
    }
    water.show(true);state.water=water.report;
   }catch(e){show(false);throw e;}
  }else{
   if(terrain.geometry!==joined.geometry||!descriptorsMatch(Object.getOwnPropertyDescriptors(index)))throw Error('Native bank active owner changed');
   sceneShadows?.dispose();sceneShadows=null;if(state.sceneShadows)state.sceneShadows.active=false;
   water?.show(false);root.visible=false;terrain.geometry=originalGeometry;terrain.material=originalMaterial;
   if(forestSaved){forest.instanceMatrix.array.set(forestSaved.original);forest.instanceMatrix.needsUpdate=true;}
   for(const r of retired)r.object.visible=r.visible;
   Object.defineProperties(collision,saved);saved=null;state.showing=false;
  }
 }
 function dispose(){
  if(state.status==='disposed')return;
  show(false);controller.abort();clearTimeout(timer);cancel();
  water?.dispose();water=null;root.removeFromParent();root.clear();free(resources);resources.clear();state.ownership.live=0;state.status='disposed';state.showing=false;
  joined=index=sampler=sourceCamera=saved=prepared=forestSaved=groundTransition=baselineJoined=baselineIndex=transitionIndex=null;retired=[];
  renderer.domElement.removeEventListener('webglcontextlost',dispose);
 }
 renderer.domElement.addEventListener('webglcontextlost',dispose);
 const work=(async()=>{
  try{
   pending=[asset('/__forestscene/pine-forest-scene.glb'),asset(nativeGrove?'/__forestscene/authored-grove.glb':'/__forestscene/authored-render-slice.glb'),fetch(nativeGrove?'/__forestscene/grove-provenance.json':'/__forestscene/render-slice-provenance.json',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error('Native provenance HTTP '+r.status);return r.json();})];
   const [base,render,provenance]=await Promise.all(pending);guard();
   base.scene.updateMatrixWorld(true);render.scene.updateMatrixWorld(true);
   sampler=base.scene.getObjectByName('terrain_main').clone();sampler.matrixAutoUpdate=false;sampler.matrix.multiplyMatrices(transform,base.scene.getObjectByName('terrain_main').matrixWorld);sampler.visible=false;root.add(sampler);sampler.updateMatrixWorld(true);
   sourceCamera=base.cameras[0].clone();sourceCamera.matrixAutoUpdate=false;sourceCamera.matrix.multiplyMatrices(transform,base.cameras[0].matrixWorld);root.add(sourceCamera);
   let river;
   if(!nativeGrove){
    const sourceWater=base.scene.getObjectByName('river_water').clone();sourceWater.matrixAutoUpdate=false;sourceWater.matrix.multiplyMatrices(transform,base.scene.getObjectByName('river_water').matrixWorld);sourceWater.updateMatrixWorld(true);
    river=new THREE.Mesh(clipBankGeometry(sourceWater),sourceWater.material);river.name='river_water';root.add(river);own(river.geometry);
   }
   const selected=new THREE.Group(),eligible=provenance.rows.filter(r=>Math.hypot(r.matrixBlender[0][3]+BANK_TRANSLATION[0]-BANK_CENTER[0],-r.matrixBlender[1][3]+BANK_TRANSLATION[2]-BANK_CENTER[1])<=bankRadius);
   const kept=eligible.filter(r=>['cover','fern','moss','grass'].includes(r.family));
   for(const row of kept){const node=render.scene.getObjectByName(row.object);if(!node)throw Error('Missing native actor '+row.object);const clone=node.clone(true);clone.matrixAutoUpdate=false;clone.matrix.copy(node.matrixWorld);selected.add(clone);}
   const vegetation=instanceAuthoredRenderScene(selected);vegetation.position.fromArray(BANK_TRANSLATION);vegetation.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});root.add(vegetation);collect(vegetation);
   const trees=nativeTrees?createNativeBankTrees({asset:render.scene,rows:eligible,terrain:sampler,own,radius:bankRadius}):null;
   if(trees){root.add(trees.root);root.updateWorldMatrix(true,true);collect(trees.root);state.trees=trees.report;state.role='native terrain/river/ground vegetation and exact authored trees; wood-only solid collision';}
   let pineMask;
   if(nativePineTranslucency&&trees){
    const response=await fetch('/__forestscene/pine-twig-translucency.png',{signal:controller.signal});if(!response.ok)throw Error('Pine source mask HTTP '+response.status);
    const image=await createImageBitmap(await response.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'});
    pineMask=new THREE.Texture(image);own(pineMask);guard();pineMask.flipY=false;pineMask.colorSpace=THREE.SRGBColorSpace;pineMask.wrapS=pineMask.wrapT=THREE.RepeatWrapping;pineMask.needsUpdate=true;
    pineTransport=applyNativePineTranslucency({material:trees.foliage.find(o=>o.material.name==='pine_twig').material,mask:pineMask});state.pineTranslucency=pineTransport.report;
   }
   joined=joinBankTerrain(originalGeometry,sampler,bankRadius);own(joined.geometry);
   if(nativeGrove){const groundLayers=await loadAuthoredGroundLayers({own,signal:controller.signal});guard();baselineJoined=joined;const sourceJoined=joinBankTerrain(originalGeometry,sampler,bankRadius,{sourceRing:true});own(sourceJoined.geometry);groundTransition=createGroveGroundTransition({joined:sourceJoined,original:originalGeometry,originalMaterial,source:sampler,rows:eligible,own,groundLayers});groundTransition.joinedReport=sourceJoined.report;joined={geometry:groundTransition.geometry,report:{...sourceJoined.report,groundTransition:groundTransition.report}};state.groundTransition=groundTransition.report;}
   state.terrain=joined.report;state.nativeActors=kept.length;state.nativeVegetationTriangles=kept.reduce((n,r)=>n+r.triangles,0);state.excludedNativeTrees=eligible.filter(r=>!kept.includes(r)).map(r=>({object:r.object,triangles:r.triangles,materials:r.materials,reason:'bounded ground-vegetation subset; native trunk/foliage collision separation not implemented'}));
   state.triangles=joined.geometry.index.count/3+(river?river.geometry.index.count/3:0)+state.nativeVegetationTriangles;state.translation=BANK_TRANSLATION;state.scale=1;state.sourceMatricesUnchanged=true;state.license={id:provenance.licenseID,url:provenance.license,archiveSHA256:provenance.originalArchiveSHA256,renderSliceSHA256:provenance.sha256};
   if(nativeGrove)state.grove={radius:bankRadius,actors:eligible.length,sourceBytes:provenance.bytes,logicalTriangles:provenance.logicalTriangles,maturePine:provenance.maturePine,water:false,policy:'original occupied mature pine and coherent source ground/vegetation; no water/reflection allocation'};
   if(trees){state.triangles+=trees.report.renderTriangles;state.excludedNativeTrees=[];}
   if(nativeNeighbourStand){
    if(!nativeGrove||!trees)throw Error('Neighbour stand requires the authored grove');
    await collision.assetsReady;guard();terrain.updateWorldMatrix(true,false);
    const support=new THREE.Mesh(joined.geometry,originalMaterial);support.matrixAutoUpdate=false;support.matrix.copy(terrain.matrixWorld);support.updateMatrixWorld(true);
    neighbourStand=createNativeNeighbourStand({trees,forest,terrain:support,rocks:map.coast.group,camera});
    root.add(neighbourStand.root);collect(neighbourStand.root);state.neighbourStand=neighbourStand.report;state.triangles+=neighbourStand.report.renderTriangles;state.sourceMatricesUnchanged=false;state.originalGroveSourceMatricesUnchanged=true;
   }
   const keep=collect(root,new Set());keep.add(joined.geometry);if(groundTransition){keep.add(baselineJoined.geometry);keep.add(groundTransition.material);for(const t of groundTransition.textures??[])keep.add(t);}if(pineMask)keep.add(pineMask);const keepImages=new Set([...keep].filter(r=>r.isTexture).map(r=>r.source?.data));const discarded=new Set([...resources].filter(r=>!keep.has(r)));
   if(trees)for(const depth of trees.depthMaterials){keep.add(depth);discarded.delete(depth);}
   // A retained texture may share its bitmap with a discarded texture object.
   for(const r of discarded){if(r.isTexture&&keepImages.has(r.source?.data)){if(!released.has(r)){released.add(r);r.dispose();state.ownership.released++;}}else release(r);}
   resources=keep;state.ownership.live=resources.size;base.scene.clear();render.scene.clear();
   await collision.assetsReady;guard();prepared=Object.getOwnPropertyDescriptors(collision);
   const baseline=terrain.clone(false);baseline.userData={};baseline.geometry=originalGeometry;baseline.material=originalMaterial;
   const common=[marks.group,rocks.mesh],reference=createCollision({terrain:baseline,sources:[...common,map.coast.group]});
   if(reference.triCount!==collision.triCount||reference.componentCount!==collision.componentCount)throw Error('Native bank baseline has a foreign collision owner');
   const patch=new THREE.Box3(new THREE.Vector3(BANK_CENTER[0]-bankRadius-BANK_RING,-100,BANK_CENTER[1]-bankRadius-BANK_RING),new THREE.Vector3(BANK_CENTER[0]+bankRadius+BANK_RING,100,BANK_CENTER[1]+bankRadius+BANK_RING));
   retired=map.coast.group.children.filter(o=>o.position.z>500&&new THREE.Box3().setFromObject(o).intersectsBox(patch)).map(object=>({object,visible:object.visible}));
   if(map.coast.state.status!=='loaded')throw Error('Native bank requires the original open scanned-rock surfaces');
   const replacements=[];
   for(const r of retired){
    const replacement=r.object.clone(true),sources=[],meshes=[];r.object.traverse(o=>{if(o.isMesh)sources.push(o);});replacement.traverse(o=>{if(o.isMesh)meshes.push(o);});
    replacement.matrixAutoUpdate=false;replacement.matrix.copy(r.object.matrixWorld);
    for(let i=0;i<meshes.length;i++){meshes[i].geometry=subtractBankGeometry(sources[i],bankRadius+BANK_RING);own(meshes[i].geometry);}
    // Original game materials/textures are borrowed, never owned or disposed.
    replacement.name='native_bank_exterior_'+replacements.length;root.add(replacement);replacement.updateWorldMatrix(true,true);replacements.push(replacement);
   }
   const nativeTerrain=terrain.clone(false);nativeTerrain.geometry=joined.geometry;nativeTerrain.userData={};
   index=createCollision({terrain:nativeTerrain,sources:[...common,...map.coast.group.children.filter(o=>!retired.some(r=>r.object===o)),...replacements,...(trees?.trunks??[]),...(neighbourStand?.trunks??[])]});
   if(groundTransition){transitionIndex=index;nativeTerrain.geometry=baselineJoined.geometry;baselineIndex=createCollision({terrain:nativeTerrain,sources:[...common,...map.coast.group.children.filter(o=>!retired.some(r=>r.object===o)),...replacements,...(trees?.trunks??[]),...(neighbourStand?.trunks??[])]});}
   const outside={samples:0,maxError:0,footprint:[patch.min.x,patch.max.x,patch.min.z,patch.max.z],clippedMeshes:[]},a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
   for(const r of retired)r.object.traverse(mesh=>{if(!mesh.isMesh)return;const p=mesh.geometry.attributes.position,ix=mesh.geometry.index;
    for(let i=0;i<ix.count;i+=3*307){a.fromBufferAttribute(p,ix.getX(i)).applyMatrix4(mesh.matrixWorld);b.fromBufferAttribute(p,ix.getX(i+1)).applyMatrix4(mesh.matrixWorld);c.fromBufferAttribute(p,ix.getX(i+2)).applyMatrix4(mesh.matrixWorld);a.add(b).add(c).multiplyScalar(1/3);
     if(Math.abs(a.x-BANK_CENTER[0])<=bankRadius+BANK_RING+.25&&Math.abs(a.z-BANK_CENTER[1])<=bankRadius+BANK_RING+.25)continue;
     const error=index.nearest(a,.001);if(error<0||error>1e-4)throw Error('Native bank lost an exterior slab surface');outside.maxError=Math.max(outside.maxError,error);outside.samples++;
    }
   });
   for(const replacement of replacements)replacement.traverse(o=>{if(o.isMesh)outside.clippedMeshes.push(o.geometry.userData.bankSubtraction);});
   state.outside=outside;
   if(forest?.isInstancedMesh){const original=forest.instanceMatrix.array.slice(),hidden=original.slice(),matrix=new THREE.Matrix4();let removed=0;
    forest.geometry.computeBoundingBox();
    for(let i=0;i<forest.count;i++){forest.getMatrixAt(i,matrix);const bounds=forest.geometry.boundingBox.clone().applyMatrix4(matrix).applyMatrix4(forest.matrixWorld);if(bounds.min.x>=patch.min.x&&bounds.max.x<=patch.max.x&&bounds.min.z>=patch.min.z&&bounds.max.z<=patch.max.z||neighbourStand?.hiddenIndices.has(i)){hidden.fill(0,i*16,i*16+16);hidden[i*16+15]=1;removed++;}}
    forestSaved={original,hidden};state.originalTreesHidden=removed;
   }
   state.collision={before:collision.triCount,after:index.triCount,newSolidObstacles:0,clippedRoots:retired.map(r=>r.object.name),exteriorSurfacesPreserved:true,foliageAndWaterExcluded:true,joinedTerrainShared:true,radius:3.4,iterations:12};
   if(trees){state.collision.newSolidObstacles=trees.trunks.length+(neighbourStand?.trunks.length??0);state.collision.nativeWoodTriangles=trees.report.woodTriangles+(neighbourStand?.report.woodTriangles??0);}
   state.resources={geometryBytes:[...resources].filter(r=>r.isBufferGeometry).reduce((n,g)=>n+Object.values(g.attributes).reduce((s,a)=>s+a.array.byteLength,g.index?.array.byteLength??0),0),textures:[...resources].filter(r=>r.isTexture).length,instancedOwners:[...resources].filter(r=>r.isInstancedMesh).length};
   guard();state.status='loaded';finished=true;clearTimeout(timer);
  }catch(e){if(!controller.signal.aborted){state.error=e.message;dispose();state.status='failed';}}
 })();
 const settled=work.then(()=>Promise.allSettled(pending)).then(()=>{pending=[];});
 return {state,root,ready:Promise.race([work,cancelled]),settled,show,dispose,get sceneShadows(){return sceneShadows?.owner;},setSceneShadows(on){if(!nativeGrove||state.status!=='loaded')throw Error('Loaded native grove required');if(!!on===!!shadowsRequested)return;const showing=state.showing;if(showing)show(false);shadowsRequested=!!on;if(showing)show(true);},setGroundTransition(on){if(!groundTransition||state.status!=='loaded')throw Error('Ground transition is unavailable');const showing=state.showing;if(showing)show(false);groundEnabled=!!on;joined=groundEnabled?{geometry:groundTransition.geometry,report:{...groundTransition.joinedReport,groundTransition:groundTransition.report}}:baselineJoined;index=groundEnabled?transitionIndex:baselineIndex;state.terrain=joined.report;state.collision.after=index.triCount;if(showing)show(true);},setPineTranslucency(on){pineTransport?.setEnabled(on);}};
}
