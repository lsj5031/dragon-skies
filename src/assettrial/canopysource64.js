import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createWoodland67 } from './canopysource64-woodland.js';
import { createIslandCollision86 } from './islandcollision86.js';
import {createGroveShadows88} from './canopysource88-grove.js';
import {createLitter91} from './canopysource91-litter.js';
import {createSupport92} from './canopysource92-support.js';
import {createLeaves93} from './canopysource93-leaves.js';
import {createSoil94} from './canopysource94-soil.js';
import {createTerrain95} from './canopysource95-terrain.js';
import {createGround96} from './canopysource96-ground.js';
import {createUnderstory97} from './canopysource97-understory.js';
import {createMasses98} from './canopysource98-masses.js';
import {createGroups99} from './canopysource99-groups.js';
import {createCover100} from './canopysource100-cover.js';
import {createUnderstory101} from './canopysource101-understory.js';
import {createAreas102} from './canopysource102-areas.js';
import {createContacts103} from './canopysource103-contact.js';
import {createMaterial104} from './canopysource104-material.js';
import {createTile105} from './canopysource105-tile.js';
import {createWorld106} from './canopysource106-world.js';
import {createRocks107} from './canopysource107-rocks.js';
export { GLTFLoader };

const fernBase='/forestasset63/fern_02/';
const fernFiles=['fern_02_1k.gltf','fern_02.bin',
  ...['arm','diff','nor_gl'].map(k=>`textures/fern_02_${k}_1k.jpg`)];

export function createCanopy64({scene,heightAt,canvas,timeoutMs=5000,woodland66=false,woodland67=false,woodland68=false,woodland69=false,woodland70=false,woodland71=false,woodland72=false,woodland73=false,woodland74=false,woodland75=false,woodland76=false,woodland77=false,woodland78=false,woodland79=false,woodland80=false,woodland81=false,woodland82=false,woodland83=false,woodland84=false,woodland85=false,original85=false,woodland86=false,woodland87=false,woodland88=false,woodland89=false,woodland90=false,woodland91=false,woodland92=false,woodland93=false,woodland94=false,woodland95=false,woodland96=false,woodland97=false,woodland98=false,woodland99=false,woodland100=false,woodland101=false,woodland102=false,woodland103=false,woodland104=false,woodland105=false,woodland106=false,woodland107=false,renderer,world,terrain,forest,rocks}) {
  if(woodland107&&timeoutMs===5000)timeoutMs=10000;
  woodland106=woodland106&&!woodland107;
  woodland105=woodland105&&!woodland106&&!woodland107;
  woodland104=woodland104&&!woodland105&&!woodland106&&!woodland107;
  woodland103=woodland103||woodland104||woodland105||woodland106||woodland107;
  woodland102=woodland102||woodland103;
  woodland101=woodland101&&!woodland102;
  woodland100=woodland100&&!woodland101&&!woodland102;
  woodland99=woodland99&&!woodland100&&!woodland101&&!woodland102;
  woodland98=woodland98&&!woodland99&&!woodland100&&!woodland101&&!woodland102;
  woodland97=woodland97&&!woodland98&&!woodland99&&!woodland100&&!woodland101&&!woodland102;
  woodland96=woodland96||woodland97||woodland98||woodland99||woodland100||woodland101||woodland102;
  woodland95=woodland95&&!woodland96;
  woodland94=(woodland94||woodland95)&&!woodland96;
  woodland93=(woodland93||woodland94)&&!woodland96;
  woodland92=woodland92||woodland93||woodland96;
  woodland91=woodland91||woodland92;
  woodland90=woodland90||woodland91;
  woodland89=woodland89||woodland90;
  woodland88=woodland88||woodland89;
  woodland85=woodland85||woodland86;
  woodland79=woodland79||woodland80||woodland81||woodland82||woodland83||woodland84||woodland85||woodland87||woodland88;
  woodland78=woodland78||woodland79;
  woodland77=woodland77||woodland78;
  woodland76=woodland76||woodland77;
  woodland75=woodland75||woodland76;
  woodland74=woodland74||woodland75;
  woodland72=woodland72||woodland74;
  woodland72=woodland72||woodland73;
  woodland71=woodland71||woodland72;
  woodland69=woodland69||woodland71;
  woodland69=woodland69||woodland70;
  woodland68=woodland68||woodland69;
  woodland67=woodland67||woodland68;
  const group=new THREE.Group();group.name='canopysource64';group.visible=false;
  const state={status:'loading',showing:false,triangles:0,placements:[],disposals:0,
    collision:'unchanged; passable, isolated source proof only',error:null};
  const resources=new Set(),urls=new Set(),controller=new AbortController();
  let cancelled=false,timer,finishCancellation,composition,solid,shadows,terrain95,ground96,rockMaterialOwner;
  const cancellation=new Promise(resolve=>{finishCancellation=resolve;});
  const own=root=>root.traverse(o=>{
    if(o.geometry)resources.add(o.geometry);
    for(const m of [o.material].flat().filter(Boolean)){
      resources.add(m);for(const v of Object.values(m))if(v?.isTexture)resources.add(v);
    }
  });
  const free=()=>{for(const r of resources)r.dispose();resources.clear();};
  const revoke=()=>{for(const u of urls)URL.revokeObjectURL(u);urls.clear();};
  const guard=()=>{if(cancelled){free();throw Error('Canopy cancelled or late decode');}};
  async function bytes(path){
    const r=await fetch(path,{signal:controller.signal});
    if(!r.ok)throw Error(`Canopy HTTP ${r.status}: ${path}`);
    return r.arrayBuffer();
  }
  function show(on){if(state.status==='loaded'){
    if(woodland88&&on&&!shadows){shadows=createGroveShadows88({scene,renderer,terrain,group,rocks});state[woodland89?'woodland89':'woodland88'].shadows=shadows.state;}
    if(!on){shadows?.dispose();shadows=null;}
    if(on){solid?.show(true);rockMaterialOwner?.show(true);}else{rockMaterialOwner?.show(false);solid?.show(false);}
    composition?.show(!!on);terrain95?.show(!!on);group.visible=state.showing=!!on;
  }}
  function dispose(){
    if(state.status==='disposed')return;
    cancelled=true;controller.abort();clearTimeout(timer);
    finishCancellation();
    rockMaterialOwner?.dispose();
    solid?.dispose();
    terrain95?.dispose();
    shadows?.dispose();shadows=null;
    composition?.dispose();
    group.visible=state.showing=false;group.removeFromParent();group.clear();
    free();revoke();state.status='disposed';state.disposals++;
    canvas?.removeEventListener('webglcontextlost',dispose);
  }
  canvas?.addEventListener('webglcontextlost',dispose);
  const ready=(async()=>{
    try{
      const work=(async()=>{
        const loader=new GLTFLoader();
        const canopy=await loader.parseAsync(await bytes('/canopysource64/fir_b_author_lod1.glb'),'');
        own(canopy.scene);guard();
        let background;
        if(woodland69){
          background=await loader.parseAsync(await bytes('/woodlandlod69/fir_b_author_lod2.glb'),'');
          own(background.scene);guard();
        }
        let rooted;
        if(woodland83||woodland84||woodland85||woodland87){
          const source=woodland87?'/woodland87/tree_small_02.glb':woodland85&&!original85?'/woodland85/island_tree_original_leaves.glb':
            woodland84?'/woodland84/island_tree_realtime.glb':'/woodland83/island_tree_01.glb';
          rooted=await loader.parseAsync(await bytes(source),'');
          own(rooted.scene);guard();
          let triangles=0,attributeBytes=0,indexBytes=0;
          rooted.scene.traverse(o=>{
            if(!o.isMesh)return;
            if(o.material.name==='island_tree_01_leaves'||o.material.name==='tree_small_02_leaves'){
              o.material.alphaHash=true;o.material.transparent=false;
              o.material.depthWrite=true;o.material.alphaTest=0;o.material.needsUpdate=true;
            }
            triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
            attributeBytes+=Object.values(o.geometry.attributes).reduce((n,a)=>n+a.array.byteLength,0);
            indexBytes+=o.geometry.index?.array.byteLength??0;
          });
          if(woodland87){
            state.woodland87={source,sourceTriangles:triangles,attributeBytes,indexBytes,
              addedActors:1,totalTrees:209,positions:[[14,607]],yaw:1.1,
              policy:'complete supplier tree at native scale; no geometry, bark, floor or leaf tuning'};
          }else if(woodland85){
            state.woodland85={source,variant:original85?'original source at small native role':'original leaf topology; Blender woody branches only',
              addedActors:1,totalTrees:209,retainedNearFirs:8,positions:[[14,607]],yaw:1.1,
              sourceTriangles:triangles,attributeBytes,indexBytes,rig:'none, static tree',
              collision:'unchanged/passable art; collider mismatch blocks release',
              policy:'no triangle cap; root and leaf/alpha topology exact source; all208baseline trees and192+48ferns unchanged'};
          }else if(woodland84){
            if(triangles>200000)throw Error('Realtime Island Tree exceeds feasibility budget');
            state.woodland84={source:'/woodland84/island_tree_realtime.glb',
              variant:'complete native-scale coastal tree, installed Blender collapse LOD',
              addedActors:1,totalTrees:209,retainedNearFirs:8,positions:[[14,607]],yaw:1.1,
              sourceTriangles:triangles,attributeBytes,indexBytes,rig:'none, static tree',
              collision:'unchanged/passable art; collider mismatch blocks release',
              policy:'add one small coastal actor; retain all208baseline trees and192+48ferns; no root warp/burial or floor/collision changes'};
          }else state.woodland83={source:'/woodland83/island_tree_01.glb',
            variant:'complete independent Island Tree01 native LOD0',replacements:1,
            positions:[[28.5,579]],sourceTriangles:triangles,replacedTriangles:128464,
            attributeBytes,indexBytes,rig:'none, static tree',
            policy:'one complete different acquired tree, native scale and79mount; no burial, warp, clasts or fir variant rotation;200nativeB+7nearB/192+48ferns unchanged'};
        }
        let alternate;
        if(woodland82){
          alternate=await loader.parseAsync(await bytes('/woodland82/fir_a_author_lod1.glb'),'');
          own(alternate.scene);guard();
          alternate.scene.traverse(o=>{
            if(o.material?.name!=='fir_tree_01_twig')return;
            o.material.alphaHash=true;o.material.transparent=false;
            o.material.depthWrite=true;o.material.alphaTest=0;o.material.needsUpdate=true;
          });
          let triangles=0,attributeBytes=0,indexBytes=0;
          alternate.scene.traverse(o=>{if(o.isMesh){
            triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
            attributeBytes+=Object.values(o.geometry.attributes).reduce((n,a)=>n+a.array.byteLength,0);
            indexBytes+=o.geometry.index?.array.byteLength??0;
          }});
          state.woodland82={source:'/woodland82/fir_a_author_lod1.glb',variant:'complete author A LOD1',
            replacements:1,positions:[[28.5,579]],sourceTriangles:triangles,replacedTriangles:128464,
            attributeBytes,indexBytes,rig:'none, static tree',
            policy:'one complete native-scale authored A instead of one B; same79mounting convention, no80burial/81warp, exact source normals/UV/PBR; remaining200native+7nearB/192+48ferns unchanged'};
        }
        // Author uses continuous dithered coverage, not the rejected CLIP
        // assignment to decimated LOD0 needle geometry. Alpha is embedded in
        // the exported base color and shares the exact author LOD1 card UVs.
        canopy.scene.traverse(o=>{
          if(o.material?.name!=='fir_tree_01_twig')return;
          o.material.alphaHash=true;o.material.transparent=false;
          // GLTFLoader disables depth writes for the exported BLEND material.
          // Hashed coverage is opaque: surviving source-alpha samples must
          // occlude later transparent clouds, not let them paint over needles.
          o.material.depthWrite=true;
          o.material.alphaTest=0;o.material.needsUpdate=true;
        });
        background?.scene.traverse(o=>{
          if(o.material?.name!=='fir_tree_01_twig')return;
          o.material.alphaHash=true;o.material.transparent=false;
          o.material.depthWrite=true;o.material.alphaTest=0;o.material.needsUpdate=true;
        });
        const buffers=await Promise.all(fernFiles.map(name=>bytes(fernBase+name)));
        guard();
        const json=JSON.parse(new TextDecoder().decode(buffers[0])),mapping=new Map();
        fernFiles.slice(1).forEach((name,i)=>{
          const url=URL.createObjectURL(new Blob([buffers[i+1]],{
            type:name.endsWith('.bin')?'application/octet-stream':'image/jpeg'}));
          urls.add(url);mapping.set(name,url);
        });
        json.buffers.forEach(b=>{b.uri=mapping.get(b.uri);});
        json.images.forEach(i=>{i.uri=mapping.get(i.uri);});
        const fern=await loader.parseAsync(JSON.stringify(json),'');
        own(fern.scene);guard();
        const alphaURL=URL.createObjectURL(new Blob([
          await bytes(fernBase+'textures/fern_02_alpha_1k.png')],{type:'image/png'}));
        urls.add(alphaURL);
        const alpha=await new THREE.TextureLoader().loadAsync(alphaURL);
        resources.add(alpha);guard();alpha.flipY=false;
        fern.scene.traverse(o=>{
          if(!o.isMesh)return;
          o.material.alphaMap=alpha;o.material.alphaTest=.5;
          o.material.transparent=false;o.material.needsUpdate=true;
        });
        const place=(source,x,z,yaw,kind,rootedTree=false)=>{
          const tree=source.clone(true);tree.position.set(0,0,0);tree.updateMatrixWorld(true);
          const bounds=new THREE.Box3().setFromObject(tree),wrapper=new THREE.Group();
          wrapper.position.set(x,heightAt(x,z)-.02,z);wrapper.rotation.y=yaw;
          tree.position.y=-bounds.min.y;wrapper.add(tree);group.add(wrapper);
          tree.traverse(o=>{if(o.isMesh)state.triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});
          state.placements.push({kind,x,z,y:wrapper.position.y,yaw,height:bounds.max.y-bounds.min.y,
            ...(rootedTree?{rootedTree:true}:{})});
        };
        for(const [x,z,yaw] of [[24,584,.3],[18.8,580,2.1],[28.5,579,4.2]]){
          const useA=woodland82&&x===28.5;
          const useRooted=woodland83&&x===28.5;
          place(useRooted?rooted.scene.children[0]:useA?alternate.scene.children[0]:canopy.scene.children[0],
            x,z,yaw,useRooted?'author-island-tree-01-LOD0':useA?'author-fir-A-LOD1':'author-fir-B-LOD1',useRooted);
        }
        // Overlapping native-scale fronds, not a grid of isolated tiny plants.
        for(let i=0;i<48;i++){
          if(woodland66||woodland67)break;
          const angle=i*2.399963,radius=.25+Math.sqrt(i/48)*2.1;
          place(fern.scene.children[i%fern.scene.children.length],
            24+Math.cos(angle)*radius,585.5+Math.sin(angle)*radius,i*1.7,'fern');
        }
        if(woodland67){
          if(!terrain?.geometry||!forest?.isInstancedMesh)throw Error('Woodland requires original terrain and forest');
          // Frame an open grassy approach with native author trees at three depths.
          for(const [x,z,yaw] of [[5,578,.7],[43,576,2.8],[10,557,1.4],[34,553,4.1],[24,540,2.2]])
            place(canopy.scene.children[0],x,z,yaw,'woodland67-author-fir-B-LOD1');
          let plant=0;
          for(const [cx,cz] of (woodland71?
            [[18,581],[29,579],[7,579],[41,577],
              ...(woodland72?[[-47.712745666503906,557.2144775390625]]:[[11.2,554.4]]),[-6.25,561.5]]:
            [[18,581],[29,579],[7,579],[41,577],[13,559],[32,557]]))
            for(let i=0;i<8;i++){
              const angle=i*2.399963,r=Math.sqrt((i+.5)/8)*1.8;
              place(fern.scene.children[plant++%fern.scene.children.length],
                cx+Math.cos(angle)*r,cz+Math.sin(angle)*r,angle,'woodland67-fern');
            }
          composition=await createWoodland67({terrain,forest,bytes,resources,urls,guard,state,
            depth:woodland68,source:background?.scene.children[0]??canopy.scene.children[0],
            nativeLOD:woodland69,vista:woodland70,compact:woodland71,edge:woodland72,ownership:woodland73,patch:woodland74,floor:woodland75,pockets:woodland76,variation:woodland77,spatial:woodland78,ground79:woodland79,contact80:woodland80,roots81:woodland81,grove88:woodland88,transition89:woodland89,boundary90:woodland90,fern:fern.scene,rocks,group,heightAt});
          guard();state.woodland67.plants=plant;
        }
        if(woodland91)await createLitter91({loader,bytes,own,guard,urls,resources,group,state,heightAt});
        if(woodland92)await createSupport92({loader,bytes,own,guard,urls,resources,group,state,heightAt});
        if(woodland93)await createLeaves93({loader,bytes,own,guard,urls,resources,group,state,heightAt});
        if(woodland94)await createSoil94({bytes,guard,urls,resources,group,state,heightAt});
        if(woodland95)terrain95=await createTerrain95({terrain,material:composition.material,bytes,resources,group,state});
        if(woodland96)ground96=await createGround96({composition,bytes,guard,urls,resources,group,state});
        if(woodland97)await createUnderstory97({loader,bytes,own,guard,urls,resources,group,state,terrain});
        if(woodland98)await createMasses98({loader,bytes,own,guard,urls,resources,group,state,terrain});
        if(woodland99)await createGroups99({loader,bytes,own,guard,urls,resources,group,state,terrain,rocks});
        if(woodland100)createCover100({fern:fern.scene,terrain,rocks,group,state,resources});
        if(woodland101)await createUnderstory101({loader,bytes,own,guard,urls,resources,fern:fern.scene,terrain,rocks,group,state});
        if(woodland102){
          const result=await (woodland107?createRocks107:woodland106?createWorld106:woodland105?createTile105:woodland104?createMaterial104:woodland103?createContacts103:createAreas102)({loader,bytes,own,guard,urls,resources,fern:fern.scene,terrain,rocks,group,state,world});
          if(woodland104||woodland105||woodland106||woodland107)rockMaterialOwner=result;
        }
        // Add after baseline composition so no floor anchor or fern is reassigned.
        if(woodland84)place(rooted.scene.children[0],14,607,1.1,'author-island-tree-84-LOD');
        if(woodland85)place(rooted.scene.children[0],14,607,1.1,'author-island-tree-85-original-leaves');
        if(woodland87)place(rooted.scene.children[0],14,607,1.1,'author-tree-small-02-87');
        if(woodland86||woodland87){
          await world.collision.assetsReady;guard();
          group.updateMatrixWorld(true);
          const materialName=woodland87?'tree_small_02_trunk':'island_tree_01';
          const trunks=[];group.traverse(o=>{if(o.material?.name===materialName)trunks.push(o);});
          if(trunks.length!==1)throw Error('Island86 requires exactly one original root/trunk');
          //107 owns one complete replacement index, including an explicitly
          // requested trunk. Never stack two writers on the same collision.
          if(woodland107)rockMaterialOwner.prepare(trunks[0]);
          else solid=createIslandCollision86({world,trunk:trunks[0],materialName});
          const collisionState=woodland107?rockMaterialOwner.state:solid.state;
          if(woodland87)state.woodland87.collision=collisionState;
          if(woodland86)state.woodland86=collisionState;
          state.collision=collisionState.policy;
          if(woodland85)state.woodland85.collision=collisionState.policy;
        }
        if(woodland107&&!woodland86&&!woodland87){
          await world.collision.assetsReady;guard();group.updateMatrixWorld(true);
          rockMaterialOwner.prepare();state.collision=rockMaterialOwner.state.policy;
        }
        if(woodland66){
          if(!terrain?.geometry)throw Error('Woodland requires original terrain surface');
          // Reuse acquired native plants, with overlapping pockets and sparse
          // outliers, leaving an irregular walk-through opening at the front.
          const pockets=[[20,583,18],[27,580,18],[18,578,12],[29,586,16],[24,588,16]];
          let plant=0;
          for(const [cx,cz,count] of pockets)for(let i=0;i<count;i++){
            const angle=i*2.399963+cx,r=Math.sqrt((i+.5)/count)*(1.5+.3*Math.sin(i*4.7));
            place(fern.scene.children[plant++%fern.scene.children.length],
              cx+Math.cos(angle)*r,cz+Math.sin(angle)*r,angle*1.7,'woodland-fern');
          }
          for(const [x,z] of [[15.8,582],[31,581],[19,589],[27.8,590.5],[22,575.5]])
            place(fern.scene.children[plant++%fern.scene.children.length],x,z,plant*1.7,'woodland-edge-fern');
          const maps=[];
          for(const channel of ['diff','nor_gl','arm']){
            const url=URL.createObjectURL(new Blob([await bytes(
              `/ground-trial/forest_floor/forest_floor_${channel}_1k.jpg`)],{type:'image/jpeg'}));
            urls.add(url);
            const texture=await new THREE.TextureLoader().loadAsync(url);
            resources.add(texture);guard();
            texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
            if(channel==='diff')texture.colorSpace=THREE.SRGBColorSpace;
            maps.push(texture);
          }
          // Copy only intersecting original triangles and normals, not a
          // heightAt plane that can cut through the rendered triangulation.
          const source=terrain.geometry,p=source.attributes.position,n=source.attributes.normal;
          const positions=[],normals=[],uv=[];
          for(let i=0;i<source.index.count;i+=3){
            const ids=[0,1,2].map(k=>source.index.getX(i+k));
            const xs=ids.map(id=>p.getX(id)),zs=ids.map(id=>p.getZ(id));
            if(Math.max(...xs)<11||Math.min(...xs)>37||Math.max(...zs)<572||Math.min(...zs)>597)continue;
            for(const id of ids){
              positions.push(p.getX(id),p.getY(id),p.getZ(id));
              normals.push(n.getX(id),n.getY(id),n.getZ(id));
              uv.push(p.getX(id)/2.1,-p.getZ(id)/2.1);
            }
          }
          const geometry=new THREE.BufferGeometry();resources.add(geometry);
          geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
          geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
          geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
          const material=new THREE.MeshStandardMaterial({map:maps[0],normalMap:maps[1],
            aoMap:maps[2],roughnessMap:maps[2],metalnessMap:maps[2],
            transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
          resources.add(material);material.name='woodland66-acquired-forest-floor';
          material.onBeforeCompile=shader=>{
            shader.vertexShader='varying vec2 woodlandXZ;\n'+shader.vertexShader.replace(
              '#include <begin_vertex>','#include <begin_vertex>\nwoodlandXZ=position.xz;');
            shader.fragmentShader='varying vec2 woodlandXZ;\n'+shader.fragmentShader.replace(
              '#include <alphamap_fragment>',`#include <alphamap_fragment>
              vec2 q=(woodlandXZ-vec2(24.,584.))/vec2(11.,10.);
              float edge=length(q)+.065*sin(woodlandXZ.x*1.7)+.05*sin(woodlandXZ.y*2.1);
              diffuseColor.a*=1.-smoothstep(.64,1.,edge);`);
          };
          material.customProgramCacheKey=()=> 'woodland66-feather-v1';
          const floor=new THREE.Mesh(geometry,material);floor.name='woodland66-ground';
          floor.matrix.copy(terrain.matrix);floor.matrixAutoUpdate=false;group.add(floor);
          state.woodland={plants:plant,groundTriangles:positions.length/9,
            source:'existing CC0 Poly Haven forest_floor, eye-candy.xyz',tileMeters:2.1,
            surface:'copied original terrain triangles; feathered polygon-offset overlay'};
        }
      })();
      await Promise.race([work,cancellation,new Promise((_,reject)=>{
        timer=setTimeout(()=>{
          cancelled=true;controller.abort();reject(Error('Canopy timeout'));
        },timeoutMs);
      })]);
      guard();scene.add(group);state.status='loaded';
    }catch(e){
      rockMaterialOwner?.dispose();
      solid?.dispose();
      terrain95?.dispose();
      cancelled=true;controller.abort();group.clear();group.removeFromParent();free();
      if(state.status!=='disposed'){state.status='fallback';state.error=e.message;}
    }finally{clearTimeout(timer);revoke();}
    return state;
  })();
  return {group,state,ready,show,dispose,get terrain95(){return terrain95;},get ground96(){return ground96;}};
}
