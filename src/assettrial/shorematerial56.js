import * as THREE from 'three';
import { createCoastFamily55 } from './coastfamily55.js';

// Bounded version of ground-material-blend's existing world projection.
// Terrain has no UVs. Reuse its world position and derivative bankFrame,
// applying only native PBR channels, with no displacement or recolouring.
export function createSandMaterial56(terrain, renderer, native = {
  id:'sand_01', author:'Rob Tuytel', label:'Sand 01', root:'shorematerial56', tileMeters:1.5,
}) {
  const original = terrain.material, controller = new AbortController();
  const textures = new Set(), loader = new THREE.TextureLoader();
  let disposed = false, settled = false, material, timer, cancel;
  const state = { status:'loading', enabled:false, asset:native.id, tileMeters:native.tileMeters,
    center:[-395,455], innerMeters:55, outerMeters:90, disposals:0 };
  const cancellation = new Promise(resolve => { cancel = resolve; });
  const release = () => {
    for (const texture of textures) texture.dispose();
    textures.clear();
    material?.dispose(); material = null;
  };
  function show(on) {
    if (disposed || !material) return;
    state.enabled = !!on;
    terrain.material = on ? material : original;
  }
  function dispose() {
    if (disposed) return;
    show(false); disposed = true; settled = true;
    clearTimeout(timer); controller.abort(); cancel(null);
    terrain.removeEventListener('removed', dispose);
    renderer.domElement.removeEventListener('webglcontextlost', dispose);
    release(); state.status = 'disposed'; state.disposals++;
  }
  terrain.addEventListener('removed', dispose);
  renderer.domElement.addEventListener('webglcontextlost', dispose);
  async function load(channel) {
    const response = await fetch(`/${native.root}/${native.id}/${native.id}_${channel}_1k.jpg`,
      { signal:controller.signal });
    if (!response.ok) throw Error(`Sand PBR HTTP ${response.status}`);
    const url = URL.createObjectURL(await response.blob());
    try {
      const texture = await loader.loadAsync(url);
      if (disposed || settled) { texture.dispose(); return null; }
      textures.add(texture);
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      texture.colorSpace = channel === 'diff' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      return texture;
    } finally { URL.revokeObjectURL(url); }
  }
  const timeout = new Promise(resolve => {
    timer = setTimeout(() => { controller.abort(); resolve(null); }, 5000);
  });
  const ready = Promise.race([
    Promise.allSettled(['diff','nor_gl','arm'].map(load)), timeout, cancellation,
  ]).then(results => {
    clearTimeout(timer);
    if (disposed) return state;
    settled = true;
    if (!results || results.some(r => r.status !== 'fulfilled' || !r.value)) {
      controller.abort(); release(); state.status = 'fallback'; return state;
    }
    const [diffuse, normal, arm] = results.map(r => r.value);
    material = original.clone();
    material.name = `CC0 ${native.author} ${native.label}, DEV ${native.root}`;
    const uniforms = { uSandDiffuse:{value:diffuse}, uSandNormal:{value:normal},
      uSandArm:{value:arm} };
    material.userData.sand56 = uniforms;
    material.customProgramCacheKey = () => `${original.customProgramCacheKey()}:${native.id}-native-pbr56:${native.tileMeters}:${!!native.wetTransition}`;
    material.onBeforeCompile = (shader, context) => {
      original.onBeforeCompile.call(material, shader, context);
      Object.assign(shader.uniforms, uniforms);
      shader.fragmentShader = `
        uniform sampler2D uSandDiffuse, uSandNormal, uSandArm;
        float sandWeight;
        vec2 sandUv;
        vec3 sandArm;
      ` + shader.fragmentShader.replace('#include <alphamap_fragment>', `
        sandWeight = 1.0 - smoothstep(55.0, 90.0,
          distance(vWPos.xz, vec2(-395.0,455.0)));
        sandUv = vec2(vWPos.x, -vWPos.z) / ${native.tileMeters.toFixed(8)};
        sandArm = texture2D(uSandArm, sandUv).rgb;
        diffuseColor.rgb = mix(diffuseColor.rgb,
          texture2D(uSandDiffuse, sandUv).rgb, sandWeight);
        ${native.wetTransition ? `
        float sandWet = (1.0 - smoothstep(1.2, 6.5, vWPos.y)) * sandWeight;
        diffuseColor.rgb *= 1.0 - sandWet * 0.42;
        ` : ''}
        #include <alphamap_fragment>
      `).replace('#include <metalnessmap_fragment>', `
        roughnessFactor = mix(roughnessFactor, sandArm.g, sandWeight);
        ${native.wetTransition ? 'roughnessFactor = mix(roughnessFactor, 0.38, sandWet);' : ''}
        #include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor, sandArm.b, sandWeight);
      `).replace('#include <clearcoat_normal_fragment_begin>', `
        mat3 sandFrame = bankFrame(-vViewPosition, normal, sandUv);
        vec3 sandNormal = texture2D(uSandNormal, sandUv).xyz * 2.0 - 1.0;
        normal = normalize(mix(normal, sandFrame * normalize(sandNormal), sandWeight));
        #include <clearcoat_normal_fragment_begin>
      `).replace('#include <aomap_fragment>', `
        #include <aomap_fragment>
        float sandAO = mix(1.0, sandArm.r, sandWeight);
        reflectedLight.indirectDiffuse *= sandAO;
        #if defined(USE_ENVMAP) && defined(STANDARD)
          reflectedLight.indirectSpecular *= computeSpecularOcclusion(
            saturate(dot(geometryNormal, geometryViewDir)), sandAO, material.roughness);
        #endif
      `);
    };
    state.status = 'loaded'; show(!native.startHidden); return state;
  });
  return {state, ready, show, dispose, get material(){return material;}};
}

export function createShoreMaterial56(args) {
  const coast = createCoastFamily55(args);
  let sand, disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true; sand?.dispose(); coast.dispose();
    coast.group.removeEventListener('removed', dispose);
  };
  coast.group.addEventListener('removed', dispose);
  const ready = coast.ready.then(async () => {
    if (disposed || coast.state.status !== 'loaded') return coast.state;
    sand = createSandMaterial56(args.map.terrain, args.renderer, args.sandMaterial);
    return sand.ready;
  });
  return {coast, ready, dispose, get sand() { return sand; }};
}
