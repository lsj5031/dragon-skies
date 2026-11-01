import { HIDE_NORMAL_CG } from '../dragon/cg-materials.js';

// Original shader facilities, no acquired texture or geometry mutation.
// Small irregular hide grain, not the previously rejected polished scale grid.
const grain = /* glsl */ `
  vec2 grainUv = LOOK_COORD;
  vec2 cell = floor(grainUv);
  vec2 local = fract(grainUv);
  float nearest = 10.0;
  float seed = 0.0;
  for (int gx = -1; gx <= 1; gx++) for (int gy = -1; gy <= 1; gy++) {
    vec2 neighbour = vec2(float(gx), float(gy));
    vec2 id = cell + neighbour;
    vec2 jitter = fract(sin(vec2(dot(id, vec2(127.1, 311.7)),
      dot(id, vec2(269.5, 183.3)))) * 43758.5453);
    vec2 delta = neighbour + 0.08 + jitter * 0.84 - local;
    float distance41 = dot(delta, delta);
    if (distance41 < nearest) { nearest = distance41; seed = jitter.x; }
  }
  float crown = exp(-nearest * (9.0 + seed * 9.0));
  float grainAA = 1.0 - smoothstep(0.35, 1.1, max(length(dFdx(grainUv)), length(dFdy(grainUv))));
  float pores = sin(grainUv.x * 8.0 + sin(grainUv.y * 3.0)) * sin(grainUv.y * 7.0);
  float hideHeight = (crown * 0.0011 + pores * 0.00014) * grainAA * LOOK_FADE;
  diffuseColor.rgb *= 1.0 - (0.075 * (1.0 - crown) + seed * 0.045) * grainAA * LOOK_FADE;
  roughnessFactor = clamp(roughnessFactor + (0.10 * (1.0 - crown) + seed * 0.06) * grainAA * LOOK_FADE, 0.58, 0.88);
`;

function candidate(original, key) {
  const m = original.clone();
  m.customProgramCacheKey = () => key + '-characterlook41-v2';
  const membrane = key.startsWith('dragon-cg-membrane');
  if (membrane) {
    m.roughness = 0.69;
    m.clearcoat = 0;
    m.sheen = 0.18;
    m.emissiveIntensity = 0;
  }
  m.onBeforeCompile = shader => {
    original.onBeforeCompile.call(original, shader);
    if (membrane) {
      shader.fragmentShader = shader.fragmentShader
        .replace('vVeinMask * 0.0024 + fiber * 0.0007', 'vVeinMask * 0.00085 + fiber * 0.00025')
        .replace('0.72, vVeinMask', '0.94, vVeinMask')
        .replace('0.24, 0.92', '0.64, 0.92')
        .replace('#include <roughnessmap_fragment>', /* glsl */ `
        #include <roughnessmap_fragment>
        float thickness41 = clamp(0.30 + 0.42 * (1.0 - vMemUv.y)
          + 0.16 * sin(vMemUv.x * 17.0 + sin(vMemUv.y * 13.0))
          + 0.10 * sin(vMemUv.y * 31.0 - vMemUv.x * 9.0) + vVeinMask * 0.24, 0.18, 0.96);
        diffuseColor.rgb *= mix(vec3(0.91, 0.74, 0.53), vec3(0.51, 0.27, 0.13), thickness41);
      `);
      // Replace the old constant front/back glow, not add another glow layer.
      const start = shader.fragmentShader.indexOf('#include <emissivemap_fragment>');
      const end = shader.fragmentShader.indexOf('#include <lights_physical_fragment>', start);
      if (start < 0 || end < 0) throw Error('characterlook41 membrane shader boundary changed');
      const root = key.endsWith('true') ? 'smoothstep(0.04, 0.22, vMemUv.y)' : '1.0';
      shader.fragmentShader = shader.fragmentShader.slice(0, start) + /* glsl */ `
        #include <emissivemap_fragment>
        vec3 sun41 = normalize(mat3(viewMatrix) * uSunDir);
        float back41 = max(0.0, -dot(sun41, normalize(vViewPosition)));
        float facing41 = abs(dot(normal, sun41));
        float transmit41 = exp(-3.6 * thickness41) * (1.0 - 0.55 * vVeinMask);
        totalEmissiveRadiance = vec3(0.95, 0.35, 0.09) * back41 * facing41 * transmit41 * 0.62 * ${root};
      ` + shader.fragmentShader.slice(end);
    } else {
      const head = key.startsWith('dragon-cg-head');
      const coord = head ? 'vHeadPos.xz * 68.0 + vec2(vHeadPos.y * 23.0, 0.0)' :
        'vec2(vSkin.x * 70.0, vBodyUv.y * 94.0)';
      const fade = head ? 'smoothstep(-0.02, 0.08, vHeadPos.z)' :
        '(1.0 - smoothstep(0.93, 0.995, vBodyUv.x))';
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' +
          grain.replaceAll('LOOK_COORD', coord).replaceAll('LOOK_FADE', fade))
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + HIDE_NORMAL_CG);
    }
  };
  return m;
}

export function installCharacterLook(group, canvas) {
  const bindings = [], originals = new Map();
  group.traverse(o => {
    if (!o.isMesh || !o.material || Array.isArray(o.material)) return;
    const key = o.material.customProgramCacheKey();
    if (!/^dragon-cg-(skin-v|head-skin|membrane)/.test(key)) return;
    bindings.push({ mesh: o, original: o.material });
    originals.set(o.material, key);
  });
  const owned = new Map();
  const state = { enabled: false, requested: false, lost: false, disposed: false,
    bindings: bindings.length, originals: originals.size, created: 0, released: 0 };
  function release() {
    for (const b of bindings) b.mesh.material = b.original;
    for (const m of owned.values()) { m.dispose(); state.released++; }
    owned.clear(); state.enabled = false;
  }
  function apply() {
    if (!state.requested || state.lost || state.disposed || state.enabled) return;
    try {
      for (const [m, key] of originals) { owned.set(m, candidate(m, key)); state.created++; }
      for (const b of bindings) b.mesh.material = owned.get(b.original);
      state.enabled = true;
    } catch (error) { release(); throw error; }
  }
  const lost = () => { state.lost = true; release(); };
  const restored = () => { state.lost = false; apply(); };
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', restored);
  return {
    state,
    setEnabled(value) {
      if (state.disposed) return;
      state.requested = Boolean(value);
      if (state.requested) apply(); else release();
    },
    dispose() {
      if (state.disposed) return;
      state.requested = false; release(); state.disposed = true;
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
    },
  };
}
