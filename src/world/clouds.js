import * as THREE from 'three';
import { PAL, toLinearVec3 } from '../palette.js';

/**
 * Puffy clouds as camera-facing impostors.
 *
 * Each billboard pretends to be a sphere of fluff: the fragment shader rebuilds
 * a spherical normal from the quad coordinates, carves the silhouette with fbm
 * density, and shades it against the sun. Cheap, no raymarching, and it reads
 * like the billowing cumulus in the reference.
 */

const MAX_CLOUDS = 260;

const FBM = /* glsl */ `
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.13));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float vnoise(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                   mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                   mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) {
    float a = 0.5, s = 0.0;
    for (int i = 0; i < 5; i++) { s += a * vnoise(p); p *= 2.03; a *= 0.5; }
    return s;
  }
`;

export function createCloudLayer({ count = 90, sunDir, radius = 2600, seed = 7 } = {}) {
  const rng = mulberry(seed);

  const geo = new THREE.InstancedBufferGeometry();
  const base = new THREE.PlaneGeometry(1, 1);
  geo.index = base.index;
  geo.attributes.position = base.attributes.position;
  geo.attributes.uv = base.attributes.uv;

  const offsets = new Float32Array(MAX_CLOUDS * 3);
  const scales = new Float32Array(MAX_CLOUDS * 3);
  const seeds = new Float32Array(MAX_CLOUDS);
  const tints = new Float32Array(MAX_CLOUDS * 3);
  const rot = new Float32Array(MAX_CLOUDS);

  const clouds = [];
  // Generate exactly what will be drawn. Sorting 260 candidates far-first and
  // capping with instanceCount left only the far horizon shell on screen, so
  // the sky had no mid layer at all. Spend the budget across three real depths.
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const band = rng();
    let r, y, s;
    if (band < 0.52) {
      // horizon bank: far away, low, broad but not a single wall
      r = 2400 + rng() * 1400;
      y = 90 + rng() * 220;
      s = 600 + rng() * 650;
    } else if (band < 0.88) {
      // mid sky billows, far enough to read as separate puffs
      r = 1000 + rng() * 1200;
      y = 240 + rng() * 380;
      s = 320 + rng() * 380;
    } else {
      // Low near puffs sit above the horizon line, never overhead: depth
      // without the dark ceiling that close overhead billboards made.
      r = 520 + rng() * 520;
      y = 90 + rng() * 160;
      s = 160 + rng() * 180;
    }
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    let sy = s * (0.42 + rng() * 0.3);
    // The sea is opaque and depth-tested, so a billboard that sinks below
    // y=0 is sliced on the horizon line: that was the straight underside in
    // shot 03. Keep the sprite's top where it is and lift its base clear of
    // the water so the alpha fade, not the sea, ends the cloud.
    const top = y + sy * 0.5;
    sy = Math.min(sy, top - 40);
    y = top - sy * 0.5;
    clouds.push({ x, y, z, sx: s, sy, seed: rng() * 40, rot: (rng() - 0.5) * 0.25, band });
  }

  // Only the near puffs sit over water, so hand the ocean a handful of soft
  // ellipses: the sea under the bank darkens instead of floating free of the
  // cloud layer. Static x/z is fine; the whole layer drifts only 40 m.
  const shadows = clouds
    .filter((c) => c.band >= 0.88)
    .sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))
    .slice(0, 8)
    .map((c) => ({ x: c.x, z: c.z, r: c.sx * 0.95, strength: 0.9 }));

  // Far clouds first (they are behind), they also get a lavender haze tint.
  clouds.sort((a, b) => Math.hypot(b.x, b.z) - Math.hypot(a.x, a.z));

  // One camera-facing quad is still a cut-out, however good its fbm. Give each
  // authored puff a second, smaller lobe at a different world offset and seed:
  // the silhouettes cross, so the cluster has a broken edge and reveals a new
  // lit/shaded face as the camera moves. It remains one instanced draw.
  const puffs = [];
  for (const c of clouds) {
    puffs.push({ ...c, shade: 1 });
    const lower = rng() < 0.58;
    const lobeScale = 0.45 + rng() * 0.12;
    const x = c.x + (rng() - 0.5) * c.sx * 0.26;
    const z = c.z + (rng() - 0.5) * c.sx * 0.18;
    let y = c.y + (lower ? -1 : 1) * c.sy * 0.04 + (rng() - 0.5) * c.sy * 0.06;
    let sy = c.sy * (0.58 + rng() * 0.12);
    const top = y + sy * 0.5;
    sy = Math.min(sy, top - 40);
    y = top - sy * 0.5;
    puffs.push({ x, y, z, sx: c.sx * lobeScale, sy,
      seed: c.seed + 1.7 + rng() * 0.8, rot: c.rot + (rng() - 0.5) * 0.35,
      band: c.band, shade: 1 });
  }
  puffs.sort((a, b) => Math.hypot(b.x, b.z) - Math.hypot(a.x, a.z));

  const lit = toLinearVec3(PAL.cloud.lit);
  const mid = toLinearVec3(PAL.cloud.mid);
  const shade = toLinearVec3(PAL.cloud.shade);
  const far = toLinearVec3(PAL.cloud.far);

  puffs.forEach((c, i) => {
    offsets[i * 3 + 0] = c.x;
    offsets[i * 3 + 1] = c.y;
    offsets[i * 3 + 2] = c.z;
    scales[i * 3 + 0] = c.sx;
    scales[i * 3 + 1] = c.sy;
    scales[i * 3 + 2] = 1;
    seeds[i] = c.seed;
    rot[i] = c.rot;
    const hazeT = Math.min(1, Math.hypot(c.x, c.z) / (radius * 1.15));
    const t = new THREE.Color(...mid).lerp(new THREE.Color(...far), hazeT).multiplyScalar(c.shade);
    tints[i * 3 + 0] = t.r;
    tints[i * 3 + 1] = t.g;
    tints[i * 3 + 2] = t.b;
  });

  geo.setAttribute('iOffset', new THREE.InstancedBufferAttribute(offsets, 3));
  geo.setAttribute('iScale', new THREE.InstancedBufferAttribute(scales, 3));
  geo.setAttribute('iSeed', new THREE.InstancedBufferAttribute(seeds, 1));
  geo.setAttribute('iTint', new THREE.InstancedBufferAttribute(tints, 3));
  geo.setAttribute('iRot', new THREE.InstancedBufferAttribute(rot, 1));
  geo.instanceCount = puffs.length;
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), radius * 2.4);

  const uniforms = {
    uLit: { value: new THREE.Vector3(...lit) },
    uMid: { value: new THREE.Vector3(...mid) },
    uShade: { value: new THREE.Vector3(...shade) },
    uSunDir: { value: sunDir.clone().normalize() },
    uOpacity: { value: 1.0 },
    uWob: { value: 0.28 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    fog: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec3 iOffset;
      attribute vec3 iScale;
      attribute vec3 iTint;
      attribute float iSeed;
      attribute float iRot;
      uniform vec3 uSunDir;
      varying vec2 vUv;
      varying vec3 vTint;
      varying float vSeed;
      varying vec3 vSunLocal;
      varying float vFade;
      varying float vCloudScale;

      void main() {
        vUv = uv;
        vCloudScale = iScale.x;
        vTint = iTint;
        vSeed = iSeed;

        vec4 mv = modelViewMatrix * vec4(iOffset, 1.0);
        // billboard basis in view space
        float c = cos(iRot), s = sin(iRot);
        vec2 p = position.xy;
        vec2 rp = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
        mv.xy += rp * iScale.xy;

        vec3 right = vec3(1.0, 0.0, 0.0);
        vec3 up    = vec3(0.0, 1.0, 0.0);
        vec3 nrm   = normalize(-mv.xyz);
        vec3 sunV  = normalize((viewMatrix * vec4(normalize(uSunDir), 0.0)).xyz);
        vSunLocal  = normalize(vec3(dot(sunV, right), dot(sunV, up), dot(sunV, nrm)));

        // fade very distant puffs into the haze
        vFade = clamp(1.0 - (length(mv.xyz) - 5200.0) / 2600.0, 0.0, 1.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec2 vUv;
      varying vec3 vTint;
      varying float vSeed;
      varying vec3 vSunLocal;
      varying float vFade;
      varying float vCloudScale;
      uniform vec3 uLit, uMid, uShade, uSunDir;
      uniform float uOpacity;
      uniform float uWob;
      ${FBM}

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r2 = dot(p, p);
        // squash a little vertically for a cumulus base
        p.y *= 1.0 + 0.18 * smoothstep(-0.2, 0.6, p.y);
        // Pass 155: the alpha was clipped by the quad's inscribed circle, so a
        // 600-1250 m horizon sprite read as a clean geometric ellipse. Warp the
        // silhouette radius with two seeded angular lobes, so the contour follows
        // the billows; 0.18 is still an ellipse at 1:1, 0.28 breaks it, 1.2 starfishes.
        float wobAng = atan(p.y, p.x);
        float wob = uWob * (0.55 * sin(wobAng * 3.0 + vSeed * 6.3) + 0.45 * sin(wobAng * 5.0 - vSeed * 4.1));
        r2 *= 1.0 + wob;
        if (r2 > 1.0) discard;
        float z = sqrt(max(0.0, 1.0 - r2));
        vec3 nrm = normalize(vec3(p * 0.85, z * 1.25));

        // Pass 156: the lobe field was sprite-relative, so a 600-1250 m horizon
        // puff showed cells 1.5-2.5x wider than a near one and read as a flat
        // sheet. Normalise by sprite world size (clamped) so every puff carries
        // the same world-scale cauliflower; 700 is the mildest rung that reads.
        float cloudDet = clamp(vCloudScale / 700.0, 1.0, 2.8);
        vec3 q = nrm * 2.35 * cloudDet + vec3(vSeed, vSeed * 0.37, vSeed * 1.7);
        float d = fbm(q);
        // billowing lobes: multi-scale cumulus cauliflower detail + flat condensation base
        // Push the lobe field away from its mean so billow cells keep an edge
        // instead of averaging into smoke. Symmetric around 0.5, so coverage
        // holds while every cell boundary steepens.
        float lobes = smoothstep(0.34, 0.66, fbm(q * 3.1 + d * 1.35));
        float micro = fbm(q * 9.2 - vec3(lobes * 1.1));
        float density = d * 0.54 + lobes * 0.38 + micro * 0.22;
        // Pass 147: 1.35 steepened the lobe field until the alpha holes inside
        // each puff read as cream camouflage patches against the mauve shade.
        // 0.90 fills those holes and rounds the silhouette while the lobes stay
        // separate (A/B: 7.6k px > 24 in 01, 11.2k in 02, 5.6k in 03; 0.70
        // melts the puffs together; canary 2.40 more perforated).
        density = (density - 0.57) * 0.90 + 0.57;
        density += 0.30 * smoothstep(0.30, 0.95, -p.y);      // condensation base
        density -= 0.28 * smoothstep(0.18, 0.96, p.y);       // billow crown

        // Perturb normal with billow gradient for 3D volumetric lobe relief
        vec3 billowN = normalize(nrm + vec3((lobes - 0.5) * 0.42, (d - 0.5) * 0.36, (micro - 0.5) * 0.25));

        // Pass 149: the 0.20-wide band cut the puffs to a stencil edge. Dropping
        // only the low edge to 0.28 gives them a soft outer skirt that reads as
        // atmosphere at 1:1 while the curled inner silhouette stays crisp; 0.22
        // spreads the same veil so wide the cloud reads out of focus.
        float alpha = smoothstep(0.28, 0.60, density);
        // A softer outer 26% lets the two authored lobes overlap without
        // drawing a second visible billboard circle through the first.
        alpha *= 1.0 - smoothstep(0.71, 1.0, r2);
        if (alpha < 0.004) discard;

        // Beer-Powder volumetric light transport + silver-lining forward scatter
        vec3 sDir = normalize(vSunLocal);
        float l = dot(billowN, sDir);
        float lit = smoothstep(-0.28, 0.86, l);
        float powder = 1.0 - exp(-max(0.05, alpha) * 2.8);
        float silverRim = pow(clamp(1.0 - alpha, 0.0, 1.0), 1.6) * smoothstep(-0.15, 0.75, -sDir.z) * 0.16;
        // A cumulus body needs its shadow to carry the form: the base sits far
        // below the lit crown, not a few percent under it. The shade itself is
        // held back so a base reads mauve against this pastel sky.
        float baseAO = smoothstep(-0.95, 0.20, p.y) * 0.52 + 0.40;

        vec3 col = mix(uShade * baseAO, uMid, smoothstep(-0.06, 0.60, lit * (0.78 + 0.22 * powder)));
        col = mix(col, uLit, smoothstep(0.54, 1.02, lit));
        // Sunward crown highlight + silver-lining rim. The second lobe gives
        // the cluster its silhouette; a slightly stronger crown keeps the
        // overlapping faces from merging into one lavender mass.
        col = mix(col, uLit * 1.08, smoothstep(0.32, 0.95, billowN.y) * 0.36);
        col += uLit * silverRim;
        // The shade side otherwise resolves to one flat lavender. A second
        // value term keyed to the billow field breaks it into self-shadow
        // cells, fading out toward the sun-lit cap so the highlight stays clean.
        float cells = smoothstep(0.44, 0.62, micro * 0.60 + lobes * 0.40);
        col *= 1.0 - 0.15 * cells * (1.0 - smoothstep(0.10, 0.65, lit));
        col = mix(col, vTint * 1.12, 0.14);

        gl_FragColor = vec4(col, alpha * vFade * uOpacity);
        #include <colorspace_fragment>
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -50;
  mesh.name = 'clouds';
  let time = 0;

  return {
    mesh,
    uniforms,
    shadows,
    update(dt) {
      // extremely slow drift keeps the sky alive without any CPU cost
      time += dt;
      mesh.position.x = Math.sin(time * 0.02) * 40;
    },
    setSunDir(v) {
      uniforms.uSunDir.value.copy(v).normalize();
    },
  };
}

function mulberry(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
