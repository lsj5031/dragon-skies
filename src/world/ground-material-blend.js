import * as THREE from 'three';

// Dev-only adapter for the maintained terrain shader. No geometry/UV/groups change.
export function createGroundMaterialBlend(terrain, asset = 'forest_floor', bases = [[26, 588], [15, 584], [27, 576], [9, 575]]) {
  if (!['forest_floor', 'grass_path_2', 'grass001'].includes(asset)) throw new Error('Unknown ground trial asset');
  const original = terrain.material;
  const textures = new Set();
  const controller = new AbortController();
  let cancelReady, disposed = false, settled = false, material, timer, canvas;
  const cancellation = new Promise(resolve => { cancelReady = resolve; });
  const state = { status: 'loading', asset, tileMeters: asset === 'grass001' ? 1.4 : asset === 'grass_path_2' ? 1 : 2.1,
    bases, innerMeters: 4, outerMeters: 12 };
  const release = () => {
    for (const texture of textures) texture.dispose();
    textures.clear();
    if (material) { material.dispose(); material = null; }
  };
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    clearTimeout(timer);
    controller.abort();
    cancelReady(null);
    canvas?.removeEventListener('webglcontextlost', dispose);
    if (terrain.material === material) terrain.material = original;
    release();
    state.status = 'disposed';
    terrain.removeEventListener('removed', dispose);
  };
  terrain.addEventListener('removed', dispose);
  const loader = new THREE.TextureLoader();
  const load = async channel => {
    const extension = asset === 'grass001' && channel === 'arm' ? 'png' : 'jpg';
    const response = await fetch(`/ground-trial/${asset}/${asset}_${channel}_1k.${extension}`, { signal: controller.signal });
    if (!response.ok) throw new Error(`Ground material HTTP ${response.status}`);
    const url = URL.createObjectURL(await response.blob());
    try {
      const texture = await loader.loadAsync(url);
      if (disposed || settled) { texture.dispose(); return null; }
      textures.add(texture);
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.colorSpace = channel === 'diff' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      return texture;
    } finally { URL.revokeObjectURL(url); }
  };
  const timeout = new Promise(resolve => {
    timer = setTimeout(() => { controller.abort(); resolve(null); }, 5000);
  });
  const ready = Promise.race([
    Promise.allSettled(['diff', 'nor_gl', 'arm'].map(load)), timeout, cancellation,
  ]).then(results => {
    clearTimeout(timer);
    if (disposed) return state;
    settled = true;
    if (!results || results.some(r => r.status !== 'fulfilled' || !r.value)) {
      release();
      state.status = 'fallback';
      return state;
    }
    const [map, normalMap, arm] = results.map(r => r.value);
    material = original.clone();
    material.name = `CC0 ${asset} continuous terrain blend`;
    const uniforms = {
      uGroundDiffuse: { value: map }, uGroundNormal: { value: normalMap },
      uGroundArm: { value: arm },
      uGroundBases: { value: state.bases.map(([x, z]) => new THREE.Vector2(x, z)) },
      uGroundRadii: { value: new THREE.Vector2(state.innerMeters, state.outerMeters) },
      uGroundTile: { value: state.tileMeters },
    };
    material.userData.groundBlend = uniforms;
    material.customProgramCacheKey = () => `${original.customProgramCacheKey()}:${asset === 'grass001' ? 'grass001' : asset === 'forest_floor' ? 'forest-floor' : 'grass-path-2'}-world-blend-v1`;
    material.onBeforeCompile = (shader, renderer) => {
      // Release this optional trial while the old context still owns resources.
      // Context restoration renders the original terrain; an explicit reload
      // can opt into a fresh trial without stale GPU disposal callbacks.
      if (!canvas) {
        canvas = renderer.domElement;
        canvas.addEventListener('webglcontextlost', dispose);
      }
      original.onBeforeCompile.call(material, shader, renderer);
      Object.assign(shader.uniforms, uniforms);
      // Reuse the original terrain's world position and derivative tangent frame.
      shader.fragmentShader = /* glsl */ `
        uniform sampler2D uGroundDiffuse, uGroundNormal, uGroundArm;
        uniform vec2 uGroundBases[4], uGroundRadii;
        uniform float uGroundTile;
        float groundWeight;
        vec2 groundUv;
        vec3 groundArm;
      ` + shader.fragmentShader.replace(
        '#include <alphamap_fragment>',
        /* glsl */ `
        float groundDistance = 1e6;
        for (int i = 0; i < 4; i++) {
          groundDistance = min(groundDistance, distance(vWPos.xz, uGroundBases[i]));
        }
        groundWeight = 1.0 - smoothstep(uGroundRadii.x, uGroundRadii.y, groundDistance);
        groundUv = vec2(vWPos.x, -vWPos.z) / uGroundTile;
        groundArm = texture2D(uGroundArm, groundUv).rgb;
        vec3 groundDiffuse = texture2D(uGroundDiffuse, groundUv).rgb;
        // Author diffuse is not multiplied by terrain vertex colours or recoloured.
        if (groundWeight > 0.0) {
          diffuseColor.rgb = mix(diffuseColor.rgb, groundDiffuse, groundWeight);
        }
        #include <alphamap_fragment>`
      ).replace(
        '#include <metalnessmap_fragment>',
        /* glsl */ `if (groundWeight > 0.0) {
          roughnessFactor = mix(roughnessFactor, groundArm.g, groundWeight);
        }
        #include <metalnessmap_fragment>
        if (groundWeight > 0.0) {
          metalnessFactor = mix(metalnessFactor, groundArm.b, groundWeight);
        }`
      ).replace(
        '#include <clearcoat_normal_fragment_begin>',
        /* glsl */ `
        mat3 groundFrame = bankFrame(-vViewPosition, normal, groundUv);
        vec3 groundNormal = texture2D(uGroundNormal, groundUv).xyz * 2.0 - 1.0;
        if (groundWeight > 0.0) {
          normal = normalize(mix(normal, groundFrame * normalize(groundNormal), groundWeight));
        }
        #include <clearcoat_normal_fragment_begin>`
      ).replace(
        '#include <aomap_fragment>',
        /* glsl */ `#include <aomap_fragment>
        if (groundWeight > 0.0) {
          float groundAO = mix(1.0, groundArm.r, groundWeight);
          reflectedLight.indirectDiffuse *= groundAO;
          #if defined(USE_ENVMAP) && defined(STANDARD)
            reflectedLight.indirectSpecular *= computeSpecularOcclusion(
              saturate(dot(geometryNormal, geometryViewDir)), groundAO, material.roughness);
          #endif
        }`
      );
    };
    terrain.material = material;
    state.status = 'loaded';
    return state;
  });
  return { state, ready, dispose };
}
