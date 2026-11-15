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

/**
 * Warm eye shading derived from the 1.0 head. Per independent
 * review 0938 the CG stroma/clearcoat stack produced a bright radial burst
 * and reflections that obscured the dark slit pupil. The small hard glint
 * dot mesh (dragon.js) stays outside the slit; rougher cornea shading keeps
 * broad lighting from washing out the pupil.
 */
export function createCgEyeMaterial(iTex) {
  return new THREE.MeshStandardMaterial({
    map: iTex, roughness: 0.58, metalness: 0.0,
    emissive: C('#3a1c05'), emissiveMap: iTex, emissiveIntensity: 0.12,
  });
}

/**
 * Matte vertex-painted tissue: dark at the aperture, warm at the outer fold.
 */
export function createCgLidMaterial() {
  return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.0, side: THREE.DoubleSide });
}

/**
 * Sculptural CG Body Hide & Ventral Scute Material:
 * - Preserves exact neck seam continuity (`joinFade` -> 0 at `vBodyUv.x >= 0.995`)
 * - 3D keeled osteoderm scale relief on dorsum, flanks, and limbs
 * - Segmented overlapping ventral gastrostege scute plates with 3D relief on chest & belly
 * - Per-scale roughness modulation (glossy scale crowns vs. matte engraved crevices)
 * - Warm subdermal rim scattering and physical clearcoat coupling
 */
/**
 * Warm Body Hide Material (`MAT.skin`), post-0938 subtraction pass.
 * Rejected premise (independent review 0938): more surface relief and
 * specular detail imply CG quality. The embossed lacquered scale grid
 * overwhelmed the sculptural volumes. What remains is a matte warm hide:
 * NO clearcoat, NO scale height relief, NO per-scale roughness polish —
 * only gentle organic tonal banding and blotching over the vertex-painted
 * hide, fading cleanly to 0 at the neck seam (`vBodyUv.x >= 0.995`).
 */
export function createCgSkinMaterial() {
  const m = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.66,
    metalness: 0.0,
    sheen: 0.22,
    sheenColor: C('#ff9a56'),
    sheenRoughness: 0.55,
  });
  m.customProgramCacheKey = () => 'dragon-cg-skin-v8-rim';
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = 'attribute vec3 aSkin;\nvarying vec2 vBodyUv;\nvarying vec3 vSkin;\nvarying vec3 vSkinPos;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n  vBodyUv = uv;\n  vSkin = aSkin;\n  vSkinPos = position;'
    );
    shader.fragmentShader = 'float hideHeight = 0.0;\nvarying vec2 vBodyUv;\nvarying vec3 vSkin;\nvarying vec3 vSkinPos;\n' + shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        {
          vec3 sp = vSkinPos;
          float arc = vSkin.x;
          float turn = vSkin.y * 6.2831853;

          float joinFade = 1.0 - smoothstep(0.93, 0.995, vBodyUv.x);

          // ---- Gentle dark dorsolateral tonal banding (colour only, no relief)
          float dorsal = smoothstep(0.15, 0.44, abs(vBodyUv.y - 0.5));
          float neckEnd = smoothstep(0.93, 0.995, vBodyUv.x);
          dorsal *= 1.0 - neckEnd;
          float neckNow = smoothstep(0.56, 0.80, vBodyUv.x) * (1.0 - neckEnd);
          float wrap = mix(dorsal, 0.86, neckNow);
          float band = pow(max(0.0, sin(arc * 15.5 + 1.6)), 1.5);
          diffuseColor.rgb *= 1.0 - band * wrap * (0.12 + 0.06 * neckNow);
          float broad = pow(max(0.0, sin(arc * 4.7 + 1.1)), 1.35);
          diffuseColor.rgb *= 1.0 - broad * wrap * (0.05 + 0.03 * neckNow);

          // ---- Broad organic toning (fades cleanly to 0 at neck seam)
          float blotch = sin(arc * 19.0 + turn * 2.0) * sin(sp.y * 17.0 - arc * 7.0);
          diffuseColor.rgb *= 1.0 + blotch * 0.03 * joinFade;

          // A soft mosaic, not the rejected lacquered scale grid: broad enough
          // to survive at chase distance, only a few percent of value, and
          // faded by screen derivatives where it would alias.
          float plateAA = 1.0 - smoothstep(0.22, 0.70, fwidth(arc * 5.0 + turn * 18.0));
          float prow = arc * 5.0;
          float pcol = turn * 18.0 + floor(prow) * 0.55
            + sin(arc * 2.7 + turn * 5.0) * 0.75;
          vec2 pcell = vec2(fract(prow) - 0.5, fract(pcol) - 0.5);
          float pseam = smoothstep(0.34, 0.50, max(abs(pcell.x), abs(pcell.y)));
          float pmask = smoothstep(0.04, 0.30, abs(vBodyUv.y - 0.5)) * joinFade;
          float pshade = (0.046 - 0.078 * pseam) * pmask * plateAA;
          diffuseColor.rgb *= 1.0 + pshade;
          hideHeight = pshade * 0.050;
        }`
      ).replace('#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\n' + HIDE_NORMAL_CG);
    // Rim: a warm Fresnel edge on the body and legs so the hero reads as a lit
    // volume against the sea (accept pass 137 at 1.0; 1.6 blows the dorsal ridge).
    shader.uniforms.uRim = { value: 1.0 };
    shader.uniforms.uRimCol = { value: new THREE.Vector3(1.0, 0.86, 0.66) };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uRim;\nuniform vec3 uRimCol;')
      .replace('#include <dithering_fragment>',
        '#include <dithering_fragment>\n{ vec3 rn = normalize(normal); vec3 rv = normalize(vViewPosition); float rf = pow(1.0 - clamp(dot(rn, rv), 0.0, 1.0), 3.0); gl_FragColor.rgb += uRimCol * rf * uRim; }');
  };
  return m;
}

/**
 * Warm Cranial Hide Material (`MAT.skinHead`), post-0938 subtraction pass.
 * Same rejected premise reset as the body: the bevelled cranial scale grid
 * and its clearcoat overwhelmed the sculpted snout/lids/jaw volumes. Removed
 * all cell-based scale relief, sulci, per-plate roughness contrast, and
 * clearcoat. Only a whisper of organic toning remains over the vertex-painted
 * head, fading smoothly to 0 at the neck boundary (`hp.z <= -0.02`).
 */
export function createCgSkinHeadMaterial() {
  const m = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.66,
    metalness: 0.0,
    sheen: 0.22,
    sheenColor: C('#ff9a56'),
    sheenRoughness: 0.55,
  });
  m.customProgramCacheKey = () => 'dragon-cg-head-skin-v5-rim';
  m.onBeforeCompile = (shader) => {
    // Rim: the same Fresnel edge as the body, so the lit line runs across the
    // neck seam instead of stopping at it (accept pass 138 at 1.0).
    shader.uniforms.uRim = { value: 1.0 };
    shader.uniforms.uRimCol = { value: new THREE.Vector3(1.0, 0.86, 0.66) };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uRim;\nuniform vec3 uRimCol;')
      .replace('#include <dithering_fragment>',
        '#include <dithering_fragment>\n{ vec3 rn = normalize(normal); vec3 rv = normalize(vViewPosition); float rf = pow(1.0 - clamp(dot(rn, rv), 0.0, 1.0), 3.0); gl_FragColor.rgb += uRimCol * rf * uRim; }');
    shader.vertexShader = 'varying vec3 vHeadPos;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n  vHeadPos = position;'
    );
    shader.fragmentShader = 'float hideHeight = 0.0;\nvarying vec3 vHeadPos;\n' + shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        {
          vec3 hp = vHeadPos;
          // Preserve exact smooth neck boundary at hp.z <= -0.02
          float back = 1.0 - smoothstep(-0.14, 0.02, hp.z);
          float mask = 1.0 - back;

          // Whisper-soft organic toning over the vertex paint (no grid)
          float bl = sin(hp.z * 9.0 + hp.y * 13.0) * sin(hp.x * 17.0 - hp.z * 6.0);
          diffuseColor.rgb *= 1.0 + bl * 0.03 * mask;

          // The skull had no surface break between the sculpted ridges. A
          // low-contrast plate mosaic catches the key at head-camera distance
          // without turning the face into wallpaper.
          float headAA = 1.0 - smoothstep(0.20, 0.65, fwidth(hp.z * 24.0 + hp.x * 16.0));
          float hrow = hp.z * 24.0 + sin(hp.x * 9.0 + hp.y * 5.0) * 0.45;
          float hcol = hp.x * 16.0 + hp.y * 11.0 + floor(hrow) * 0.55
            + sin(hp.z * 12.0 + hp.y * 7.0) * 0.55;
          vec2 hcell = vec2(fract(hrow) - 0.5, fract(hcol) - 0.5);
          float hseam = smoothstep(0.34, 0.50, max(abs(hcell.x), abs(hcell.y)));
          float hshade = (0.026 - 0.045 * hseam) * mask * headAA;
          diffuseColor.rgb *= 1.0 + hshade;
          hideHeight = hshade * 0.020;
        }`
      ).replace('#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\n' + HIDE_NORMAL_CG);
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
export function createCgMembraneMaterial(sunUniform, rootTissue = false, panels = 4) {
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
    emissiveIntensity: 0.02,
  });
  m.customProgramCacheKey = () => `dragon-cg-membrane-v8-${rootTissue}-${panels}`;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSunDir = sunUniform;
    sh.vertexShader = 'varying vec2 vMemUv;\nvarying vec3 vMemPos;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n  vMemUv = uv;\n  vMemPos = position;'
    );
    sh.fragmentShader = 'uniform vec3 uSunDir;\nfloat hideHeight = 0.0;\nfloat hideRoughnessMod = 1.0;\nfloat vVeinMask = 0.0;\nfloat vVeinHalo = 0.0;\nfloat vRibAO = 1.0;\nvarying vec2 vMemUv;\nvarying vec3 vMemPos;\n' + sh.fragmentShader
      .replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        {
          vec2 uvM = vMemUv;
          float across = uvM.x;             // leading edge -> flank
          float span = uvM.y;               // root -> tip
          // Existing proximal arm rows thicken into hide, not glowing cloth.
          float tissue = ${rootTissue ? '1.0 - smoothstep(0.04, 0.22, span)' : '0.0'};
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.64, 0.34, 0.19), tissue);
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

          // Every web meets two ribs, and the sheet thickens into the bone:
          // darken toward each rib so the digits sit *in* the membrane instead
          // of being drawn on top of one flat colour.
          float panelU = fract(across * ${panels.toFixed(1)});
          float ribDist = min(panelU, 1.0 - panelU);
          // The membrane tightens into each bone. A wider, darker AO band
          // survives the chase camera, where the finger tubes themselves are
          // only a few pixels wide.
          vRibAO = mix(0.36, 1.0, smoothstep(0.0, 0.38, ribDist));
          // Broad span/value structure: root in shadow, tip catching the sky.
          diffuseColor.rgb *= mix(0.86, 1.08, smoothstep(0.0, 0.88, span));
          float webField = sin(span * 6.0 + across * 3.0 + 1.4);
          diffuseColor.rgb *= 1.0 + webField * 0.045;

          // Pass 152: span ramps alone left the wing one flat tan fill. Deepen
          // the leading edge and let the trailing edge stay pale, so each bay
          // reads as a membrane stretched between the bones.
          float chordT = smoothstep(0.05, 0.95, clamp(uvM.y, 0.0, 1.0));
          diffuseColor.rgb *= mix(vec3(0.70, 0.52, 0.40), vec3(1.10, 1.05, 0.99), chordT);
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
      // vMemUv.x runs root -> tip (uv.y is the chord): the sheet is thick and
      // body-shaded at the root, thin and sunlit at the tip.
      .replace(
        '#include <opaque_fragment>',
        'outgoingLight *= vRibAO * mix(1.0, 0.80, vVeinHalo) * mix(0.72, 1.0, smoothstep(0.0, 0.85, vMemUv.y));\n#include <opaque_fragment>'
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
        // Pass 116 removed the constant span lift here (it reached 4.0 at the
        // tip). It ignored the light rig, so the sheet read as a self-lit cream
        // fill at every sun angle; the membrane is now lit by the rig plus the
        // transmission term above, with the rib AO still shaping the sheet.
        // A/B: 67,790 px > 24 moved at 1:1 in shot 03, canary 3.0 brighter and
        // flatter, restore exact.
        {
          vec3 Vv = normalize(vViewPosition);
          float fres = pow(1.0 - abs(dot(normal, Vv)), 2.5);
          totalEmissiveRadiance += vec3(0.96, 0.60, 0.33) * fres * 0.12;
        }
        totalEmissiveRadiance *= ${rootTissue ? 'smoothstep(0.04, 0.22, vMemUv.y)' : '1.0'};`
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
 * Wing Arm & Digit Bone Material (`MAT.bone`): matte keratin consistent with
 * the horns and hide — one roughness response across the whole form hierarchy,
 * per review 1008 (dense shiny wing supports stood out against the hide).
 */
export function createCgBoneMaterial() {
  return new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.64, metalness: 0.02,
  });
}

/**
 * Keratin Horn Material (`MAT.keratin` & `MAT.horn`): the 1.0 baseline
 * matte keratin surface — no growth-ring flutes, no clearcoat.
 */
export function createCgKeratinMaterial({ vertexColors = true, color = null } = {}) {
  const opts = { vertexColors, roughness: 0.64, metalness: 0.02 };
  if (color) opts.color = C(color);
  return new THREE.MeshStandardMaterial(opts);
}

/**
 * Dorsal Crest Blade Material (`MAT.crest`): near-matte as in 1.0 — a small
 * curved blade with gloss shares one specular lobe and lights up whole.
 */
export function createCgCrestMaterial() {
  return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.0 });
}

/**
 * Keratin Talon / Claw Material (`MAT.claw`): the 1.0 baseline surface.
 */
export function createCgClawMaterial() {
  return new THREE.MeshStandardMaterial({ color: C(PAL.dragon.claw), roughness: 0.38, metalness: 0.0 });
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
