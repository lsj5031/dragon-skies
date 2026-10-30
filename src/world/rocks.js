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

/** Flat foam pads hugging the base of every rock, so the sea eats the stone. */
export function createSurf({ rocks, seed = 9 } = {}) {
  const rng = mulberry(seed);
  const group = new THREE.Group();
  group.name = 'surf';

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(PAL.ocean.foam) },
      uTint: { value: new THREE.Color(PAL.sky.sea) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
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
        vec2 uv = vUv - 0.5;
        float ang = atan(uv.y, uv.x);
        float n = noise(vWorld.xz * 0.08 + uTime * 0.14) * 0.55 + noise(vWorld.xz * 0.26 - uTime * 0.22) * 0.45;
        float rWarp = length(uv) * 2.0 + (n - 0.5) * 0.22 + sin(ang * 5.0 + n * 4.0) * 0.04;
        // Inner splash ring hugging the rock base + outer secondary breaker ring
        float innerRing = smoothstep(0.24, 0.44, rWarp) * smoothstep(0.76, 0.48, rWarp);
        float outerRipple = smoothstep(0.62, 0.74, rWarp) * smoothstep(0.94, 0.78, rWarp) * 0.55;
        float falloff = smoothstep(1.0, 0.55, length(uv) * 2.0);
        float band = (innerRing + outerRipple) * falloff;
        float a = band * (0.42 + 0.52 * n);
        vec3 col = mix(uTint, uColor, smoothstep(0.18, 0.78, n + innerRing * 0.35));
        gl_FragColor = vec4(col, a * 0.88);
        #include <colorspace_fragment>
      }
    `,
  });

  rocks.traverse((o) => {
    if (!o.isMesh) return;
    const wlR = (o.geometry.userData?.waterlineRadius ?? 12) * o.scale.x;
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    pad.rotation.x = -Math.PI / 2;
    pad.scale.setScalar(Math.max(12, wlR * 3.1));
    pad.position.set(o.position.x, 0.55, o.position.z);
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
