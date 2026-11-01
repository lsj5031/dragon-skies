import * as THREE from 'three';
import { createWarmCoast53 } from './warmcoast53.js';
import { createCollision } from '../world/collision.js';

// Only arrangement and ownership change. Complete authored sources stay shared.
export function createCoastFamily55(args) {
  const { map, collision, renderer, marks, rocks } = args;
  const originalIndex = Object.getOwnPropertyDescriptors(collision);
  const outcrops = map.group.getObjectByName('outcrops');
  const oldVisible = outcrops.visible;
  const warm = createWarmCoast53(args);
  const group = new THREE.Group();
  group.name = 'coastfamily55';
  group.visible = false;
  map.group.add(group);
  let activeIndex, beforeIndex, retained, disposed = false;
  const state = { status:'loading', enabled:false, disposals:0, placements:[],
    owners:{ borrowedReleaseGeometries:2, borrowedReleaseMaterials:2,
      warmOwnedNativeGeometry:1, warmOwnedMaterial:1, ownedInstanceBuffers:1,
      terrainMaterial:0, terrainGeometry:0, forest:0, hero:0 },
    retiredInstances:[87,98], oldOutcropCollision:'Decorative release outcrops were never registered',
    contact:'OPEN, no flight or stance changes' };
  const button = document.querySelector('[data-warmcoast53]');
  button.textContent = 'Acquired coast groups: enter flight';
  button.onclick = () => {
    if (state.status !== 'loaded') return;
    show(true);
    window.__world.input.reset({holdCourse:true}); window.__world.actions.reset();
    window.__teleport(-380,map.heightAt(-380,460)+12,465,Math.PI); window.__resume();
  };
  function show(on) {
    if (disposed || !activeIndex) return;
    state.enabled = !!on; group.visible = state.enabled;
    warm.group.visible = !state.enabled;
    outcrops.visible = state.enabled ? false : oldVisible;
    Object.defineProperties(collision,state.enabled ? activeIndex : beforeIndex);
  }
  function dispose() {
    if (disposed) return;
    show(false); disposed = true;
    warm.dispose(); Object.defineProperties(collision,originalIndex);
    outcrops.visible = oldVisible;
    // InstancedMesh owns its GPU instance buffers, not borrowed geometry/material.
    retained?.dispose();
    group.removeEventListener('removed',dispose);
    renderer.domElement.removeEventListener('webglcontextlost',dispose);
    group.clear(); group.removeFromParent();
    state.status='disposed'; state.disposals++;
  }
  group.addEventListener('removed',dispose);
  renderer.domElement.addEventListener('webglcontextlost',dispose);
  const ready = warm.ready.then(async () => {
    if (disposed) return state;
    await map.coast.ready;
    if (disposed) return state;
    if (warm.state.status !== 'loaded' || map.coast.state.status !== 'loaded')
      throw Error(warm.state.error || map.coast.state.error || 'Complete acquired sources required');
    beforeIndex = Object.getOwnPropertyDescriptors(collision);
    retained = new THREE.InstancedMesh(outcrops.geometry,outcrops.material,outcrops.count-2);
    retained.name='coastfamily55-retained-outcrops';
    retained.matrix.copy(outcrops.matrix); retained.matrixAutoUpdate=false;
    const matrix=new THREE.Matrix4(), color=new THREE.Color();
    state.retainedInstances=[];
    for(let i=0,j=0;i<outcrops.count;i++) {
      if(state.retiredInstances.includes(i)) continue;
      outcrops.getMatrixAt(i,matrix); retained.setMatrixAt(j,matrix);
      outcrops.getColorAt(i,color); retained.setColorAt(j++,color);
      state.retainedInstances.push(i);
    }
    retained.frustumCulled=false;
    group.add(retained);
    const sources = { coast:warm.group.children[0], boulder:map.coast.group.children[0] };
    // Asymmetric clusters, not an even belt. The open sand remains unpainted.
    const placements = [
      ['coast',-401,450,.50,2.1], ['coast',-403,426,.48,.2],
      ['boulder',-407,468,6.2,.6], ['boulder',-416,451,4.2,2.7],
      ['boulder',-404,427,5.4,1.8], ['boulder',-396,432,2.2,.4],
      ['boulder',-391,480,1.5,2.3],
      ['boulder',-312.46,451.32,3.7,1.1],
    ];
    const solids=new THREE.Group();
    solids.name='coastfamily55-complete-sources'; group.add(solids);
    const rims=new Map();
    function rim(geometry) {
      if(rims.has(geometry)) return rims.get(geometry);
      const p=geometry.attributes.position,index=geometry.index,ids=new Uint32Array(p.count),
        welded=new Map(),representatives=[],edges=new Map(),stride=2**20;
      // Weld positions for analysis only: UV seams are not open scan rims.
      // Nothing in the original geometry/index/UV arrays is modified.
      for(let i=0;i<p.count;i++){
        const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1e5)).join(',');
        if(!welded.has(key)){welded.set(key,welded.size);representatives.push(i);}
        ids[i]=welded.get(key);
      }
      for(let i=0;i<index.count;i+=3) for(let j=0;j<3;j++){
        const a=ids[index.getX(i+j)],b=ids[index.getX(i+(j+1)%3)],
          key=Math.min(a,b)*stride+Math.max(a,b);
        edges.set(key,(edges.get(key)||0)+1);
      }
      const boundary=new Set();
      for(const [key,count] of edges) if(count===1){
        boundary.add(representatives[Math.floor(key/stride)]);
        boundary.add(representatives[key%stride]);
      }
      if(!boundary.size) throw Error('Open native source rim required');
      rims.set(geometry,[...boundary]); return rims.get(geometry);
    }
    for(const [source,x,z,scale,yaw] of placements) {
      const rock=sources[source].clone(true);
      rock.name=`coastfamily55-${source}-${state.placements.length}`;
      rock.position.set(x,0,z); rock.rotation.set(0,yaw,0); rock.scale.setScalar(scale);
      // Rigidly follow the measured sand slope, keeping all authored vertices.
      const dx=(map.heightAt(x+1,z)-map.heightAt(x-1,z))/2;
      const dz=(map.heightAt(x,z+1)-map.heightAt(x,z-1))/2;
      const tilt=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),
        new THREE.Vector3(-dx,1,-dz).normalize());
      rock.quaternion.premultiply(tilt);
      rock.updateWorldMatrix(true,true);
      const point=new THREE.Vector3();let baseY=Infinity,rimVertices=0;
      rock.traverse(o=>{
        if(!o.isMesh)return;
        for(const i of rim(o.geometry)){
          point.fromBufferAttribute(o.geometry.attributes.position,i).applyMatrix4(o.matrixWorld);
          baseY=Math.min(baseY,map.heightAt(point.x,point.z)-point.y
            -(source==='coast'?.44:.08));
          rimVertices++;
        }
      });
      // Settle the complete actual source rim, not bounding-box ocean corners.
      rock.position.y=baseY;
      rock.updateWorldMatrix(true,true);
      let maximumRimGap=-Infinity;
      rock.traverse(o=>{
        if(!o.isMesh)return;
        for(const i of rim(o.geometry)){
          point.fromBufferAttribute(o.geometry.attributes.position,i).applyMatrix4(o.matrixWorld);
          maximumRimGap=Math.max(maximumRimGap,point.y-map.heightAt(point.x,point.z));
        }
      });
      rock.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
      solids.add(rock);
      state.placements.push({source,x,z,scale,yaw,baseY:rock.position.y,
        quaternion:rock.quaternion.toArray(),rimVertices,maximumRimGap,
        liftedHalfMeterNegative:maximumRimGap+.5});
    }
    group.updateWorldMatrix(true,true);
    const terrain=map.terrain.clone(false);
    terrain.userData={}; terrain.matrixWorld.copy(map.terrain.matrixWorld);
    const index=createCollision({terrain,sources:[marks.group,rocks.mesh,map.coast.group,solids]});
    state.sourceTriangles=2*1260423+6*97964;
    state.expectedAddedTriangles=state.sourceTriangles-1260423;
    state.addedTriangles=index.triCount-collision.triCount;
    if(state.addedTriangles!==state.expectedAddedTriangles) throw Error('Full source registration mismatch');
    activeIndex=Object.getOwnPropertyDescriptors(index);
    state.status='loaded'; show(true); return state;
  }).catch(error=>{
    if(!disposed){dispose();state.status='fallback';state.error=error.message;}
    return state;
  });
  return {group,warm,state,ready,show,dispose};
}
