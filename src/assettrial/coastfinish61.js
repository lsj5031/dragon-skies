// A local optical transition, not another ground apron or edited scan. The
// ocean and exposed sand sample the same licensed native bed at the same scale.
export function createShoreTransition61(ocean, sandUniforms) {
  const original=ocean.mesh.material, material=original.clone();
  material.name='coastfinish61 native sand shallows';
  // Ocean.update and its first-render ground binding retain these live records.
  material.uniforms={...original.uniforms,uShoreSand:sandUniforms.uSandDiffuse};
  material.vertexShader=`
    uniform sampler2D uGround;
    uniform vec4 uGroundBounds;
    uniform float uGroundSize, uHasGround;
  `+original.vertexShader.replace(
    'vec3 pos = wp.xyz;',
    `
    vec2 bedUv = clamp((wp.xz - uGroundBounds.xy) /
      max(uGroundBounds.zw, vec2(1.0)), 0.0, 1.0);
    vec2 bedRG = texture2D(uGround, (bedUv * (uGroundSize - 1.0) + 0.5)
      / uGroundSize).rg;
    float bedY = dot(bedRG, vec2(65280.0, 255.0)) / 65535.0 * 320.0 - 32.0;
    float localShore = 1.0 - smoothstep(55.0, 90.0,
      distance(wp.xz, vec2(-395.0, 455.0)));
    float shoal = mix(1.0, smoothstep(0.0, 7.0, max(0.0, -bedY)),
      localShore * uHasGround);
    h *= shoal;
    grad *= shoal;
    vec3 pos = wp.xyz;`);
  material.fragmentShader='uniform sampler2D uShoreSand;\n'+original.fragmentShader.replace(
    '// ---- haze into the horizon',
    `
    float bedMask = (1.0 - smoothstep(55.0, 90.0,
      distance(vWorld.xz, vec2(-395.0, 455.0)))) * inMap;
    vec3 bed = texture2D(uShoreSand, vec2(vWorld.x, -vWorld.z) / 1.5).rgb;
    // Wet sand loses diffuse return. Water absorption then removes the bed
    // continuously with actual heightfield depth, not painted distance bands.
    vec3 transmission = exp(-depth * vec3(0.45, 0.22, 0.16));
    vec3 wetBed = bed * 0.58;
    col = mix(col, wetBed * transmission + col * (1.0 - transmission),
      bedMask * (1.0 - fres));
    // ---- haze into the horizon`);
  let disposed=false;
  const state={status:'loaded',enabled:false,disposals:0,ownedMaterials:1,borrowedTextures:1,
    asset:'Rob Tuytel Sand 01, CC0-1.0',tileMeters:1.5};
  function show(on){
    if(disposed)return;
    state.enabled=!!on;ocean.mesh.material=on?material:original;
  }
  function dispose(){
    if(disposed)return;
    show(false);disposed=true;material.dispose();state.status='disposed';state.disposals++;
  }
  return {state,material,show,dispose};
}
