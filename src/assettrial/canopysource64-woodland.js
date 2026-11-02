import * as THREE from 'three';
import {nativeCrownBounds,coarseCrownOverlaps} from './canopysource73-ownership.js';
import {PATCH74,selectPatch74,rootPatch74} from './canopysource74-patch.js';
import {createFloor75} from './canopysource75-floor.js';
import {createPockets76} from './canopysource76-pockets.js';
import {createFloor77} from './canopysource77-floor.js';
import {partitionNative78} from './canopysource78-cull.js';
import {createFloor79} from './canopysource79-floor.js';
import {createContact80} from './canopysource80-contact.js';
import {createRoots81} from './canopysource81-roots.js';
import {createGrove88} from './canopysource88-grove.js';
import {createTransition89} from './canopysource89-transition.js';
import {createBoundary90} from './canopysource90-boundary.js';

// Inspection-only composition. Original geometry, lighting and collision stay owned
// by the game; only an explicitly shown trial borrows terrain/forest appearance.
export async function createWoodland67({terrain,forest,bytes,resources,urls,guard,state,
  depth=false,source,nativeLOD=false,vista=false,compact=false,edge=false,ownership=false,patch=false,floor=false,pockets=false,variation=false,spatial=false,ground79=false,contact80=false,roots81=false,grove88=false,transition89=false,boundary90=false,fern,rocks,group,heightAt}) {
  const maps={};
  await Promise.all(['grass001','forest_floor',...(floor?['grass_path_2']:[])].map(async asset=>{
    maps[asset]=await Promise.all(['diff','nor_gl','arm'].map(async channel=>{
      const ext=asset==='grass001'&&channel==='arm'?'png':'jpg';
      const url=URL.createObjectURL(new Blob([await bytes(
        `/ground-trial/${asset}/${asset}_${channel}_1k.${ext}`)]));
      urls.add(url);
      const texture=await new THREE.TextureLoader().loadAsync(url);
      resources.add(texture);guard();
      texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
      if(floor)texture.anisotropy=8;
      if(channel==='diff')texture.colorSpace=THREE.SRGBColorSpace;
      return texture;
    }));
  }));
  guard();
  const original=terrain.material,material=original.clone();
  resources.add(material);material.name='woodland67-continuous-grass-litter';
  material.customProgramCacheKey=()=>original.customProgramCacheKey()+':woodland67-v1:'+depth+':floor75:'+floor;
  material.onBeforeCompile=(shader,renderer)=>{
    original.onBeforeCompile.call(material,shader,renderer);
    for(const [prefix,asset] of [['grass','grass001'],['litter','forest_floor']])
      ['Diffuse','Normal','Arm'].forEach((channel,i)=>{
        shader.uniforms[prefix+channel]={value:maps[asset][i]};
      });
    shader.fragmentShader=`
      uniform sampler2D grassDiffuse,grassNormal,grassArm,litterDiffuse,litterNormal,litterArm;
      float woodlandCoverage,woodlandLitter;
      vec2 grassUv,litterUv;
      vec3 woodlandArm;
    `+shader.fragmentShader.replace('#include <alphamap_fragment>',`
      #include <alphamap_fragment>
      vec2 clearing=vWPos.xz-vec2(24.,584.);
      woodlandCoverage=1.-smoothstep(.72,1.,length(clearing/vec2(68.,78.)));
      // Linked root beds, not a circular brown island. A grassy approach runs
      // through the opening; litter continues into the background tree line.
      float bed=min(distance(vWPos.xz,vec2(18.8,580.)),
        min(distance(vWPos.xz,vec2(28.5,579.)),distance(vWPos.xz,vec2(24.,584.))));
      float backBed=length((vWPos.xz-vec2(23.,563.))/vec2(28.,16.));
      float opening=smoothstep(2.,5.,abs(clearing.x+sin(clearing.y*.13)*2.));
      woodlandLitter=max(1.-smoothstep(2.,8.,bed),1.-smoothstep(.35,1.,backBed));
      woodlandLitter*=mix(1.,opening,smoothstep(-1.,10.,clearing.y));
      grassUv=vec2(vWPos.x,-vWPos.z)/1.4;
      litterUv=vec2(vWPos.x,-vWPos.z)/2.1;
      woodlandArm=mix(texture2D(grassArm,grassUv).rgb,
        texture2D(litterArm,litterUv).rgb,woodlandLitter);
      vec3 woodlandDiffuse=mix(texture2D(grassDiffuse,grassUv).rgb,
        texture2D(litterDiffuse,litterUv).rgb,woodlandLitter);
      diffuseColor.rgb=mix(diffuseColor.rgb,woodlandDiffuse,woodlandCoverage);
    `).replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,woodlandArm.g,woodlandCoverage);
      metalnessFactor=mix(metalnessFactor,woodlandArm.b,woodlandCoverage);
    `).replace('#include <clearcoat_normal_fragment_begin>',`
      vec3 grassN=normalize(texture2D(grassNormal,grassUv).xyz*2.-1.);
      vec3 litterN=normalize(texture2D(litterNormal,litterUv).xyz*2.-1.);
      vec3 woodlandN=normalize(mix(bankFrame(-vViewPosition,normal,grassUv)*grassN,
        bankFrame(-vViewPosition,normal,litterUv)*litterN,woodlandLitter));
      normal=normalize(mix(normal,woodlandN,woodlandCoverage));
      #include <clearcoat_normal_fragment_begin>
    `).replace('#include <aomap_fragment>',`
      #include <aomap_fragment>
      reflectedLight.indirectDiffuse*=mix(1.,woodlandArm.r,woodlandCoverage);
    `);
    if(depth)shader.fragmentShader=shader.fragmentShader
      .replace('vec2(68.,78.)','vec2(180.,210.)')
      .replace('smoothstep(.72,1.,length(clearing','smoothstep(.48,1.,length(clearing')
      .replace('smoothstep(2.,8.,bed)','smoothstep(1.,4.5,bed)')
      .replace('1.-smoothstep(.35,1.,backBed)','0.');
    // Remove the old isolated orange assignment before adding asset-backed beds.
    if(floor)shader.fragmentShader=shader.fragmentShader.replace(
      'woodlandLitter*=mix(1.,opening,smoothstep(-1.,10.,clearing.y));','woodlandLitter=0.;');
  };
  const hidden=[],matrix=new THREE.Matrix4();
  for(let i=0;i<forest.count;i++){
    forest.getMatrixAt(i,matrix);
    const e=matrix.elements;
    if(!patch&&Math.hypot(e[12]-24,e[14]-584)<68)hidden.push([i,matrix.clone()]);
  }
  if(depth){
    // Keep the original locations, not a new procedural forest. Each complete
    // source mesh shares its original geometry/material.74 uses its bounded
    // actor parcel; earlier choices retain their forty-tree budget.
    const candidates=[];
    for(let i=0;i<forest.count;i++){
      forest.getMatrixAt(i,matrix);
      const e=matrix.elements,d=Math.hypot(e[12]-24,e[14]-584);
      if(d>=68&&d<190&&e[14]<600)candidates.push({i,d,m:matrix.clone()});
    }
    candidates.sort((a,b)=>a.d-b.d);
    let selected=candidates.slice(0,40);
    if(vista){
      // Reuse forty complete native trees across the bounded view, rather than
      // spending them all on the nearest ring and leaving mint cones behind.
      const available=[];
      for(let i=0;i<forest.count;i++){
        forest.getMatrixAt(i,matrix);
        const e=matrix.elements;
        if(Math.hypot(e[12]-24,e[14]-584)>=68&&
          Math.hypot((e[12]-24)/180,(e[14]-440)/220)<1&&e[14]<600)
          available.push({i,m:matrix.clone()});
      }
      selected=[];
      for(let row=0;row<5;row++)for(let col=0;col<8;col++){
        const x=24+(col-3.5)*34+(row%2)*13,z=545-row*57;
        available.sort((a,b)=>{
          const distance=c=>Math.hypot(c.m.elements[12]-x,c.m.elements[14]-z);
          return distance(a)-distance(b)||a.i-b.i;
        });
        if(available.length)selected.push(available.shift());
      }
      if(selected.length!==40)throw Error('Woodland vista requires forty existing forest positions');
      const alreadyHidden=new Set(hidden.map(([i])=>i));
      for(const c of [...selected,...available])if(!alreadyHidden.has(c.i)){
        hidden.push([c.i,c.m]);alreadyHidden.add(c.i);
      }
      state.woodland70={backgroundTrees:40,indices:selected.map(c=>c.i),
        subtractedCoarseTrees:hidden.length,ellipse:{center:[24,440],radii:[180,220],maxZ:600},
        policy:'bounded procedural subtraction; forty reused native LOD2 trees at existing x/z/yaw; eight near LOD1 unchanged'};
    }
    if(compact&&!patch){
      // Forty crowns cover a small overlapping forest edge, not a huge ellipse.
      // Staggered clusters keep a grassy approach between the unchanged near firs.
      selected=[];
      for(let row=0;row<5;row++)for(let col=0;col<8;col++){
        // Remove ten right-side assignments before reusing those ten on the left.
        if(edge&&col>=6)continue;
        const x=8-row*5+(col-3.5)*6+Math.sin(col*2.3+row);
        const z=555-row*6.4-(col-3.5)*2.2+Math.sin(col*1.7+row);
        const m=new THREE.Matrix4().makeRotationY(row*1.9+col*2.4);
        m.setPosition(x,0,z);selected.push({m});
      }
      if(edge)for(const [x,z] of [[-47.712745666503906,557.2144775390625],
        [-53,554],[-41,559],[-46,549],[-35,552],[-52,562],
        [-40,566],[-29,557],[-34,565],[-45,566]]){
        const m=new THREE.Matrix4().makeRotationY(selected.length*2.4);
        m.setPosition(x,0,z);selected.push({m});
      }
      const alreadyHidden=new Set(hidden.map(([i])=>i));
      for(let i=0;i<forest.count;i++){
        forest.getMatrixAt(i,matrix);
        const e=matrix.elements;
        const covered=edge?selected.some(c=>Math.hypot(e[12]-c.m.elements[12],e[14]-c.m.elements[14])<6):
          Math.hypot((e[12]+2)/47,(e[14]-543)/36)<1;
        if(covered&&!alreadyHidden.has(i)){
          hidden.push([i,matrix.clone()]);alreadyHidden.add(i);
        }
      }
      state.woodland71={backgroundTrees:40,positions:selected.map(c=>[c.m.elements[12],c.m.elements[14]]),
        subtractedCoarseTrees:hidden.length,ellipse:{center:[-2,543],radii:[47,36]},
        policy:'forty unchanged native LOD2, overlapping bounded edge; original 68m near footprint; eight near LOD1 unchanged'};
      if(edge)state.woodland72={backgroundTrees:40,removedAssignments:10,leftEdgeTrees:10,
        replacedLeftInstance:741,positions:state.woodland71.positions,
        subtractedCoarseTrees:hidden.length,coverageRadius:6,
        policy:'thirty retained edge positions, ten reused left-edge trees; near footprint plus native-site coverage only'};
    }
    if(patch)selected=selectPatch74(forest);
    if(edge&&!patch&&selected.length!==40)throw Error('Native left edge requires exactly forty background trees');
    source.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(source);
    const meshes=[];source.traverse(o=>{if(o.isMesh)meshes.push(o);});
    if(patch){
      rootPatch74(selected,meshes,heightAt);
      for(const actor of selected)hidden.push([actor.i,actor.m]);
      state.woodland74={bounds:PATCH74,backgroundTrees:selected.length,indices:selected.map(c=>c.i),
        actors:selected.map(c=>({index:c.i,original:Array.from(c.m.elements),
          native:Array.from(c.placement.elements),ground:c.ground,rootY:c.rootY})),
        policy:'one complete native author LOD2 per original parcel actor; original XZ/full linear transform, exact source-vertex terrain root; no camera mask',
        source:'/woodlandlod69/fir_b_author_lod2.glb',subtractedCoarseTrees:selected.length};
    }
    let triangles=0;
    for(const mesh of meshes){
      const batch=new THREE.InstancedMesh(mesh.geometry,mesh.material,selected.length);
      batch.name=(nativeLOD?'woodland69':'woodland68')+'-shared-author-'+mesh.material.name;
      // InstancedMesh owns GPU instance attributes, not the shared source maps.
      resources.add(batch);
      for(let j=0;j<selected.length;j++){
        const e=selected[j].m.elements,x=e[12],z=e[14];
        const placement=patch?selected[j].placement.clone():new THREE.Matrix4().makeRotationY(Math.atan2(e[8],e[10]));
        if(!patch)placement.setPosition(x,heightAt(x,z)-.02-bounds.min.y,z);
        batch.setMatrixAt(j,placement.multiply(mesh.matrixWorld));
      }
      batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();
      group.add(batch);
      triangles+=selected.length*(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3;
    }
    if(!vista&&!compact)for(const c of selected)hidden.push([c.i,c.m]);
    state.triangles+=triangles;
    state.woodland68={backgroundTrees:selected.length,maxBackgroundTrees:patch?240:40,
      batches:meshes.length,extraTriangles:triangles,
      ...(compact&&!patch?{positions:state.woodland71.positions}:{indices:selected.map(c=>c.i)}),
      source:'unchanged complete author B LOD1, shared geometry/material/UV/alpha',
      coverageMeters:[360,420],transition:'86–180m x 101–210m elliptical grass feather; local root litter only'};
    if(nativeLOD){
      state.woodland69={...state.woodland68,source:'complete native author B LOD2; exact per-source geometry/UV/alpha gate',
        baselineExtraTriangles:selected.length*128464,
        savedTriangles:selected.length*128464-triangles,
        instanceMatrixBytes:meshes.length*selected.length*16*4,
        policy:patch?'fixed native LOD2 one-for-one world-parcel replacements; original scales; eight near LOD1 unchanged; no runtime switching':compact?'fixed native LOD2, compact overlapping edge; eight near LOD1 unchanged; no camera-distance switching':vista?'fixed middle/far native LOD2, forty existing-site vista placements; eight near LOD1 unchanged; no camera-distance switching':
          'fixed middle/far native LOD2, same 40 placements; eight near LOD1 unchanged; no camera-distance switching'};
      state.woodland68.source=state.woodland69.source;
    }
  }
  if(ownership){
    const bounds=nativeCrownBounds(group);
    const overlapping=coarseCrownOverlaps(forest,bounds,true);
    const alreadyHidden=new Set(hidden.map(([i])=>i)),added=[];
    for(const row of overlapping)if(!alreadyHidden.has(row.index)){
      hidden.push([row.index,row.matrix]);alreadyHidden.add(row.index);added.push(row.index);
    }
    state.woodland73={nativeCrowns:bounds.length,
      sourceCoverage:bounds.map(b=>[b.min.toArray(),b.max.toArray()]),
      overlapping:overlapping.map(({index,crowns})=>({index,crowns})),added,
      subtractedCoarseTrees:hidden.length,
      policy:'per-source crown world-XZ bounds; no expanded clearing, camera dependency or runtime switching',
      limits:'Conservative source bounds include alpha-card empty space, not opaque-pixel coverage; unrelated nonoverlapping actors unchanged'};
  }
  const zero=new THREE.Matrix4().makeScale(0,0,0);
  function show(on){
    if(on)terrain.material=material;
    else if(terrain.material===material)terrain.material=original;
    for(const [i,m] of hidden)forest.setMatrixAt(i,on?zero:m);
    forest.instanceMatrix.needsUpdate=true;
  }
  state.woodland67={materials:['Grass001 / ambientCG CC0','Forest Floor / eye-candy.xyz CC0'],
    tileMeters:[1.4,2.1],hiddenCoarseTrees:hidden.length,
    coverageMeters:[136,156],surface:'original terrain geometry and shader, no overlay or displacement',
    collision:'unchanged, source art remains passable'};
  if(ground79)createFloor79({terrain,maps,fern,rocks,group,resources,heightAt,state});
  else if(variation)createFloor77({terrain,maps,fern,rocks,group,resources,heightAt,state});
  else if(pockets)createPockets76({terrain,maps,fern,rocks,group,resources,heightAt,state});
  else if(floor)createFloor75({terrain,maps,fern,rocks,group,resources,heightAt,state});
  if(contact80)createContact80({terrain,rocks,group,resources,state});
  if(roots81)createRoots81({terrain,group,resources,state});
  if(spatial)partitionNative78({group,resources,state});
  let transition;
  if(transition89){
    transition=createTransition89({material,group,resources,state,maps});
    if(boundary90)createBoundary90({group,state,heightAt,rocks,...transition});
  }
  else if(grove88)createGrove88({terrain,material,group,resources,state,maps});
  return {show,dispose:()=>show(false),material,original,maps,transition};
}
