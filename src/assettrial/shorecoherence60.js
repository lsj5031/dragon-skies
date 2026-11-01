import * as THREE from 'three';
import {createSandMaterial56} from './shorematerial56.js';
import {createShoreTransition61} from './coastfinish61.js';

// Own only material clones and the existing sand adapter. Never borrowed maps.
export function createShoreCoherence60({map,renderer,coast,ocean}) {
  const materials=new Map(), meshes=[];
  const solids=coast.group.getObjectByName('coastfamily55-complete-sources');
  solids.traverse(o=>{
    if(!o.isMesh || !o.parent.name.startsWith('coastfamily55-boulder'))return;
    const original=o.material;
    if(!materials.has(original)){
      const material=original.clone();
      material.onBeforeCompile=THREE.Material.prototype.onBeforeCompile;
      material.customProgramCacheKey=()=> 'shorecoherence60-native-rock';
      material.color.set('#ffffff');
      materials.set(original,material);
    }
    meshes.push({mesh:o,original,material:materials.get(original)});
  });
  const sand=createSandMaterial56(map.terrain,renderer,{
    id:'sand_01',author:'Rob Tuytel',label:'Sand 01',
    root:'shorematerial56',tileMeters:1.5,wetTransition:true,startHidden:true,
  });
  let disposed=false,transition;
  function show(on){
    if(disposed)return;
    sand.show(on);
    transition?.show(on);
    for(const {mesh,original,material} of meshes)mesh.material=on?material:original;
  }
  function dispose(){
    if(disposed)return;
    show(false);disposed=true;transition?.dispose();sand.dispose();
    for(const material of materials.values())material.dispose();
  }
  const ready=sand.ready.then(s=>{
    if(!disposed&&s.status==='loaded'){
      transition=createShoreTransition61(ocean,sand.material.userData.sand56);
    }
    return s;
  });
  return {sand,materials,ready,show,dispose,get transition(){return transition;}};
}
