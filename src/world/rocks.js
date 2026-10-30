import * as THREE from 'three';
import { PAL } from '../palette.js';
import { getRockPbrTextures } from '../rendering/environment.js';

/**
 * Coastal rocks: sea stacks and a headland, built as noisy tapered prisms with
 * flat shading so they keep the painted, faceted feel of the reference.
 */

function mulberry(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A rock spire: a stack of rings up a slightly wandering axis, each ring nudged
 * with noise. Top is narrow and sharp, base is wide and sits under the water.
 */
export function makeSpire({
  height = 60,
  baseRadius = 18,
  topRadius = 4,
  rings = 20,
  sides = 16,
  seed = 1,
  wobble = 0.22,
  lean = new THREE.Vector2(0.1, -0.05),
  withButtresses = true,
} = {}) {
  const rng = mulberry(Math.floor(seed * 1000) + 17);
  const positions = [];
  const colors = [];
  const base = new THREE.Color(PAL.rock.base);
  const lit = new THREE.Color(PAL.rock.lit);
  const shade = new THREE.Color(PAL.rock.shade);
  const dark = new THREE.Color(PAL.rock.dark);
  const wet = dark.clone().multiplyScalar(0.68);
  const moss = new THREE.Color('#5a6d52').lerp(base, 0.45);

  // Per-spire silhouette identity: each stack gets its own taper profile,
  // mid-spire bulge, strata step rhythm and wave-cut shelf, driven by the
  // existing deterministic seed so no two spires share a profile.
  const profileExp = 1.25 + rng() * 0.9;
  const bulgeAmp = 0.08 + rng() * 0.18;
  const bulgeT = 0.28 + rng() * 0.45;
  const bulgeW = 0.05 + rng() * 0.09;
  const stepFreq = 6 + rng() * 8;
  const stepAmp = 0.014 + rng() * 0.026;
  const shelfT = 0.30 + rng() * 0.2;
  const shelfAmp = 0.12 + rng() * 0.2;

  const pushTri = (a, b, c) => {
    const ys = (a.y + b.y + c.y) / 3;
    const hN = THREE.MathUtils.clamp((ys + height * 0.35) / height, 0, 1);
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
    const facing = THREE.MathUtils.clamp(n.x * 0.6 + n.y * 0.75 - n.z * 0.2, -1, 1) * 0.5 + 0.5;
    // Form-driven tone: facet orientation is the single shading rule. The only
    // height-based tone is restrained water-contact at the actual waterline
    // (no global periodic strata, no broad collars).
    const col = base.clone()
      .lerp(lit, facing * 0.78)
      .lerp(shade, (1 - hN) * 0.35)
      .lerp(dark, (1 - facing) * 0.24);
    // Wet basalt contact tone hugging the waterline band only
    const wetMask = THREE.MathUtils.smoothstep(3.4, -2.2, ys);
    col.lerp(wet, wetMask * 0.40);
    // Coastal lichen/moss on upper sun-facing ledges
    if (hN > 0.58 && n.y > 0.42) {
      col.lerp(moss, (hN - 0.58) * n.y * 0.65);
    }
    for (const p of [a, b, c]) {
      positions.push(p.x, p.y, p.z);
      colors.push(col.r, col.g, col.b);
    }
  };

  const buildColumn = (colH, colBaseR, colTopR, colRings, colSides, ox, oz, colLeanX, colLeanZ, colSeed) => {
    const crng = mulberry(Math.floor(colSeed * 1000) + 101);
    const jitter = [];
    for (let s = 0; s < colSides; s++) {
      const a = (s / colSides) * Math.PI * 2;
      const rib = 1.0 + 0.16 * Math.cos(a * 4 + colSeed) + 0.10 * Math.sin(a * 7 - colSeed * 1.3);
      jitter.push((0.82 + crng() * 0.34) * rib);
    }
    const ringPts = [];
    for (let r = 0; r < colRings; r++) {
      const t = r / (colRings - 1);
      // Stepped geological strata profile + flared wave-cut foot, per-spire
      const stepT = t + stepAmp * Math.sin(t * Math.PI * stepFreq + colSeed);
      const shelfFlare = t < shelfT ? 1.0 + shelfAmp * Math.pow(1 - t / shelfT, 1.8) : 1.0;
      const bulge = 1.0 + bulgeAmp * Math.exp(-((t - bulgeT) * (t - bulgeT)) / (2 * bulgeW * bulgeW));
      const radius = (colTopR + (colBaseR - colTopR) * Math.pow(1 - THREE.MathUtils.clamp(stepT, 0, 1), profileExp)) * shelfFlare * bulge;
      const rJit = (0.90 + crng() * 0.20) * (1.0 + 0.06 * Math.cos(t * 24.0 + colSeed));
      const y = colH * t - height * 0.35;
      const cx = ox + colLeanX * colH * t + Math.sin(t * 4.5 + colSeed) * wobble * colBaseR * 0.42 * t;
      const cz = oz + colLeanZ * colH * t + Math.cos(t * 3.8 + colSeed * 1.7) * wobble * colBaseR * 0.42 * t;
      const row = [];
      for (let s = 0; s < colSides; s++) {
        const a = (s / colSides) * Math.PI * 2 + 0.08 * Math.sin(t * 6.0 + colSeed);
        const facetNotch = 1.0 + 0.08 * Math.sin(a * 3 + t * 9.0);
        const rr = radius * jitter[s] * rJit * facetNotch;
        const ledgeY = y + 0.025 * colH * (1 - t) * Math.sin(a * 4 + colSeed);
        row.push(new THREE.Vector3(cx + Math.cos(a) * rr, ledgeY, cz + Math.sin(a) * rr));
      }
      ringPts.push(row);
    }
    for (let r = 0; r < colRings - 1; r++) {
      for (let s = 0; s < colSides; s++) {
        const s2 = (s + 1) % colSides;
        const a = ringPts[r][s], b = ringPts[r][s2], c = ringPts[r + 1][s2], d = ringPts[r + 1][s];
        pushTri(a, b, c);
        pushTri(a, c, d);
      }
    }
    // Sculpted craggy crown peak
    const topRow = ringPts[colRings - 1];
    const tip = new THREE.Vector3();
    for (const p of topRow) tip.add(p);
    tip.multiplyScalar(1 / colSides);
    tip.y += colH * 0.085;
    for (let s = 0; s < colSides; s++) {
      const s2 = (s + 1) % colSides;
      pushTri(topRow[s], topRow[s2], tip);
    }
  };

  buildColumn(height, baseRadius, topRadius, rings, sides, 0, 0, lean.x, lean.y, seed);
  if (withButtresses) {
    const nBut = 2;
    for (let k = 0; k < nBut; k++) {
      const ang = (k * 2.4 + rng() * 1.1) + seed;
      const dist = baseRadius * (0.42 + 0.16 * rng());
      const bh = height * (0.52 + 0.22 * rng());
      const br = baseRadius * (0.48 + 0.14 * rng());
      const tr = topRadius * (0.45 + 0.20 * rng());
      buildColumn(
        bh, br, tr,
        Math.max(10, Math.floor(rings * 0.7)),
        Math.max(10, Math.floor(sides * 0.75)),
        Math.cos(ang) * dist,
        Math.sin(ang) * dist,
        lean.x + Math.cos(ang) * 0.08,
        lean.y + Math.sin(ang) * 0.08,
        seed + (k + 1) * 19.3,
      );
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  geo.userData.baseRadius = baseRadius;
  geo.userData.waterlineRadius = topRadius + (baseRadius - topRadius) * Math.pow(0.65, 1.7);
  return geo;
}

export function createRocks({ seed = 3, center = new THREE.Vector3(), avoid = null } = {}) {
  const rng = mulberry(seed);
  const group = new THREE.Group();
  group.name = 'rocks';

  const pbr = getRockPbrTextures();
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.02,
    // Faceted form is the spire's shading identity (one facet = one tone);
    // the PBR normal map stays as micro-relief layered on each facet.
    flatShading: true,
    side: THREE.DoubleSide,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRockDiff = { value: pbr.diffuse };
    shader.uniforms.uRockNor = { value: pbr.normalGL };
    shader.uniforms.uRockArm = { value: pbr.arm };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vRockWorldPos;
        varying vec3 vRockWorldNrm;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vRockWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vRockWorldNrm = normalize(mat3(modelMatrix) * objectNormal);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uRockDiff;
        uniform sampler2D uRockNor;
        uniform sampler2D uRockArm;
        varying vec3 vRockWorldPos;
        varying vec3 vRockWorldNrm;

        vec3 sampleTriplanar(sampler2D tex, vec3 wp, vec3 wn, float sc) {
          vec3 b = abs(wn);
          b = max(b - 0.18, 0.0001);
          b /= (b.x + b.y + b.z);
          // Fixed ~55 deg rotation of each plane's 2D coordinates breaks the
          // asset's horizontally bedded strata so texture detail reads as
          // surface form, not repeated broad horizontal bands.
          const float rc = 0.573576, rs = 0.819152;
          vec2 uvx = vec2(wp.y * rc - wp.z * rs, wp.z * rc + wp.y * rs) * sc;
          vec2 uvz = vec2(wp.x * rc + wp.y * rs, wp.y * rc - wp.x * rs) * sc;
          vec3 tx = texture2D(tex, uvx).rgb;
          vec3 ty = texture2D(tex, wp.xz * sc).rgb;
          vec3 tz = texture2D(tex, uvz).rgb;
          return tx * b.x + ty * b.y + tz * b.z;
        }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 wn = normalize(vRockWorldNrm);
        vec3 diffTex = sampleTriplanar(uRockDiff, vRockWorldPos, wn, 0.06);
        vec3 diffDetail = sampleTriplanar(uRockDiff, vRockWorldPos + vec3(19.3, 7.1, 11.4), wn, 0.16);
        float rockLuma = dot(diffTex * 0.7 + diffDetail * 0.3, vec3(0.299, 0.587, 0.114));
        diffuseColor.rgb *= mix(0.90, 1.10, clamp((rockLuma - 0.25) * 1.65, 0.0, 1.0));`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        vec3 armSample = sampleTriplanar(uRockArm, vRockWorldPos, normalize(vRockWorldNrm), 0.048);
        // Glistening contact only at the actual waterline band (-1.5..+3 m)
        float wetSurf = smoothstep(3.0, -1.5, vRockWorldPos.y);
        roughnessFactor = clamp(mix(0.48 + armSample.g * 0.44, 0.18, wetSurf), 0.12, 0.96);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        vec3 norSample = sampleTriplanar(uRockNor, vRockWorldPos, normalize(vRockWorldNrm), 0.07) * 2.0 - 1.0;
        vec3 norFine = sampleTriplanar(uRockNor, vRockWorldPos, normalize(vRockWorldNrm), 0.18) * 2.0 - 1.0;
        vec3 worldPerturb = normalize(vec3(norSample.xy * 0.45 + norFine.xy * 0.35, 1.0));
        normal = normalize(normal + (viewMatrix * vec4(worldPerturb.x, worldPerturb.y, -worldPerturb.x * 0.5, 0.0)).xyz * 0.20);`,
      )
      .replace(
        '#include <aomap_fragment>',
        `#include <aomap_fragment>
        float rockAo = clamp(armSample.r * 0.55 + 0.45, 0.42, 1.0);
        reflectedLight.indirectDiffuse *= rockAo;
        reflectedLight.directDiffuse *= mix(1.0, rockAo, 0.35);`,
      );
  };

  // a headland to one side and a scatter of sea stacks, all sitting in the haze
  const headland = new THREE.Group();
  for (let i = 0; i < 11; i++) {
    const h = 70 + rng() * 150;
    const geo = makeSpire({
      height: h,
      baseRadius: 34 + rng() * 62,
      topRadius: 9 + rng() * 22,
      rings: 14 + Math.floor(rng() * 8),
      sides: 11 + Math.floor(rng() * 7),
      seed: rng() * 100,
      wobble: 0.14 + rng() * 0.12,
      lean: new THREE.Vector2((rng() - 0.5) * 0.16, (rng() - 0.5) * 0.16),
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(
      center.x - 1150 + (rng() - 0.5) * 900,
      0,
      center.z - 620 + (rng() - 0.5) * 900
    );
    m.rotation.y = rng() * Math.PI * 2;
    headland.add(m);
  }
  group.add(headland);

  const stacks = new THREE.Group();
  for (let i = 0; i < 9; i++) {
    const h = 12 + rng() * 30;
    const geo = makeSpire({
      height: h,
      baseRadius: 5 + rng() * 9,
      topRadius: 1.5 + rng() * 4,
      rings: 12 + Math.floor(rng() * 9),
      sides: 10 + Math.floor(rng() * 7),
      seed: rng() * 100,
      wobble: 0.24 + rng() * 0.16,
      lean: new THREE.Vector2((rng() - 0.5) * 0.5, (rng() - 0.5) * 0.5),
    });
    const m = new THREE.Mesh(geo, mat);
    // keep the stacks at sea: resample until the spot is clear of the continent
    let px = 0, pz = 0;
    for (let tries = 0; tries < 40; tries++) {
      const a = rng() * Math.PI * 2;
      const r = 900 + rng() * 1400;
      px = center.x + Math.cos(a) * r;
      pz = center.z + Math.sin(a) * r;
      if (!avoid || !avoid(px, pz)) break;
    }
    m.position.set(px, 0, pz);
    m.rotation.y = rng() * Math.PI * 2;
    m.scale.setScalar(0.45 + rng() * 0.5);
    stacks.add(m);
  }
  group.add(stacks);

  return {
    mesh: group,
    update() {},
  };
}

/** Mean-sea-level outline sampled from the transformed rock, not a circular pad. */
export function makeSurfContactGeometry(rock, segments = 64) {
  rock.updateWorldMatrix(true, false);
  const origin = rock.getWorldPosition(new THREE.Vector3());
  const position = rock.geometry.attributes.position;
  const index = rock.geometry.index;
  const count = index ? index.count : position.count;
  const cuts = [];
  const triangle = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < count; i += 3) {
    triangle.forEach((v, k) => v.fromBufferAttribute(position, index ? index.getX(i + k) : i + k)
      .applyMatrix4(rock.matrixWorld));
    const hits = [];
    for (let k = 0; k < 3; k++) {
      const a = triangle[k], b = triangle[(k + 1) % 3];
      if ((a.y <= 0 && b.y > 0) || (b.y <= 0 && a.y > 0)) {
        const p = a.clone().lerp(b, -a.y / (b.y - a.y));
        hits.push(new THREE.Vector2(p.x - origin.x, p.z - origin.z));
      }
    }
    if (hits.length === 2) cuts.push(hits);
  }
  if (!cuts.length) return null;
  const cross = (a, b) => a.x * b.y - a.y * b.x;
  const contour = [];
  for (let i = 0; i < segments; i++) {
    const angle = i / segments * Math.PI * 2;
    const direction = new THREE.Vector2(Math.cos(angle), Math.sin(angle));
    let radius = 0;
    for (const [a, b] of cuts) {
      const edge = b.clone().sub(a);
      const denominator = cross(direction, edge);
      if (Math.abs(denominator) < 1e-8) continue;
      const t = cross(a, edge) / denominator;
      const u = cross(a, direction) / denominator;
      if (t > 0 && u >= 0 && u <= 1) radius = Math.max(radius, t);
    }
    // The existing central columns enclose their origin. Do not fabricate a
    // detached circular ring if a future mesh does not satisfy that contract.
    if (radius === 0) return null;
    contour.push({ direction, radius });
  }
  const vertices = [], uvs = [], indices = [];
  const rows = [0, 0.2, 0.48, 1];
  for (let row = 0; row < rows.length; row++) {
    for (let i = 0; i <= segments; i++) {
      const { direction, radius } = contour[i % segments];
      const width = THREE.MathUtils.clamp(radius * 0.18, 1.2, 6);
      const r = radius + (rows[row] - 0.2) * width;
      vertices.push(origin.x + direction.x * r, 0, origin.z + direction.y * r);
      uvs.push(i / segments, rows[row]);
      if (row < rows.length - 1 && i < segments) {
        const a = row * (segments + 1) + i, b = a + segments + 1;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  geometry.userData.contactSegments = segments;
  return geometry;
}

/** Thin, broken wave-conforming ribbons on the actual rock/water contact. */
export function createSurf({ rocks } = {}) {
  const group = new THREE.Group();
  group.name = 'surf';

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#f7fcff') },
      uTint: { value: new THREE.Color(PAL.sky.sea) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorld;
      uniform float uTime;

      const int NW = 6;
      float waveHeight(vec2 p, float t, float dcam) {
        vec2 dirs[NW];
        dirs[0] = normalize(vec2( 0.92,  0.38));
        dirs[1] = normalize(vec2( 0.68, -0.73));
        dirs[2] = normalize(vec2( 0.10,  1.00));
        dirs[3] = normalize(vec2(-0.66,  0.75));
        dirs[4] = normalize(vec2( 0.42,  0.90));
        dirs[5] = normalize(vec2( 0.99, -0.12));
        float lens[NW]; lens[0]=610.0; lens[1]=370.0; lens[2]=228.0; lens[3]=146.0; lens[4]=92.0; lens[5]=58.0;
        float amps[NW]; amps[0]=1.75;  amps[1]=1.25;  amps[2]=0.90;  amps[3]=0.60;  amps[4]=0.38;  amps[5]=0.22;
        float spds[NW]; spds[0]=0.62;  spds[1]=0.70;  spds[2]=0.78;  spds[3]=0.88;  spds[4]=1.00;  spds[5]=1.15;
        float h = 0.0;
        for (int i = 0; i < NW; i++) {
          float fade = 1.0 - smoothstep(lens[i] * 2.0, lens[i] * 9.0, dcam);
          float k = 6.2831853 / lens[i];
          float ph = dot(p, dirs[i]) * k + t * spds[i] * k * 3.0;
          float s = sin(ph);
          float sharp = s * (0.88 + 0.12 * s * s);
          h += amps[i] * fade * sharp;
        }
        return h;
      }

      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float dcam = length((viewMatrix * wp).xyz);
        float h = waveHeight(wp.xz, uTime, dcam);
        float runUp = (1.0 - uv.y) * 0.15;
        wp.y = h + 0.12 + runUp;
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec2 vUv;
      varying vec3 vWorld;
      uniform float uTime;
      uniform vec3 uColor, uTint;
      float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
      void main() {
        float n1 = noise(vWorld.xz * 0.09 + uTime * 0.16);
        float n2 = noise(vWorld.xz * 0.28 - uTime * 0.24);
        float n3 = noise(vWorld.xz * 0.65 + vec2(uTime * 0.18, -uTime * 0.15));
        // uv.y measures distance across the contact ribbon, not distance from
        // the rock's centre. Reuse the existing three samples for actual holes.
        float edge = vUv.y + (n1 - 0.5) * 0.18;
        float contact = smoothstep(0.02, 0.20, edge) * (1.0 - smoothstep(0.28, 0.90, edge));
        float holes = smoothstep(0.40, 0.66, n2 * 0.65 + n3 * 0.35);
        float alpha = contact * holes * 0.68;
        if (alpha < 0.015) discard;
        vec3 col = mix(uTint, uColor, 0.72 + n3 * 0.20);
        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }
    `,
  });

  rocks.traverse((o) => {
    if (!o.isMesh) return;
    const contactGeometry = makeSurfContactGeometry(o);
    if (!contactGeometry) return;
    const pad = new THREE.Mesh(contactGeometry, mat);
    pad.name = 'rockContactFoam';
    pad.frustumCulled = false;
    pad.renderOrder = 2;
    group.add(pad);
  });

  return {
    mesh: group,
    update(dt) {
      mat.uniforms.uTime.value += dt;
    },
  };
}
