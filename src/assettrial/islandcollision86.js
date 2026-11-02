import {createCollision} from '../world/collision.js';

// The index is immutable. Use its existing factory and preserve the object
// identity retained by flight/camera, as the existing solid asset trials do.
const owners=new WeakMap();
export function createIslandCollision86({world,trunk,materialName='island_tree_01'}){
  if(!['island_tree_01','tree_small_02_trunk'].includes(materialName)||
    !world?.collision||!trunk?.isMesh||trunk.material?.name!==materialName)
    throw Error('Island86 requires the original rendered root/trunk and world collision');
  const {collision,map,marks,rocks}=world;
  const terrain=map.terrain.clone(false);terrain.userData={};
  terrain.matrixWorld.copy(map.terrain.matrixWorld);
  trunk.updateWorldMatrix(true,false);
  const sources=[marks.group,rocks.mesh,...(map.coast?[map.coast.group]:[])];
  const base=createCollision({terrain,sources});
  if(base.triCount!==collision.triCount||base.componentCount!==collision.componentCount)
    throw Error('Island86 refuses to replace an unrepresented collision owner');
  const index=createCollision({terrain,sources:[...sources,trunk]});
  const state={policy:'exact original root/trunk triangles only; branches and thin foliage passable',
    triangles:index.triCount-collision.triCount,active:false,registrations:0,removals:0};
  if(state.triangles<=0)throw Error('Island86 trunk registration empty');
  let saved,disposed=false;
  const owner={state,
    show(on){
      if(disposed)return;
      if(on&&!state.active){
        if(owners.has(collision))throw Error('Island86 collision already has an owner');
        saved=Object.getOwnPropertyDescriptors(collision);
        Object.defineProperties(collision,Object.getOwnPropertyDescriptors(index));
        owners.set(collision,owner);state.active=true;state.registrations++;
      }else if(!on&&state.active){
        Object.defineProperties(collision,saved);
        owners.delete(collision);saved=null;state.active=false;state.removals++;
      }
    },
    dispose(){if(disposed)return;owner.show(false);disposed=true;}
  };
  return owner;
}
