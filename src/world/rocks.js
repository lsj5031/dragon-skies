import * as THREE from 'three';
import { PAL } from '../palette.js';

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
  rings = 14,
  sides = 9,
  seed = 1,
  wobble = 0.22,
  lean = new THREE.Vector2(0.1, -0.05),
} = {}) {
  const rng = mulberry(seed);
  const positions = [];
  const colors = [];
  const base = new THREE.Color(PAL.rock.base);
  const lit = new THREE.Color(PAL.rock.lit);
  const shade = new THREE.Color(PAL.rock.shade);
  const dark = new THREE.Color(PAL.rock.dark);

  const ringPts = [];
  const jitter = [];
  for (let s = 0; s < sides; s++) jitter.push(0.72 + rng() * 0.6);
  const ringJitter = [];
  for (let r = 0; r < rings; r++) ringJitter.push(0.82 + rng() * 0.4);

  for (let r = 0; r < rings; r++) {
    const t = r / (rings - 1);
    // narrower at the top, with a squat flared foot
    const radius = topRadius + (baseRadius - topRadius) * Math.pow(1 - t, 1.7);
    const y = height * t - height * 0.35;
    const cx = lean.x * height * t + Math.sin(t * 5.0 + seed) * wobble * baseRadius * 0.5 * t;
    const cz = lean.y * height * t + Math.cos(t * 4.0 + seed * 1.7) * wobble * baseRadius * 0.5 * t;
    const row = [];
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2;
      const rr = radius * jitter[s] * ringJitter[r];
      row.push(new THREE.Vector3(cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr));
    }
    ringPts.push(row);
  }

  const pushTri = (a, b, c) => {
    // colour by height + how much the face turns away from the sun
    const ys = (a.y + b.y + c.y) / 3;
    const hN = THREE.MathUtils.clamp((ys + height * 0.35) / height, 0, 1);
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
    const facing = THREE.MathUtils.clamp(n.x * 0.6 + n.y * 0.75 - n.z * 0.2, -1, 1) * 0.5 + 0.5;
    const col = base.clone().lerp(lit, facing * 0.75).lerp(shade, (1 - hN) * 0.35).lerp(dark, (1 - facing) * 0.2);
    for (const p of [a, b, c]) {
      positions.push(p.x, p.y, p.z);
      colors.push(col.r, col.g, col.b);
    }
  };

  for (let r = 0; r < rings - 1; r++) {
    for (let s = 0; s < sides; s++) {
      const s2 = (s + 1) % sides;
      const a = ringPts[r][s], b = ringPts[r][s2], c = ringPts[r + 1][s2], d = ringPts[r + 1][s];
      pushTri(a, b, c);
      pushTri(a, c, d);
      // back faces too, so spires read solid from both sides
      pushTri(c, b, a);
      pushTri(d, c, a);
    }
  }
  // jagged tip
  const tip = ringPts[rings - 1][0].clone();
  tip.y += height * 0.10;
  for (let s = 0; s < sides; s++) {
    const s2 = (s + 1) % sides;
    pushTri(ringPts[rings - 1][s], ringPts[rings - 1][s2], tip);
    pushTri(ringPts[rings - 1][s2], ringPts[rings - 1][s], tip);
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

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    metalness: 0.0,
    flatShading: true,
    side: THREE.DoubleSide,
  });

  // a headland to one side and a scatter of sea stacks, all sitting in the haze
  const headland = new THREE.Group();
  for (let i = 0; i < 11; i++) {
    const h = 70 + rng() * 150;
    const geo = makeSpire({
      height: h,
      baseRadius: 34 + rng() * 62,
      topRadius: 9 + rng() * 22,
      rings: 12,
      sides: 8,
      seed: rng() * 100,
      wobble: 0.18,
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
      rings: 12,
      sides: 7,
      seed: rng() * 100,
      wobble: 0.3,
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

/** Wave-conforming surf skirts hugging the base of every sea stack and headland spire. */
export function createSurf({ rocks, seed = 9 } = {}) {
  const rng = mulberry(seed);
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
      uShoal: { value: new THREE.Color('#4fc3c0') },
      uTint: { value: new THREE.Color(PAL.sky.sea) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorld;
      varying float vCrest;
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
        float rNorm = length(uv - 0.5) * 2.0;
        // Surge up the rock foot so white water climbs the wet stone face
        float runUp = smoothstep(0.66, 0.26, rNorm) * 1.45;
        wp.y = h + 0.36 + runUp;
        vWorld = wp.xyz;
        vCrest = h;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec2 vUv;
      varying vec3 vWorld;
      varying float vCrest;
      uniform float uTime;
      uniform vec3 uColor, uShoal, uTint;
      float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
      void main() {
        vec2 uv = vUv - 0.5;
        float r0 = length(uv) * 2.0;
        if (r0 > 0.99) discard;
        float ang = atan(uv.y, uv.x);
        float n1 = noise(vWorld.xz * 0.09 + uTime * 0.16);
        float n2 = noise(vWorld.xz * 0.28 - uTime * 0.24);
        float n3 = noise(vWorld.xz * 0.65 + vec2(uTime * 0.18, -uTime * 0.15));
        float n = n1 * 0.45 + n2 * 0.35 + n3 * 0.20;
        float pulse = 0.03 * sin(uTime * 1.3 + ang * 3.0);
        float rWarp = r0 + (n - 0.5) * 0.18 + sin(ang * 6.0 + n1 * 4.5) * 0.045 + pulse;

        // Inner collar wrapping the irregular rock waterline (r0 ~ 0.25..0.64)
        float innerCollar = smoothstep(0.18, 0.38, rWarp) * smoothstep(0.68, 0.46, rWarp);
        // Primary lacy breaker ring outside the rock foot (r0 ~ 0.52..0.76)
        float mainBreaker = smoothstep(0.48, 0.60, rWarp) * smoothstep(0.78, 0.63, rWarp) * (0.65 + 0.55 * smoothstep(0.35, 0.75, n2));
        // Secondary outer surge ring (r0 ~ 0.72..0.90)
        float outerRipple = smoothstep(0.70, 0.79, rWarp) * smoothstep(0.92, 0.81, rWarp) * 0.60 * smoothstep(0.32, 0.72, n1);
        // Turquoise shoal water glow around the submerged rock shelf
        float shoal = smoothstep(0.22, 0.45, r0) * smoothstep(0.95, 0.55, r0) * 0.48;

        float falloff = smoothstep(0.99, 0.74, r0);
        float foamMask = clamp((innerCollar * 1.15 + mainBreaker * 0.95 + outerRipple) * (0.55 + 0.65 * n), 0.0, 1.0) * falloff;
        float alpha = clamp(foamMask * 0.92 + shoal * falloff * 0.55, 0.0, 0.95);
        vec3 baseCol = mix(uTint, uShoal, smoothstep(0.25, 0.75, n1 + shoal));
        vec3 col = mix(baseCol, uColor, clamp(foamMask * 1.25, 0.0, 1.0));
        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }
    `,
  });

  const padGeo = new THREE.PlaneGeometry(1, 1, 18, 18);
  padGeo.rotateX(-Math.PI / 2);

  rocks.traverse((o) => {
    if (!o.isMesh) return;
    const wlR = (o.geometry.userData?.waterlineRadius ?? 12) * o.scale.x;
    const pad = new THREE.Mesh(padGeo, mat);
    pad.scale.setScalar(Math.max(26, wlR * 4.8));
    pad.position.set(o.position.x, 0.0, o.position.z);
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
