// Screen-space transmission has no image beyond the viewport. Sampling there
// repeats the edge texel into a stretched band. Fall back to the unbent surface
// sample, blending radiance (not UVs, which would fold/stretch the image again).
export function riverTransmissionPars(source){
 const helper=/* glsl */`
 vec4 riverTransmissionSample(vec2 uv, vec3 position, mat4 view, mat4 projection, float clipW, float roughness, float ior){
  vec4 surfaceClip=projection*view*vec4(position,1.0);
  vec2 surfaceUV=surfaceClip.xy/surfaceClip.w*.5+.5;
  vec2 border=vec2(12.0)/transmissionSamplerSize;
  vec2 low=smoothstep(vec2(0.0),border,uv);
  vec2 high=smoothstep(vec2(0.0),border,vec2(1.0)-uv);
  float confidence=low.x*low.y*high.x*high.y*step(0.0,clipW);
  vec4 straight=getTransmissionSample(surfaceUV,roughness,ior);
  vec4 bent=getTransmissionSample(uv,roughness,ior);
  return mix(straight,bent,confidence);
 }
 `;
 return source.replace('vec4 getIBLVolumeRefraction(',helper+'\nvec4 getIBLVolumeRefraction(')
  .replace('getTransmissionSample( refractionCoords, roughness, iors[ i ] )','riverTransmissionSample( refractionCoords, position, viewMatrix, projMatrix, ndcPos.w, roughness, iors[ i ] )')
  .replace('getTransmissionSample( refractionCoords, roughness, ior )','riverTransmissionSample( refractionCoords, position, viewMatrix, projMatrix, ndcPos.w, roughness, ior )');
}

// CPU equivalent for boundary regression checks, not a second rendering path.
export function refractionConfidence([u,v],width,height,clipW=1){
 const smooth=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
 return clipW<0?0:smooth(u*width/12)*smooth(v*height/12)*smooth((1-u)*width/12)*smooth((1-v)*height/12);
}
