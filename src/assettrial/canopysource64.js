import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export { GLTFLoader };

const fernBase='/forestasset63/fern_02/';
const fernFiles=['fern_02_1k.gltf','fern_02.bin',
  ...['arm','diff','nor_gl'].map(k=>`textures/fern_02_${k}_1k.jpg`)];

export function createCanopy64({scene,heightAt,canvas,timeoutMs=5000}) {
  const group=new THREE.Group();group.name='canopysource64';group.visible=false;
  const state={status:'loading',showing:false,triangles:0,placements:[],disposals:0,
    collision:'unchanged; passable, isolated source proof only',error:null};
  const resources=new Set(),urls=new Set(),controller=new AbortController();
  let cancelled=false,timer,finishCancellation;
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
  function show(on){if(state.status==='loaded')group.visible=state.showing=!!on;}
  function dispose(){
    if(state.status==='disposed')return;
    cancelled=true;controller.abort();clearTimeout(timer);
    finishCancellation();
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
        const place=(source,x,z,yaw,kind)=>{
          const tree=source.clone(true);tree.position.set(0,0,0);tree.updateMatrixWorld(true);
          const bounds=new THREE.Box3().setFromObject(tree),wrapper=new THREE.Group();
          wrapper.position.set(x,heightAt(x,z)-.02,z);wrapper.rotation.y=yaw;
          tree.position.y=-bounds.min.y;wrapper.add(tree);group.add(wrapper);
          tree.traverse(o=>{if(o.isMesh)state.triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});
          state.placements.push({kind,x,z,y:wrapper.position.y,yaw,height:bounds.max.y-bounds.min.y});
        };
        for(const [x,z,yaw] of [[24,584,.3],[18.8,580,2.1],[28.5,579,4.2]])
          place(canopy.scene.children[0],x,z,yaw,'author-fir-B-LOD1');
        // Overlapping native-scale fronds, not a grid of isolated tiny plants.
        for(let i=0;i<48;i++){
          const angle=i*2.399963,radius=.25+Math.sqrt(i/48)*2.1;
          place(fern.scene.children[i%fern.scene.children.length],
            24+Math.cos(angle)*radius,585.5+Math.sin(angle)*radius,i*1.7,'fern');
        }
      })();
      await Promise.race([work,cancellation,new Promise((_,reject)=>{
        timer=setTimeout(()=>{
          cancelled=true;controller.abort();reject(Error('Canopy timeout'));
        },timeoutMs);
      })]);
      guard();scene.add(group);state.status='loaded';
    }catch(e){
      cancelled=true;controller.abort();group.clear();group.removeFromParent();free();
      if(state.status!=='disposed'){state.status='fallback';state.error=e.message;}
    }finally{clearTimeout(timer);revoke();}
    return state;
  })();
  return {group,state,ready,show,dispose};
}
