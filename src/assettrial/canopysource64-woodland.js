import * as THREE from 'three';

// Inspection-only composition. Original geometry, lighting and collision stay owned
// by the game; only an explicitly shown trial borrows terrain/forest appearance.
export async function createWoodland67({terrain,forest,bytes,resources,urls,guard,state}) {
  const maps={};
  await Promise.all(['grass001','forest_floor'].map(async asset=>{
    maps[asset]=await Promise.all(['diff','nor_gl','arm'].map(async channel=>{
      const ext=asset==='grass001'&&channel==='arm'?'png':'jpg';
      const url=URL.createObjectURL(new Blob([await bytes(
        `/ground-trial/${asset}/${asset}_${channel}_1k.${ext}`)]));
      urls.add(url);
      const texture=await new THREE.TextureLoader().loadAsync(url);
      resources.add(texture);guard();
      texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
      if(channel==='diff')texture.colorSpace=THREE.SRGBColorSpace;
      return texture;
    }));
  }));
  guard();
  const original=terrain.material,material=original.clone();
  resources.add(material);material.name='woodland67-continuous-grass-litter';
  material.customProgramCacheKey=()=>original.customProgramCacheKey()+':woodland67-v1';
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
  };
  const hidden=[],matrix=new THREE.Matrix4();
  for(let i=0;i<forest.count;i++){
    forest.getMatrixAt(i,matrix);
    const e=matrix.elements;
    if(Math.hypot(e[12]-24,e[14]-584)<68)hidden.push([i,matrix.clone()]);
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
  return {show,dispose:()=>show(false)};
}
