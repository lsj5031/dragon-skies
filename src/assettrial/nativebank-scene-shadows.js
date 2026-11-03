import {createCoastShadows} from '../rendering/coast-shadows.js';

// Lease the maintained scene-wide solar owner, not a second local light/AO rig.
// A pre-existing global owner cannot safely be treated as an owned resource.
export function createNativeGroveShadows({scene,renderer,camera,map,existingOwner}){
 if(existingOwner)throw Error('Native grove refuses a second scene shadow owner; keep the existing scene CSM owner');
 if(!camera)throw Error('Native grove scene shadows require the actual game camera');
 const sun=scene.children.find(o=>o.isDirectionalLight);
 if(!sun?.visible)throw Error('Native grove requires the original visible solar owner');
 const before=Object.getOwnPropertyDescriptor(scene,'onBeforeRender'),previous=scene.onBeforeRender;
 const owner=createCoastShadows({scene,renderer,camera,map,sun,sunDir:sun.position.clone().sub(sun.target.position).normalize()});
 const hook=function(...args){previous.apply(this,args);owner.update();};
 scene.onBeforeRender=hook;
 let disposed=false;
 return {owner,dispose(){
  if(disposed)return;
  if(scene.onBeforeRender!==hook)throw Error('Native grove scene render-hook owner changed');
  if(before)Object.defineProperty(scene,'onBeforeRender',before);else delete scene.onBeforeRender;
  owner.dispose();disposed=true;
 }};
}
