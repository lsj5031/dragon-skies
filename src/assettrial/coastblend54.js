import * as THREE from 'three';
import { createWarmCoast53 } from './warmcoast53.js';
import { createCollision } from '../world/collision.js';

// A bounded source arrangement, not a second floor or a change to the hero.
// Whole native boulder geometry is shared with the already licensed local coast.
export function createCoastBlend54(args) {
  const { map, collision, renderer, marks, rocks } = args;
  const originalIndex = Object.getOwnPropertyDescriptors(collision);
  const warm = createWarmCoast53(args);
  const button = document.querySelector('[data-warmcoast53]');
  button.textContent = 'Rock coast transition: enter flight';
  button.onclick = () => {
    if (state.status !== 'loaded') return;
    show(true);
    window.__world.input.reset({holdCourse:true});
    window.__world.actions.reset();
    window.__teleport(-380,map.heightAt(-380,460)+12,465,Math.PI);
    window.__resume();
  };
  const group = new THREE.Group();
  group.name = 'coastblend54-transition';
  group.visible = false;
  map.group.add(group);
  const originalMaterial = map.terrain.material;
  const textures = new Set();
  let material, warmIndex, activeIndex, disposed = false;
  const state = { status: 'loading', enabled: false, disposals: 0,
    premise: 'One isolated high-detail scan does not make a coherent coast.',
    owners: { completeCoastScan: 1, borrowedBoulderGeometry: 1, terrainMaterial: 1,
      terrainGeometry: 0, forest: 0, hero: 0 },
    placements: [], contact: 'OPEN: no flight, stance or contact correction' };
  function show(on) {
    if (disposed || !activeIndex) return;
    state.enabled = !!on;
    group.visible = state.enabled;
    warm.group.visible = !state.enabled;
    map.terrain.material = state.enabled ? material : originalMaterial;
    Object.defineProperties(collision, state.enabled ? activeIndex : warmIndex);
  }
  function dispose() {
    if (disposed) return;
    show(false);
    disposed = true;
    warm.dispose();
    Object.defineProperties(collision,originalIndex);
    map.terrain.material=originalMaterial;
    material?.dispose();
    for (const texture of textures) texture.dispose();
    textures.clear();
    group.removeEventListener('removed', dispose);
    renderer.domElement.removeEventListener('webglcontextlost', dispose);
    group.clear(); group.removeFromParent();
    state.status = 'disposed'; state.disposals++;
  }
  group.addEventListener('removed', dispose);
  renderer.domElement.addEventListener('webglcontextlost', dispose);
  const ready = warm.ready.then(async () => {
    if (disposed) return state;
    if (warm.state.status !== 'loaded') {
      dispose(); state.status = 'fallback'; state.error = warm.state.error; return state;
    }
    await map.coast.ready;
    if (disposed) return state;
    if (map.coast.state.status !== 'loaded') {
      dispose(); state.status = 'fallback'; state.error = 'Licensed boulder source unavailable'; return state;
    }
    warmIndex = Object.getOwnPropertyDescriptors(collision);
    const source = map.coast.group.children[0];
    // Replace the complete isolated slab assignment, not its source vertices.
    // A staggered belt runs inland along the actual sand, then tapers to gravel.
    const placements = [
      [-402,425,4.2,.3], [-407,435,3.8,1.1], [-401,445,4.4,2.4],
      [-405,455,3.2,.7], [-399,464,3.8,2.1], [-402,474,3.0,1.4],
      [-393,481,2.5,2.8], [-385,484,1.8,.4], [-398,433,2.2,1.8],
      [-397,453,1.6,1.5], [-394,470,1.3,2.7], [-382,480,.9,.8],
      [-405,430,2.8,2.2], [-404,440,2.3,.6], [-403,450,2.5,1.6],
      [-402,460,2.4,2.9], [-400,469,2.0,.2], [-397,478,1.5,1.9],
    ];
    for (const [x,z,scale,yaw] of placements) {
      const rock = source.clone(true);
      rock.name = `coastblend54-source-${state.placements.length}`;
      rock.scale.setScalar(scale); rock.rotation.set(0,yaw,0);
      rock.position.set(x,0,z);
      const footprint = new THREE.Box3().setFromObject(rock);
      let floor = Infinity;
      for (let sx=footprint.min.x;sx<=footprint.max.x+1;sx+=1)
        for (let sz=footprint.min.z;sz<=footprint.max.z+1;sz+=1)
          floor=Math.min(floor,map.heightAt(sx,sz));
      // Bury the complete open source rim. No flattened vertices or proxy floor.
      rock.position.y=floor-.046*scale-.18;
      group.add(rock);
      state.placements.push({x,z,scale,yaw,baseY:rock.position.y});
    }
    let sourceMaterial;
    source.traverse(o=>{if(o.isMesh)sourceMaterial=o.material;});
    const repeat = texture => {
      const clone=texture.clone();
      clone.wrapS=clone.wrapT=THREE.RepeatWrapping;
      clone.needsUpdate=true; textures.add(clone); return clone;
    };
    const uniforms = {
      uTransitionDiffuse:{value:repeat(sourceMaterial.map)},
      uTransitionNormal:{value:repeat(sourceMaterial.normalMap)},
      uTransitionArm:{value:repeat(sourceMaterial.roughnessMap)},
    };
    material=originalMaterial.clone();
    material.name='coastblend54 real terrain mineral-to-sand transition';
    material.userData.transitionUniforms=uniforms;
    material.customProgramCacheKey=()=>originalMaterial.customProgramCacheKey()+':coastblend54-v1';
    material.onBeforeCompile=(shader, renderer)=>{
      originalMaterial.onBeforeCompile.call(material,shader,renderer);
      Object.assign(shader.uniforms,uniforms);
      shader.fragmentShader=`
        uniform sampler2D uTransitionDiffuse,uTransitionNormal,uTransitionArm;
        float transitionWeight;
        vec2 transitionUv;
      `+shader.fragmentShader.replace('#include <alphamap_fragment>',`
        vec2 beltStart=vec2(-403.0,423.0),beltEnd=vec2(-394.0,479.0);
        vec2 belt=beltEnd-beltStart;
        float along=clamp(dot(vWPos.xz-beltStart,belt)/dot(belt,belt),0.0,1.0);
        float coastDistance=distance(vWPos.xz,beltStart+belt*along);
        transitionUv=vec2(vWPos.x,-vWPos.z)/1.8;
        vec3 mineral=texture2D(uTransitionDiffuse,transitionUv).rgb;
        // Continuous mineral texture on existing terrain, fading to retained
        // sand. No silhouette projection, displacement, decal or painted AO.
        float grain=texture2D(uTransitionArm,transitionUv).r;
        transitionWeight=(1.0-smoothstep(3.0,16.0,coastDistance+(grain-.5)*3.0))*0.65;
        diffuseColor.rgb=mix(diffuseColor.rgb,mineral,transitionWeight);
        #include <alphamap_fragment>
      `).replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,texture2D(uTransitionArm,transitionUv).g,transitionWeight);
      `).replace('#include <clearcoat_normal_fragment_begin>',`
        mat3 transitionFrame=bankFrame(-vViewPosition,normal,transitionUv);
        vec3 mineralNormal=texture2D(uTransitionNormal,transitionUv).xyz*2.0-1.0;
        normal=normalize(mix(normal,transitionFrame*normalize(mineralNormal),transitionWeight*.6));
        #include <clearcoat_normal_fragment_begin>
      `);
    };
    group.updateWorldMatrix(true,true);
    const terrain=map.terrain.clone(false);
    terrain.userData={};terrain.matrixWorld.copy(map.terrain.matrixWorld);
    const index=createCollision({terrain,sources:[marks.group,rocks.mesh,map.coast.group,group]});
    state.addedTriangles=index.triCount-collision.triCount;
    state.sourceTriangles=placements.length*97964;
    state.removedIsolatedScanTriangles=1260423;
    state.expectedAddedTriangles=state.sourceTriangles-state.removedIsolatedScanTriangles;
    if(state.addedTriangles!==state.expectedAddedTriangles) {
      dispose();state.status='fallback';state.error='Exact source registration required';return state;
    }
    activeIndex=Object.getOwnPropertyDescriptors(index);
    group.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    state.status='loaded';show(true);return state;
  }).catch(error=>{
    if(!disposed){dispose();state.status='fallback';state.error=error.message;}
    return state;
  });
  return {group,warm,state,ready,show,dispose};
}
