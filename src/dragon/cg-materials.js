import * as THREE from 'three';
import { PAL } from '../palette.js';
import { mulberry } from './util.js';

const C = (h) => new THREE.Color(h);

/**
 * Screen-space height gradient projected onto the surface tangent plane,
 * plus optional clearcoat normal coupling so physical clearcoat highlights
 * track 3D scale crowns, osteoderm keels, and keratin flutes.
 */
export const HIDE_NORMAL_CG = /* glsl */ `
  vec3 dpdx = dFdx(-vViewPosition), dpdy = dFdy(-vViewPosition);
  vec3 r1 = cross(dpdy, normal), r2 = cross(normal, dpdx);
  float det = dot(dpdx, r1);
  normal = normalize(abs(det) * normal - sign(det) *
    (dFdx(hideHeight) * r1 + dFdy(hideHeight) * r2));
`;

export const CLEARCOAT_NORMAL_COUPLE = /* glsl */ `
#ifdef USE_CLEARCOAT
  clearcoatNormal = normalize(mix(clearcoatNormal, normal, 0.86));
#endif
`;

let _cgIrisTex = null;

/**
 * High-definition 512x512 CG reptilian iris texture.
 * Deterministic (seeded via mulberry) so glTF exports are byte-identical.
 * Combines a deep scleral limbus, dual-layer radial collagen stroma fibers,
 * dark iris crypts (lacunae), a bright golden scalloped collarette ring,
 * internal lower-dome corneal caustic glow, and a sharp vertical slit pupil.
 */
export function cgIrisTexture() {
  if (_cgIrisTex) return _cgIrisTex;
  if (typeof document === 'undefined') return null;
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  const R = S * 0.5;
  const rnd = mulberry(9173);

  x.translate(R, R);

  // 1. Base stroma gradient: molten gold at collarette -> fiery amber -> rich burnt umber at limbus
  const base = x.createRadialGradient(0, 0, R * 0.04, 0, 0, R);
  base.addColorStop(0.00, '#fff4a8');
  base.addColorStop(0.22, '#ffd84d');
  base.addColorStop(0.42, '#f6a81e');
  base.addColorStop(0.66, '#d9720e');
  base.addColorStop(0.84, '#8f3d06');
  base.addColorStop(0.95, '#3b1503');
  base.addColorStop(1.00, '#140601');
  x.fillStyle = base;
  x.beginPath();
  x.arc(0, 0, R, 0, Math.PI * 2);
  x.fill();

  // 2. Lower-quadrant optical corneal caustic (light refracting through upper dome onto lower iris)
  const caustic = x.createRadialGradient(R * 0.08, R * 0.24, R * 0.02, R * 0.06, R * 0.22, R * 0.52);
  caustic.addColorStop(0.0, 'rgba(255, 240, 150, 0.34)');
  caustic.addColorStop(0.5, 'rgba(255, 190, 60, 0.16)');
  caustic.addColorStop(1.0, 'rgba(255, 140, 20, 0.0)');
  x.fillStyle = caustic;
  x.beginPath();
  x.arc(0, 0, R * 0.92, 0, Math.PI * 2);
  x.fill();

  // 3. Deep iris crypts (dark collagen lacunae) for biological depth
  for (let i = 0; i < 72; i++) {
    const a = rnd() * Math.PI * 2;
    const rMid = R * (0.34 + 0.46 * rnd());
    const len = R * (0.08 + 0.14 * rnd());
    const wid = R * (0.012 + 0.022 * rnd());
    x.save();
    x.rotate(a);
    x.fillStyle = `rgba(42, 14, 2, ${0.22 + 0.28 * rnd()})`;
    x.beginPath();
    x.ellipse(rMid, 0, len, wid, 0, 0, Math.PI * 2);
    x.fill();
    x.restore();
  }

  // 4. Primary & secondary radial stroma fibers with slight organic wave
  x.lineCap = 'round';
  for (let i = 0; i < 420; i++) {
    const a = rnd() * Math.PI * 2;
    const inner = R * (0.14 + 0.22 * rnd());
    const outer = R * (0.78 + 0.19 * rnd());
    const midR = 0.5 * (inner + outer);
    const wave = (rnd() - 0.5) * 0.08;
    const isBright = rnd() < 0.54;
    x.strokeStyle = isBright
      ? `rgba(255, 234, 142, ${0.12 + 0.22 * rnd()})`
      : `rgba(115, 46, 4, ${0.12 + 0.22 * rnd()})`;
    x.lineWidth = 0.8 + 2.2 * rnd();
    x.beginPath();
    x.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    x.quadraticCurveTo(
      Math.cos(a + wave) * midR,
      Math.sin(a + wave) * midR,
      Math.cos(a) * outer,
      Math.sin(a) * outer
    );
    x.stroke();
  }

  // 5. Golden scalloped collarette ring encircling the pupil zone
  x.strokeStyle = 'rgba(255, 238, 148, 0.42)';
  x.lineWidth = R * 0.022;
  x.beginPath();
  const colSegs = 64;
  for (let i = 0; i <= colSegs; i++) {
    const t = (i / colSegs) * Math.PI * 2;
    const rr = R * (0.33 + 0.028 * Math.sin(t * 16.0) + 0.015 * Math.cos(t * 9.0));
    const px = Math.cos(t) * rr * 0.82;
    const py = Math.sin(t) * rr * 1.06;
    if (i === 0) x.moveTo(px, py);
    else x.lineTo(px, py);
  }
  x.stroke();

  // 6. Outer scleral limbus: dark shadow ring + vascularized scleral border
  const limbus = x.createRadialGradient(0, 0, R * 0.78, 0, 0, R);
  limbus.addColorStop(0.0, 'rgba(30, 10, 2, 0.0)');
  limbus.addColorStop(0.72, 'rgba(28, 9, 2, 0.55)');
  limbus.addColorStop(0.92, 'rgba(16, 5, 1, 0.92)');
  limbus.addColorStop(1.0, 'rgba(8, 2, 0, 0.98)');
  x.fillStyle = limbus;
  x.beginPath();
  x.arc(0, 0, R, 0, Math.PI * 2);
  x.fill();

  // 7. Luminous golden sphincter ring bordering the vertical slit pupil
  const pw = R * 0.130;
  const ph = R * 0.74;
  const pupGlow = x.createRadialGradient(0, 0, pw * 0.4, 0, 0, ph * 0.95);
  pupGlow.addColorStop(0.0, 'rgba(255, 232, 120, 0.55)');
  pupGlow.addColorStop(0.45, 'rgba(255, 186, 42, 0.25)');
  pupGlow.addColorStop(1.0, 'rgba(255, 160, 20, 0.0)');
  x.save();
  x.scale(0.38, 1.0);
  x.fillStyle = pupGlow;
  x.beginPath();
  x.arc(0, 0, ph * 0.92, 0, Math.PI * 2);
  x.fill();
  x.restore();

  // 8. Sharp vertical reptilian slit pupil with pointed dorsal/ventral anchor tips
  for (let i = 3; i >= 0; i--) {
    const expandW = pw * (1 + i * 0.26);
    const expandH = ph * (1 + i * 0.04);
    x.fillStyle = i === 0 ? '#050201' : `rgba(12, 4, 1, ${0.38 - i * 0.08})`;
    x.beginPath();
    x.moveTo(0, -expandH);
    x.quadraticCurveTo(expandW * 1.18, 0, 0, expandH);
    x.quadraticCurveTo(-expandW * 1.18, 0, 0, -expandH);
    x.closePath();
    x.fill();
  }

  // Crisp inner golden iris edge right against the slit pupil
  x.strokeStyle = 'rgba(255, 224, 108, 0.62)';
  x.lineWidth = R * 0.018;
  x.beginPath();
  x.moveTo(0, -ph * 0.98);
  x.quadraticCurveTo(pw * 1.32, 0, 0, ph * 0.98);
  x.quadraticCurveTo(-pw * 1.32, 0, 0, -ph * 0.98);
  x.closePath();
  x.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  _cgIrisTex = tex;
  return tex;
}

/**
 * Dual-layer CG Eye Material:
 * - Smooth outer corneal clearcoat (`clearcoat: 1.0`, `clearcoatRoughness: 0.03`, `ior: 1.50`)
 * - Procedural 3D radial iris stroma & collarette normal relief on the underlying `normal`
 * - Internal caustic & subsurface amber iris glow
 */
export function createCgEyeMaterial(iTex = cgIrisTexture()) {
  const m = new THREE.MeshPhysicalMaterial({
    map: iTex,
    roughness: 0.24,
    metalness: 0.0,
    clearcoat: 0.62,
    clearcoatRoughness: 0.10,
    ior: 1.50,
    reflectivity: 0.98,
    specularIntensity: 1.0,
    specularColor: C('#fffdf6'),
    emissive: C('#6b3808'),
    emissiveMap: iTex,
    emissiveIntensity: 0.26,
  });
  m.customProgramCacheKey = () => 'dragon-cg-eye-v2';
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec2 vEyeUv;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n  vEyeUv = uv;'
    );
    shader.fragmentShader = 'float hideHeight = 0.0;\nvarying vec2 vEyeUv;\n' + shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        {
          vec2 p = (vEyeUv - 0.5) * 2.0;
          float r = length(p);
          float ang = atan(p.y, p.x);
          float pupilMask = smoothstep(0.14, 0.28, abs(p.x) + 0.18 * p.y * p.y);
          float limbusMask = 1.0 - smoothstep(0.78, 0.98, r);
          float stromaMask = pupilMask * limbusMask;
          float fibers = sin(ang * 34.0 + sin(r * 12.0) * 1.2) * 0.65
                       + cos(ang * 56.0 - r * 16.0) * 0.35;
          float collarette = exp(-pow((r - 0.34) / 0.09, 2.0));
          hideHeight = (fibers * 0.0016 + collarette * 0.0024) * stromaMask;
          // Gentle warm internal iris refraction on the mid-stroma and collarette
          diffuseColor.rgb *= 1.0 + (0.10 * collarette + 0.05 * max(0.0, fibers)) * stromaMask;
        }`
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\n' + HIDE_NORMAL_CG
        // Note: clearcoatNormal is intentionally NOT coupled to normal here so the
        // outer cornea remains a glass-smooth spherical dome over the 3D iris stroma.
      );
  };
  return m;
}

/**
 * Palpebral Eyelid Rim Material:
 * - Sculpted marginal scale beads along the upper and lower ciliary rims
 * - Wet tear-line sheen and physical clearcoat along the inner lid margin
 */
export function createCgLidMaterial() {
  const m = new THREE.MeshPhysicalMaterial({
    color: C('#3d2013'),
    roughness: 0.42,
    metalness: 0.0,
    clearcoat: 0.54,
    clearcoatRoughness: 0.20,
    ior: 1.48,
    sheen: 0.38,
    sheenColor: C('#c97642'),
    sheenRoughness: 0.40,
  });
  m.customProgramCacheKey = () => 'dragon-cg-lid-v1';
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 vLidPos;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n  vLidPos = position;'
    );
    shader.fragmentShader = 'float hideHeight = 0.0;\nfloat hideRoughnessMod = 1.0;\nvarying vec3 vLidPos;\n' + shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        {
          // Palpebral marginal scale tubercles along the ciliary arch
          float u = vLidPos.z * 210.0 + vLidPos.y * 95.0;
          float v = vLidPos.x * 240.0;
          float bead = 0.5 + 0.5 * cos(u) * cos(v * 0.6);
          float sulcus = smoothstep(0.35, 0.05, bead);
          hideHeight = (bead - 0.45 * sulcus) * 0.0026;
          diffuseColor.rgb *= mix(0.72, 1.16, bead);
          hideRoughnessMod = mix(0.68, 1.35, sulcus);
        }`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\n  roughnessFactor = clamp(roughnessFactor * hideRoughnessMod, 0.14, 0.94);'
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\n' + HIDE_NORMAL_CG
      )
      .replace(
        '#include <clearcoat_normal_fragment_maps>',
        '#include <clearcoat_normal_fragment_maps>\n' + CLEARCOAT_NORMAL_COUPLE
      );
  };
  return m;
}

/**
 * Sculptural CG Body Hide & Ventral Scute Material:
 * - Preserves exact neck seam continuity (`joinFade` -> 0 at `vBodyUv.x >= 0.995`)
 * - 3D keeled osteoderm scale relief on dorsum, flanks, and limbs
 * - Segmented overlapping ventral gastrostege scute plates with 3D relief on chest & belly
 * - Per-scale roughness modulation (glossy scale crowns vs. matte engraved crevices)
 * - Warm subdermal rim scattering and physical clearcoat coupling
 */
export function createCgSkinMaterial() {
  const m = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.56,
    metalness: 0.0,
    clearcoat: 0.30,
    clearcoatRoughness: 0.28,
    ior: 1.48,
    specularIntensity: 0.94,
    specularColor: C('#ffe8ce'),
    sheen: 0.42,
    sheenColor: C('#ff9a56'),
    sheenRoughness: 0.44,
  });
  m.customProgramCacheKey = () => 'dragon-cg-skin-v6';
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = 'attribute vec3 aSkin;\nvarying vec2 vBodyUv;\nvarying vec3 vSkin;\nvarying vec3 vSkinPos;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n  vBodyUv = uv;\n  vSkin = aSkin;\n  vSkinPos = position;'
    );
    shader.fragmentShader = 'float hideHeight = 0.0;\nfloat hideRoughnessMod = 1.0;\nvarying vec2 vBodyUv;\nvarying vec3 vSkin;\nvarying vec3 vSkinPos;\n' + shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        {
          vec3 sp = vSkinPos;
          float arc = vSkin.x;
          float turn = vSkin.y * 6.2831853;
          float rowLen = clamp(7.0 / max(vSkin.z, 0.030), 5.0, 34.0);

          float rowAngle = turn;
          float along = arc * rowLen + sin(rowAngle * 3.4) * 0.12;
          float around = rowAngle * 7.0 + mod(floor(along), 2.0) * 0.5;
          vec2 sc = floor(vec2(along, around));
          vec2 sf = vec2(fract(along), fract(around)) - 0.5;
          vec2 q = abs(sf) * vec2(1.0, 0.92);
          float sd = mix(length(q), max(q.x, q.y), 0.62);
          float rowAA = smoothstep(0.42, 0.92, max(fwidth(along), fwidth(around)));

          float seamRow = smoothstep(0.425, 0.50, abs(sf.x)) * (1.0 - rowAA);
          float seamCol = smoothstep(0.445, 0.50, abs(sf.y)) * (1.0 - rowAA);
          float crown = (1.0 - smoothstep(0.05, 0.46, sd)) * (1.0 - rowAA);
          // Central longitudinal osteoderm keel along each dorsal/lateral scale plate
          float keel = exp(-pow(sf.y * 5.2, 2.0)) * (1.0 - smoothstep(0.10, 0.42, abs(sf.x))) * (1.0 - rowAA);

          float joinFade = 1.0 - smoothstep(0.93, 0.995, vBodyUv.x);
          seamRow *= joinFade;
          seamCol *= joinFade;
          crown *= joinFade;
          keel *= joinFade;

          // ---- Ventral belly scutes with 3D imbricated plate relief
          float belly = 1.0 - smoothstep(0.10, 0.27, abs(vBodyUv.y - 0.5));
          float scutePhase = fract(arc * 17.0 + turn * 0.5);
          float plate = smoothstep(0.62, 0.36, abs(scutePhase - 0.5));
          float scuteGroove = smoothstep(0.38, 0.49, abs(scutePhase - 0.5)) * (1.0 - rowAA * 0.7);
          float sternalSeam = exp(-pow((vBodyUv.y - 0.5) * 42.0, 2.0)) * (1.0 - rowAA * 0.7);
          plate = mix(0.5, plate, 1.0 - rowAA * 0.7);

          // Combined 3D height field: keeled osteoderms on back/flanks + overlapping scutes on belly
          float scaleRelief = (crown * 0.0030 + keel * 0.0015 - (seamRow * 0.68 + seamCol * 0.38) * 0.0022);
          float scuteRelief = (plate * 0.0046 - scuteGroove * 0.0032 - sternalSeam * 0.0018) * joinFade;
          hideHeight = mix(scaleRelief, scuteRelief, belly * 0.78);

          // Warm crevice AO & specular crown lift
          float seamAO = clamp(seamRow * 0.38 + seamCol * 0.18, 0.0, 0.46);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.48, 0.24, 0.14), seamAO);
          diffuseColor.rgb *= 1.0 + crown * 0.055 + keel * 0.045;

          float sh = fract(sin(dot(sc, vec2(127.1, 311.7))) * 43758.5453);
          diffuseColor.rgb *= mix(1.0, 0.965 + sh * 0.07, (1.0 - rowAA) * joinFade);

          diffuseColor.rgb *= mix(1.0, 0.88 + 0.14 * plate - 0.08 * scuteGroove, belly * 0.75 * joinFade);

          // Spatially varying roughness: polished scale crowns/keels vs. matte interstitial seams
          float crownPolish = mix(1.0, 0.62 - 0.12 * keel, crown);
          float seamMatte = clamp(seamRow * 0.85 + seamCol * 0.55 + belly * scuteGroove * 0.75 * joinFade, 0.0, 1.0);
          hideRoughnessMod = mix(crownPolish, 1.62, seamMatte);

          // ---- Dark dorsolateral banding
          float dorsal = smoothstep(0.15, 0.44, abs(vBodyUv.y - 0.5));
          float neckEnd = smoothstep(0.93, 0.995, vBodyUv.x);
          dorsal *= 1.0 - neckEnd;
          float neckNow = smoothstep(0.56, 0.80, vBodyUv.x) * (1.0 - neckEnd);
          float wrap = mix(dorsal, 0.86, neckNow);
          float band = pow(max(0.0, sin(arc * 15.5 + 1.6)), 1.5);
          diffuseColor.rgb *= 1.0 - band * wrap * (0.20 + 0.10 * neckNow);
          float broad = pow(max(0.0, sin(arc * 4.7 + 1.1)), 1.35);
          diffuseColor.rgb *= 1.0 - broad * wrap * (0.08 + 0.05 * neckNow);

          // ---- Broad organic toning (fades cleanly to 0 at neck seam)
          float blotch = sin(arc * 19.0 + turn * 2.0) * sin(sp.y * 17.0 - arc * 7.0);
          diffuseColor.rgb *= 1.0 + blotch * 0.045 * joinFade;
        }`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\n  roughnessFactor = clamp(roughnessFactor * hideRoughnessMod, 0.18, 0.96);'
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\n' + HIDE_NORMAL_CG
      )
      .replace(
        '#include <clearcoat_normal_fragment_maps>',
        '#include <clearcoat_normal_fragment_maps>\n' + CLEARCOAT_NORMAL_COUPLE
      );
  };
  return m;
}

/**
 * Sculptural CG Cranial Scale Armor Material (`MAT.skinHead`):
 * - Fades smoothly to 0 at `hp.z <= -0.02` (`back = 1.0`) to preserve 100% neck seam continuity
 * - Multi-zone cranial scale plates (supraorbital/snout polygonal scutes, labial shields, cheek osteoderms)
 * - Deep 3D bevelled scale relief + central keel + per-plate roughness contrast
 */
export function createCgSkinHeadMaterial() {
  const m = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.56,
    metalness: 0.0,
    clearcoat: 0.30,
    clearcoatRoughness: 0.28,
    ior: 1.48,
    specularIntensity: 0.94,
    specularColor: C('#ffe8ce'),
    sheen: 0.42,
    sheenColor: C('#ff9a56'),
    sheenRoughness: 0.44,
  });
  m.customProgramCacheKey = () => 'dragon-cg-head-skin-v3';
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 vHeadPos;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n  vHeadPos = position;'
    );
    shader.fragmentShader = 'float hideHeight = 0.0;\nfloat hideRoughnessMod = 1.0;\nvarying vec3 vHeadPos;\n' + shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        {
          vec3 hp = vHeadPos;
          // Preserve exact smooth neck boundary at hp.z <= -0.02
          float back = 1.0 - smoothstep(-0.14, 0.02, hp.z);
          float mask = 1.0 - back;

          // Anatomical scale size zoning: broader armor plates on brow/snout roof,
          // finer pebbled osteoderms on cheek/temple
          float roofZone = smoothstep(0.08, 0.24, hp.y) * smoothstep(0.05, 0.35, hp.z);
          float freqZ = mix(54.0, 38.0, roofZone);
          float freqY = mix(62.0, 44.0, roofZone);

          float wob = sin(hp.z * 17.0 + hp.y * 8.0) * 0.30 + sin(hp.y * 27.0) * 0.18;
          float sx = hp.z * freqZ + wob;
          float sy = (hp.y * 0.95 + hp.x * 0.5) * freqY + mod(floor(sx), 2.0) * 0.5 + wob * 0.8;
          vec2 cell = floor(vec2(sx, sy));
          vec2 f = vec2(fract(sx), fract(sy)) - 0.5;
          // Polygonal bevelled cranial scute metric (blend of Euclidean and Chebyshev)
          vec2 q = abs(f) * vec2(1.0, 1.10);
          float d = mix(length(q), max(q.x, q.y), 0.48);

          float aa = fwidth(sx) + fwidth(sy);
          float fade = clamp(aa * 1.4 - 0.15, 0.0, 1.0);
          float scaleMask = (1.0 - fade) * mask;

          float seam = smoothstep(0.35, 0.49, d) * scaleMask;
          float plateCrown = (1.0 - smoothstep(0.06, 0.45, d)) * scaleMask;
          float plateKeel = exp(-pow(f.y * 5.0, 2.0)) * (1.0 - smoothstep(0.08, 0.38, abs(f.x))) * scaleMask;

          // Deep 3D cranial scale relief (vanishes to 0 at neck ring via scaleMask -> 0)
          hideHeight = (plateCrown * 0.0026 + plateKeel * 0.0014 - seam * 0.0022);

          // Warm dark sulci between cranial plates + specular crown lift
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.46, 0.22, 0.13), seam * 0.45);
          diffuseColor.rgb *= 1.0 + plateCrown * 0.075 + plateKeel * 0.045;

          float h = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
          diffuseColor.rgb *= mix(1.0, 0.92 + h * 0.16, mask);

          // Glossy scale crowns vs. matte sulci (fades to 1.0 at neck seam)
          hideRoughnessMod = mix(1.0 - 0.42 * plateCrown - 0.10 * plateKeel, 1.68, seam);

          float bl = sin(hp.z * 9.0 + hp.y * 13.0) * sin(hp.x * 17.0 - hp.z * 6.0);
          diffuseColor.rgb *= 1.0 + bl * 0.05 * mask;
        }`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\n  roughnessFactor = clamp(roughnessFactor * hideRoughnessMod, 0.16, 0.96);'
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\n' + HIDE_NORMAL_CG
      )
      .replace(
        '#include <clearcoat_normal_fragment_maps>',
        '#include <clearcoat_normal_fragment_maps>\n' + CLEARCOAT_NORMAL_COUPLE
      );
  };
  return m;
}

/**
 * Attach static parametric (ribF, spanV) UVs to a Membrane geometry so the
 * vascular wing shader has cloth-locked coordinates without touching parts.js.
 */
export function attachMembraneUv(mem) {
  if (!mem || !mem.geometry || mem.geometry.attributes.uv) return;
  const { totalCols, spans } = mem;
  const uv = new Float32Array(totalCols * spans * 2);
  for (let c = 0; c < totalCols; c++) {
    const u = totalCols > 1 ? c / (totalCols - 1) : 0;
    for (let k = 0; k < spans; k++) {
      const v = spans > 1 ? k / (spans - 1) : 0;
      const idx = (c * spans + k) * 2;
      uv[idx] = u;
      uv[idx + 1] = v;
    }
  }
  mem.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/**
 * Vascular Backlit Wing Membrane Material (`MAT.membrane`):
 * - Synthesizes branching arterial/venous patagium blood vessels and taut elastin/collagen fibers
 * - Perturbs surface normal (`HIDE_NORMAL_CG`) along raised veins and collagen ripples
 * - Directional solar subsurface scattering (`uSunDir`) with warm ruby-amber capillary glow
 */
export function createCgMembraneMaterial(sunUniform) {
  const m = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.54,
    metalness: 0.0,
    clearcoat: 0.22,
    clearcoatRoughness: 0.36,
    ior: 1.44,
    sheen: 0.46,
    sheenColor: C('#ffd8ab'),
    sheenRoughness: 0.46,
    side: THREE.DoubleSide,
    emissive: C('#fff1dc'),
    emissiveIntensity: 0.18,
  });
  m.customProgramCacheKey = () => 'dragon-cg-membrane-v2';
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSunDir = sunUniform;
    sh.vertexShader = 'varying vec2 vMemUv;\nvarying vec3 vMemPos;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n  vMemUv = uv;\n  vMemPos = position;'
    );
    sh.fragmentShader = 'uniform vec3 uSunDir;\nfloat hideHeight = 0.0;\nfloat hideRoughnessMod = 1.0;\nfloat vVeinMask = 0.0;\nfloat vVeinHalo = 0.0;\nvarying vec2 vMemUv;\nvarying vec3 vMemPos;\n' + sh.fragmentShader
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        {
          vec2 uvM = vMemUv;
          // Domain-warped vascular tree radiating across each wing membrane bay
          float warp1 = sin(uvM.x * 19.0 + uvM.y * 11.0) * 0.18
                      + cos(uvM.y * 27.0 - uvM.x * 14.0) * 0.10;
          float warp2 = sin(uvM.x * 43.0 - uvM.y * 31.0 + warp1 * 3.0) * 0.12;

          float mainBranch = abs(sin((uvM.x * 5.5 + uvM.y * 2.4 + warp1) * 3.14159));
          float subBranch  = abs(sin((uvM.y * 9.5 - uvM.x * 4.2 + warp2) * 3.14159));
          float capBranch  = abs(sin((uvM.x * 18.0 + uvM.y * 16.0 + warp1 * 2.2 + warp2) * 3.14159));

          float fadeEdge = smoothstep(0.02, 0.18, uvM.y) * (1.0 - 0.35 * smoothstep(0.85, 1.0, uvM.y));
          float v1 = (1.0 - smoothstep(0.015, 0.095, mainBranch)) * fadeEdge;
          float v2 = (1.0 - smoothstep(0.020, 0.110, subBranch)) * 0.65 * fadeEdge;
          float v3 = (1.0 - smoothstep(0.030, 0.140, capBranch)) * 0.35 * fadeEdge;

          vVeinMask = clamp(v1 + v2 + v3, 0.0, 1.0);
          vVeinHalo = clamp(
            (1.0 - smoothstep(0.02, 0.24, mainBranch)) * 0.7 +
            (1.0 - smoothstep(0.03, 0.22, subBranch)) * 0.45,
            0.0, 1.0
          ) * fadeEdge;

          // Spanwise taut collagen/elastin fiber striations
          float fiber = sin(uvM.x * 110.0 + sin(uvM.y * 24.0) * 1.8) * 0.5
                      + cos(uvM.y * 85.0 + uvM.x * 32.0) * 0.5;
          float fiberAA = 1.0 - smoothstep(0.35, 0.85, fwidth(uvM.x * 35.0));

          hideHeight = (vVeinMask * 0.0024 + fiber * 0.0007 * fiberAA);
          hideRoughnessMod = mix(1.0 + 0.12 * fiber * fiberAA, 0.72, vVeinMask);

          // Subtle warm crimson-rust vascular tint in reflected light
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.76, 0.38, 0.26), vVeinMask * 0.38);
          diffuseColor.rgb *= 1.0 + fiber * 0.028 * fiberAA;
        }`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\n  roughnessFactor = clamp(roughnessFactor * hideRoughnessMod, 0.24, 0.92);'
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\n' + HIDE_NORMAL_CG
      )
      .replace(
        '#include <clearcoat_normal_fragment_maps>',
        '#include <clearcoat_normal_fragment_maps>\n' + CLEARCOAT_NORMAL_COUPLE
      )
      .replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `#include <emissivemap_fragment>
        {
          vec3 sunView = mat3(viewMatrix) * uSunDir;
          float trans = max(0.0, -dot(sunView, normalize(vViewPosition)));
          // Warm golden-amber patagium translucency + ruby-orange subdermal capillary halo,
          // with thick vessel cores slightly attenuating direct transmission
          vec3 sheetGlow = vec3(1.02, 0.54, 0.23) * (1.0 - 0.32 * vVeinMask);
          vec3 veinScatter = vec3(0.96, 0.24, 0.07) * vVeinHalo * 0.55;
          totalEmissiveRadiance += (sheetGlow + veinScatter) * trans * 0.24;
        }
        totalEmissiveRadiance += gl_FrontFacing ? vec3(0.085, 0.062, 0.040) : vec3(0.130, 0.094, 0.058);
        {
          vec3 Vv = normalize(vViewPosition);
          float fres = pow(1.0 - abs(dot(normal, Vv)), 2.5);
          totalEmissiveRadiance += vec3(0.96, 0.60, 0.33) * fres * 0.18;
        }`
      );
  };
  return m;
}

/**
 * Webbed Ear Frill Material (`frillMat`):
 * - Translucent orange ear-fan membrane with cartilaginous ray relief and backlit glow
 */
export function createCgFrillMaterial(sunUniform) {
  const m = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.50,
    metalness: 0.0,
    clearcoat: 0.28,
    clearcoatRoughness: 0.32,
    ior: 1.46,
    sheen: 0.42,
    sheenColor: C('#ff9a56'),
    sheenRoughness: 0.44,
    side: THREE.DoubleSide,
  });
  m.customProgramCacheKey = () => 'dragon-cg-frill-v1';
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSunDir = sunUniform;
    sh.vertexShader = 'varying vec3 vFrillPos;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n  vFrillPos = position;'
    );
    sh.fragmentShader = 'uniform vec3 uSunDir;\nfloat hideHeight = 0.0;\nvarying vec3 vFrillPos;\n' + sh.fragmentShader
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        {
          float ripple = sin(vFrillPos.y * 160.0 + vFrillPos.z * 120.0) * 0.5
                       + cos(vFrillPos.z * 210.0 - vFrillPos.x * 90.0) * 0.5;
          hideHeight = ripple * 0.0012;
          diffuseColor.rgb *= 1.0 + ripple * 0.035;
        }`
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\n' + HIDE_NORMAL_CG
      )
      .replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `#include <emissivemap_fragment>
        {
          vec3 sunView = mat3(viewMatrix) * uSunDir;
          float trans = max(0.0, -dot(sunView, normalize(vViewPosition)));
          totalEmissiveRadiance += vec3(0.95, 0.42, 0.14) * trans * 0.18;
        }`
      );
  };
  return m;
}

/**
 * Wing Arm & Digit Bone Material (`MAT.bone`):
 * - Physical clearcoat + longitudinal scute/periosteal ridge micro-relief
 */
export function createCgBoneMaterial() {
  const m = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.38,
    metalness: 0.04,
    clearcoat: 0.38,
    clearcoatRoughness: 0.26,
    ior: 1.50,
    sheen: 0.28,
    sheenColor: C('#ffd2a6'),
    sheenRoughness: 0.42,
  });
  m.customProgramCacheKey = () => 'dragon-cg-bone-v1';
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec2 vBoneUv;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n  vBoneUv = uv;'
    );
    sh.fragmentShader = 'float hideHeight = 0.0;\nfloat hideRoughnessMod = 1.0;\nvarying vec2 vBoneUv;\n' + sh.fragmentShader
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        {
          // Scute plates wrapping the leading wing arm and digit phalanges
          float plateAlong = vBoneUv.x * 38.0;
          float plateAround = vBoneUv.y * 12.0 + mod(floor(plateAlong), 2.0) * 0.5;
          vec2 pf = fract(vec2(plateAlong, plateAround)) - 0.5;
          float aa = smoothstep(0.38, 0.88, max(fwidth(plateAlong), fwidth(plateAround)));
          float groove = smoothstep(0.38, 0.49, max(abs(pf.x), abs(pf.y))) * (1.0 - aa);
          float ridge = (1.0 - smoothstep(0.05, 0.44, length(pf))) * (1.0 - aa);
          hideHeight = (ridge * 0.0022 - groove * 0.0018);
          diffuseColor.rgb *= 1.0 + ridge * 0.045 - groove * 0.12;
          hideRoughnessMod = mix(0.76, 1.45, groove);
        }`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\n  roughnessFactor = clamp(roughnessFactor * hideRoughnessMod, 0.18, 0.90);'
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\n' + HIDE_NORMAL_CG
      )
      .replace(
        '#include <clearcoat_normal_fragment_maps>',
        '#include <clearcoat_normal_fragment_maps>\n' + CLEARCOAT_NORMAL_COUPLE
      );
  };
  return m;
}

/**
 * Fluted Keratin Horn Material (`MAT.keratin` & `MAT.horn`):
 * - Procedural transverse growth-ring annulations and longitudinal keratin fluting
 */
export function createCgKeratinMaterial({ vertexColors = true, color = null } = {}) {
  const opts = {
    vertexColors,
    roughness: 0.46,
    metalness: 0.02,
    clearcoat: 0.48,
    clearcoatRoughness: 0.22,
    ior: 1.54,
    specularIntensity: 0.92,
    specularColor: C('#ffebd6'),
  };
  if (color) opts.color = C(color);
  const m = new THREE.MeshPhysicalMaterial(opts);
  m.customProgramCacheKey = () => `dragon-cg-keratin-${vertexColors ? 'vc' : 'col'}-v1`;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec2 vHornUv;\nvarying vec3 vHornPos;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n  vHornUv = uv;\n  vHornPos = position;'
    );
    sh.fragmentShader = 'float hideHeight = 0.0;\nfloat hideRoughnessMod = 1.0;\nvarying vec2 vHornUv;\nvarying vec3 vHornPos;\n' + sh.fragmentShader
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        {
          // Growth-ring annulations + longitudinal keratin flutes
          float ringCoord = vHornUv.x * 28.0 + sin(vHornUv.y * 18.85) * 0.22;
          float ringWave = sin(ringCoord * 6.2831853);
          float fluteWave = cos(vHornUv.y * 14.0 * 6.2831853);
          float tipFade = 1.0 - smoothstep(0.72, 0.98, vHornUv.x);
          hideHeight = (ringWave * 0.0020 + fluteWave * 0.0012) * tipFade;
          diffuseColor.rgb *= 1.0 + (ringWave * 0.055 + fluteWave * 0.035) * tipFade;
          hideRoughnessMod = mix(0.74, 1.28, (0.5 - 0.5 * ringWave) * tipFade);
        }`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\n  roughnessFactor = clamp(roughnessFactor * hideRoughnessMod, 0.18, 0.92);'
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\n' + HIDE_NORMAL_CG
      )
      .replace(
        '#include <clearcoat_normal_fragment_maps>',
        '#include <clearcoat_normal_fragment_maps>\n' + CLEARCOAT_NORMAL_COUPLE
      );
  };
  return m;
}

/**
 * Dorsal Crest Blade Material (`MAT.crest`)
 */
export function createCgCrestMaterial() {
  return new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.78,
    metalness: 0.0,
    clearcoat: 0.16,
    clearcoatRoughness: 0.42,
    sheen: 0.30,
    sheenColor: C('#d88854'),
    sheenRoughness: 0.52,
  });
}

/**
 * Polished Keratin Talon / Claw Material (`MAT.claw`)
 */
export function createCgClawMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: C(PAL.dragon.claw),
    roughness: 0.24,
    metalness: 0.02,
    clearcoat: 0.78,
    clearcoatRoughness: 0.12,
    ior: 1.55,
  });
}

/**
 * Wet Enamel Predator Tooth Material (`toothMat`)
 * Preserves exact `color: C(PAL.dragon.tooth)` (#fbf3e2) and `opacity: 1` required by `headtest.mjs`.
 */
export function createCgToothMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: C(PAL.dragon.tooth),
    roughness: 0.16,
    metalness: 0.0,
    clearcoat: 0.88,
    clearcoatRoughness: 0.07,
    ior: 1.62,
  });
}

/**
 * Wet Oral Cavity & Tongue Mucosa Materials (`mouth`, `tongue`)
 */
export function createCgMouthMaterial() {
  return new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.68,
    metalness: 0.0,
    clearcoat: 0.78,
    clearcoatRoughness: 0.12,
    ior: 1.38,
    side: THREE.BackSide,
    emissive: C('#3d110e'),
    emissiveIntensity: 0.42,
  });
}

export function createCgTongueMaterial() {
  return new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.42,
    metalness: 0.0,
    clearcoat: 0.86,
    clearcoatRoughness: 0.08,
    ior: 1.39,
    sheen: 0.35,
    sheenColor: C('#ff8870'),
    sheenRoughness: 0.35,
  });
}
