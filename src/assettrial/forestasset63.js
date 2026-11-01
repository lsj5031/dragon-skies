import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const pineBase='/src/world/assets/pine_sapling_small/';
const pineFiles=['pine_sapling_small_lod.gltf','pine_sapling_small_lod.bin',
  ...['bark_nor_gl','bark_diff','bark_arm','twig_nor_gl','twig_diff','twig_arm']
    .map(k=>`textures/pine_sapling_small_${k}_1k.jpg`)];
const fernBase='/forestasset63/fern_02/';
const fernFiles=['fern_02_1k.gltf','fern_02.bin',
  ...['arm','diff','nor_gl'].map(k=>`textures/fern_02_${k}_1k.jpg`)];
const firBase='/src/world/assets/fir_tree_01/';
const firFiles=['fir_tree_01_c_lod.gltf','fir_tree_01_c_lod.bin',
  ...['bark_nor_gl','bark_diff','bark_arm','twig_nor_gl','twig_diff','twig_arm']
    .map(k=>`textures/fir_tree_01_${k}_1k.jpg`)];

export function createForest63({scene,heightAt,canvas,timeoutMs=5000}) {
  const group=new THREE.Group();group.name='forestasset63';group.visible=false;
  const state={status:'loading',showing:false,triangles:0,placements:[],disposals:0,
    collision:'unchanged; passable, dev-only',error:null};
  const resources=new Set(), urls=new Set(), controller=new AbortController();
  let cancelled=false, timer;
  const release=root=>{
    root.traverse(o=>{
      if(o.geometry)resources.add(o.geometry);
      for(const m of [o.material].flat().filter(Boolean)){
        resources.add(m);for(const v of Object.values(m))if(v?.isTexture)resources.add(v);
      }
    });
  };
  const free=()=>{for(const r of resources)r.dispose();resources.clear();};
  const revoke=()=>{for(const u of urls)URL.revokeObjectURL(u);urls.clear();};
  function show(on){if(state.status!=='loaded')return;group.visible=state.showing=!!on;}
  function dispose(){
    if(state.status==='disposed')return;
    cancelled=true;controller.abort();clearTimeout(timer);
    group.visible=state.showing=false;group.removeFromParent();group.clear();
    free();revoke();state.status='disposed';state.disposals++;
    canvas?.removeEventListener('webglcontextlost',dispose);
  }
  canvas?.addEventListener('webglcontextlost',dispose);
  async function load(base,files){
    const buffers=await Promise.all(files.map(async name=>{
      const r=await fetch(base+name,{signal:controller.signal});
      if(!r.ok)throw Error(`Forest HTTP ${r.status}: ${name}`);
      return r.arrayBuffer();
    }));
    if(cancelled)throw Error('Forest cancelled');
    const json=JSON.parse(new TextDecoder().decode(buffers[0]));
    const mapping=new Map();
    files.slice(1).forEach((name,i)=>{
      const url=URL.createObjectURL(new Blob([buffers[i+1]],{
        type:name.endsWith('.bin')?'application/octet-stream':'image/jpeg'}));
      urls.add(url);mapping.set(name,url);
    });
    json.buffers.forEach(b=>{b.uri=mapping.get(b.uri);});
    json.images.forEach(i=>{i.uri=mapping.get(i.uri);});
    const {scene:root}=await new GLTFLoader().parseAsync(JSON.stringify(json),'');
    release(root);
    if(cancelled){free();throw Error('Forest late decode cancelled');}
    return root;
  }
  const ready=(async()=>{
    try{
      const work=(async()=>{
        const pine=await load(pineBase,pineFiles);
        const fir=await load(firBase,firFiles);
        const fern=await load(fernBase,fernFiles);
        async function coverage(root,path,materialName){
          const r=await fetch(path,{signal:controller.signal});
          if(!r.ok)throw Error('Forest alpha HTTP '+r.status);
          const url=URL.createObjectURL(await r.blob());urls.add(url);
          const alpha=await new THREE.TextureLoader().loadAsync(url);
          resources.add(alpha);
          if(cancelled){free();throw Error('Forest late alpha cancelled');}
          alpha.flipY=false;
          root.traverse(o=>{
            if(!o.isMesh||o.material.name!==materialName)return;
            o.material.alphaMap=alpha;o.material.alphaTest=.5;
            o.material.transparent=false;o.material.needsUpdate=true;
          });
        }
        await coverage(fern,fernBase+'textures/fern_02_alpha_1k.png','fern_02');
        await coverage(pine,'/forestasset63/pine_alpha/pine_sapling_small_twig_alpha_1k.png','pine_sapling_small_twig');
        await coverage(fir,'/forestasset63/fir_alpha/fir_tree_01_twig_alpha_1k.png','fir_tree_01_twig');
        const place=(source,x,z,yaw,kind)=>{
          const tree=source.clone(true);tree.position.set(0,0,0);tree.updateMatrixWorld(true);
          const bounds=new THREE.Box3().setFromObject(tree);
          const wrapper=new THREE.Group();
          wrapper.position.set(x,heightAt(x,z)-.02,z);wrapper.rotation.y=yaw;
          tree.position.y=-bounds.min.y;wrapper.add(tree);group.add(wrapper);
          tree.traverse(o=>{if(o.isMesh)state.triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});
          state.placements.push({kind,variant:source.name,x,z,y:wrapper.position.y,yaw,
            height:bounds.max.y-bounds.min.y});
        };
        const native=pine.children.find(o=>o.name==='pine_sapling_small_b');
        if(!native)throw Error('Missing authored pine b');
        place(fir.children[0],26,582,.3,'fir');place(native,18,590,2.1,'pine');
        for(let i=0;i<12;i++)place(fern.children[i%fern.children.length],
          17+(i%4)*2.8,586+Math.floor(i/4)*2.8,i*2.399,'fern');
        if(state.triangles>150000)throw Error('Forest triangle budget exceeded');
      })();
      await Promise.race([work,new Promise((_,reject)=>{
        timer=setTimeout(()=>{cancelled=true;controller.abort();reject(Error('Forest timeout'));},timeoutMs);
      })]);
      if(cancelled)return state;
      scene.add(group);state.status='loaded';
    }catch(e){
      cancelled=true;controller.abort();group.clear();group.removeFromParent();free();
      if(state.status!=='disposed'){state.status='fallback';state.error=e.message;}
    }finally{clearTimeout(timer);revoke();}
    return state;
  })();
  return {group,state,ready,show,dispose};
}
