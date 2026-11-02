// pine_twig in the original Blender scene adds a masked Translucent BSDF:
// baseColor * mask * .8, mixed with an empty closure at .5. glTF omits it.
// This is thin diffuse transmission, NOT glass or screen-space refraction.
export function applyNativePineTranslucency({material,mask}){
 if(material.name!=='pine_twig'||!material.map)throw Error('Expected authored pine twig material');
 const enabled={value:1},previous=material.onBeforeCompile;
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  shader.uniforms.nativePineMask={value:mask};shader.uniforms.nativePineEnabled=enabled;
  const declarations=`
uniform sampler2D nativePineMask;
uniform float nativePineEnabled;
vec3 nativePineBTDF;
`;
  const direct=`
void RE_Direct_NativePine(const in IncidentLight light, const in vec3 position,
 const in vec3 normal, const in vec3 viewDir, const in vec3 coatNormal,
 const in PhysicalMaterial material, inout ReflectedLight reflectedLight){
 RE_Direct_Physical(light,position,normal,viewDir,coatNormal,material,reflectedLight);
 reflectedLight.directDiffuse += light.color * saturate(dot(-normal,light.direction))
  * BRDF_Lambert(nativePineBTDF);
}
#undef RE_Direct
#define RE_Direct RE_Direct_NativePine
`;
  const indirect=`
vec3 nativePineIrradiance=getAmbientLightIrradiance(ambientLightColor);
#if defined(USE_LIGHT_PROBES)
 nativePineIrradiance+=getLightProbeIrradiance(lightProbe,-geometryNormal);
#endif
#if NUM_HEMI_LIGHTS > 0
 #pragma unroll_loop_start
 for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
  nativePineIrradiance+=getHemisphereLightIrradiance(hemisphereLights[i],-geometryNormal);
 }
 #pragma unroll_loop_end
#endif
#if defined(USE_ENVMAP) && defined(STANDARD) && defined(ENVMAP_TYPE_CUBE_UV)
 nativePineIrradiance+=getIBLIrradiance(-geometryNormal);
#endif
reflectedLight.indirectDiffuse+=nativePineIrradiance*BRDF_Lambert(nativePineBTDF);
`;
  for(const chunk of ['map_fragment','lights_physical_pars_fragment','lights_fragment_end'])
   if(!shader.fragmentShader.includes('#include <'+chunk+'>'))throw Error('Missing pine light transport chunk '+chunk);
  shader.fragmentShader=declarations+shader.fragmentShader
   .replace('#include <map_fragment>','#include <map_fragment>\nnativePineBTDF=diffuseColor.rgb*texture2D(nativePineMask,vMapUv).rgb*(.5*.8)*nativePineEnabled;')
   .replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+direct)
   .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+indirect);
 };
 material.customProgramCacheKey=()=> 'native-pine-source-translucent-v1';material.needsUpdate=true;
 return {setEnabled(on){enabled.value=on?1:0;},report:{material:'pine_twig',sourceWeight:.5*.8,maskColorSpace:mask.colorSpace,role:'missing source additive masked thin diffuse BTDF; no geometry, opacity, normal, PBR, light or exposure change',limits:'pine only; fir procedural color and translucency remain unported; not full Cycles fidelity'}};
}
