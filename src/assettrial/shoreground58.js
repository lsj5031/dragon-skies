import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createCoastFamily55 } from './coastfamily55.js';
import { createCollision, createTerrainEnvelope } from '../world/collision.js';
import { createShoreCoherence60 } from './shorecoherence60.js';

// A whole scan, not another repeating material on the uniform terrain.
export function createShoreGround58(args) {
  const { map, collision, renderer, marks, rocks } = args;
  const originalIndex=Object.getOwnPropertyDescriptors(collision);
  const coast = createCoastFamily55(args);
  const group = new THREE.Group();
  group.name = 'shoreground58-complete-scan';
  group.visible = false;
  map.group.add(group);
  const controller = new AbortController(), resources = new Set(), bitmaps = new Set();
  const state = { status:'loading', enabled:false, disposals:0, triangles:0,
    source:'Coast Land Rocks 03 · Rob Tuytel / Rico Cilliers · CC0-1.0',
    premise:'Repeated native PBR on uniform ground failed. Trial one complete scan.',
    owners:{scanGeometry:1,scanMaterial:1,scanTextures:3,borrowed:0,terrain:0,forest:0,hero:0},
    contact:'OPEN: existing 74–90 mm foot gaps unchanged' };
  let disposed = false, baseline, active, refinement;
  const button=document.querySelector('[data-warmcoast53]'),enter=button.onclick;
  // The inherited entry action rebuilds its own index. Reapply this scan's
  // registered index after entry, so a visible patch never loses collision.
  button.onclick=(...event)=>{
    if(state.status!=='loaded')return;
    enter(...event);show(true);
  };
  function show(on) {
    if (disposed || !active) return;
    state.enabled = !!on;
    group.visible = state.enabled;
    refinement?.show(state.enabled);
    Object.defineProperties(collision,state.enabled ? active : baseline);
  }
  function release() {
    for (const resource of resources) resource.dispose();
    for (const bitmap of bitmaps) bitmap.close();
    resources.clear(); bitmaps.clear();
  }
  function track(root) {
    root.traverse(o => {
      if (o.geometry) resources.add(o.geometry);
      for (const m of [o.material].flat().filter(Boolean)) {
        resources.add(m);
        for (const value of Object.values(m)) if (value?.isTexture) {
          resources.add(value);
          if (value.image?.close) bitmaps.add(value.image);
        }
      }
    });
  }
  function dispose() {
    if (disposed) return;
    show(false); disposed = true;
    controller.abort(Error('Shoreground58 cancelled'));
    clearTimeout(timer);
    refinement?.dispose();
    release();
    group.removeEventListener('removed',dispose);
    coast.group.removeEventListener('removed',coastRemoved);
    renderer.domElement.removeEventListener('webglcontextlost',dispose);
    group.clear(); group.removeFromParent();
    coast.dispose();
    Object.defineProperties(collision,originalIndex);
    state.status='disposed'; state.disposals++;
  }
  group.addEventListener('removed',dispose);
  function coastRemoved() {
    const loading=state.status==='loading';
    dispose();
    if(loading){
      state.status='fallback';
      state.error=`Coast prerequisite removed during load; release ${map.coast.state.status}: ${map.coast.state.error || 'no release error'}`;
    }
  }
  coast.group.addEventListener('removed',coastRemoved);
  coast.ready.then(()=>{
    state.prerequisites={release:{status:map.coast.state.status,error:map.coast.state.error},
      coast:{status:coast.state.status,error:coast.state.error},
      landform:{...coast.warm.group.userData.state}};
    if(coast.state.status==='fallback'&&state.status==='fallback')
      state.error=coast.state.error || state.error;
  });
  renderer.domElement.addEventListener('webglcontextlost',dispose);
  const timer = setTimeout(() => controller.abort(Error('Shoreground58 timed out after 15000ms')),15000);
  const ready = (async () => {
    let onAbort;
    const cancelled = new Promise((_,reject) => {
      onAbort=()=>reject(controller.signal.reason);
      controller.signal.addEventListener('abort',onAbort,{once:true});
    });
    const load = async () => {
      // Let the inherited five-second load/decode gate settle before decoding
      // another million-triangle source. The scan's 15-second gate is unchanged.
      await coast.ready;
      if(disposed || controller.signal.aborted)throw controller.signal.reason || Error('Cancelled');
      if(coast.state.status!=='loaded')throw Error(coast.state.error || 'Complete coast prerequisite failed');
      // Settle native image callbacks before the complete scan's synchronous
      // collision work can starve them. Keep materials hidden until registration.
      refinement=createShoreCoherence60({map,renderer,coast,ocean:args.ocean});
      state.refinement=await refinement.ready;
      if(disposed || controller.signal.aborted){refinement.dispose();throw Error('Cancelled');}
      if(state.refinement.status!=='loaded')throw Error('Coast material prerequisite failed');
      const base='/shoreground58/coast_land_rocks_03/';
      const get=async path => {
        const response=await fetch(base+path,{signal:controller.signal});
        if (!response.ok) throw Error(`HTTP ${response.status}: ${path}`);
        return response;
      };
      const json=await (await get('coast_land_rocks_03_1k.gltf')).json();
      const urls=[];
      try {
        const downloads=[...json.buffers,...json.images].map(async entry => {
          const blob=await (await get(entry.uri)).blob();
          const url=URL.createObjectURL(blob);urls.push(url);entry.uri=url;
        });
        try { await Promise.all(downloads); }
        catch(error) { controller.abort(error);await Promise.allSettled(downloads);throw error; }
        if (controller.signal.aborted) throw controller.signal.reason;
        const gltf=await new GLTFLoader().parseAsync(JSON.stringify(json),'');
        track(gltf.scene);
        if (disposed || controller.signal.aborted) { release(); throw Error('Late decode cancelled'); }
        await coast.ready;
        if (disposed || controller.signal.aborted) { release(); throw Error('Cancelled'); }
        if (coast.state.status!=='loaded') throw Error('Complete coast prerequisite failed');
        baseline=Object.getOwnPropertyDescriptors(collision);
        const rim=await (await get('RIM59.json')).json();
        if(rim.vertices!==563830 || rim.triangles!==1096655 || rim.rim.length!==2487)
          throw Error('Measured native perimeter required');
        const root=gltf.scene, x=-397, z=455, scale=4;
        root.scale.setScalar(scale);
        const dx=(map.heightAt(x+1,z)-map.heightAt(x-1,z))/2;
        const dz=(map.heightAt(x,z+1)-map.heightAt(x,z-1))/2;
        root.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(-dx,1,-dz).normalize());
        root.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),.35));
        root.position.set(x,0,z);
        root.updateWorldMatrix(true,true);
        const point=new THREE.Vector3();let baseY=Infinity,mesh;
        const terrainFloor=createTerrainEnvelope(map.terrain);
        const floorAt=p=>terrainFloor.floor(new THREE.Vector3(p.x,-Infinity,p.z),0);
        root.traverse(o=>{if(o.isMesh)mesh=o;});
        for(const i of rim.rim){
          point.fromBufferAttribute(mesh.geometry.attributes.position,i).applyMatrix4(mesh.matrixWorld);
          baseY=Math.min(baseY,floorAt(point)-point.y-.12);
        }
        root.position.y=baseY;root.updateWorldMatrix(true,true);
        let maximumRimGap=-Infinity;
        for(const i of rim.rim){
          point.fromBufferAttribute(mesh.geometry.attributes.position,i).applyMatrix4(mesh.matrixWorld);
          maximumRimGap=Math.max(maximumRimGap,point.y-floorAt(point));
        }
        state.seating={rimVertices:rim.rim.length,maximumRimGap,yaw:.35,clearance:.12};
        if(maximumRimGap>-.119999)throw Error('Complete scan rim must remain below terrain');
        root.traverse(o => { if(o.isMesh) {
          state.triangles+=(o.geometry.index?.count ?? o.geometry.attributes.position.count)/3;
          o.castShadow=true;o.receiveShadow=true;
        }});
        if(state.triangles!==1096655) throw Error('Unexpected complete native mesh');
        group.add(root);group.updateWorldMatrix(true,true);
        state.transform={position:root.position.toArray(),quaternion:root.quaternion.toArray(),scale};
        // Match the unchanged adapter's 1e-10 world cross-product cutoff.
        // Keep the three native degenerate faces in the rendered source.
        state.degenerateTriangles=[];
        const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
        root.traverse(o=>{
          if(!o.isMesh)return;
          const p=o.geometry.attributes.position,idx=o.geometry.index;
          for(let i=0;i<idx.count;i+=3){
            a.fromBufferAttribute(p,idx.getX(i)).applyMatrix4(o.matrixWorld);
            b.fromBufferAttribute(p,idx.getX(i+1)).applyMatrix4(o.matrixWorld).sub(a);
            c.fromBufferAttribute(p,idx.getX(i+2)).applyMatrix4(o.matrixWorld).sub(a);
            if(b.cross(c).length()<1e-10)state.degenerateTriangles.push(i/3);
          }
        });
        if(state.degenerateTriangles.join(',')!=='934192,934329,960849')
          throw Error('Unexpected native degeneracy inventory');
        const terrain=map.terrain.clone(false);terrain.userData={};
        terrain.matrixWorld.copy(map.terrain.matrixWorld);
        const index=createCollision({terrain,sources:[marks.group,rocks.mesh,map.coast.group,
          coast.group.getObjectByName('coastfamily55-complete-sources'),group]});
        state.addedTriangles=index.triCount-collision.triCount;
        if(state.addedTriangles!==state.triangles-state.degenerateTriangles.length)
          throw Error('Exact nondegenerate rendered collision registration required');
        active=Object.getOwnPropertyDescriptors(index);
        state.status='loaded';show(true);
      } finally { for(const url of urls) URL.revokeObjectURL(url); }
    };
    try { await Promise.race([load(),cancelled]); }
    catch(error) { if(!disposed) { dispose();state.status='fallback';state.error=error.message; } }
    finally {clearTimeout(timer);controller.signal.removeEventListener('abort',onAbort);}
    return state;
  })();
  return {group,coast,state,ready,show,dispose,get refinement(){return refinement;}};
}
