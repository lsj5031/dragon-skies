import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL } from '../palette.js';
import { clamp, smoothstep, lerp, mulberry } from '../dragon/util.js';
import { PLACES } from './places.js';

/**
 * The continent.
 *
 * The coastline is a hand-traced polygon of the illustrated map, not a union of
 * blobs: an ice lobe in the north-west joined by an isthmus to the desert, a
 * mountain spine down the middle, the Mud Kingdom bulging east, rainforest
 * across the south, and a pointed peninsula running north-east. The polygon is
 * turned into a signed distance field, ragged with noise, and that field drives
 * the shoreline, the beaches and the tree line. Height comes from ridged noise
 * masked to the spine, the ice shelf, the dunes and the Jade Mountain.
 */

export const MAP_BOUNDS = { x0: -880, z0: -920, w: 1760, h: 1840 };
const SEED = 7;

/** coastline, clockwise, in world units; -z is north */
const COAST = [
  [-660, -570], [-740, -500], [-700, -430], [-760, -360], [-690, -300],
  [-720, -230], [-640, -180], [-600, -120], [-540, -40],
  [-560, 60], [-600, 140], [-540, 220], [-560, 300], [-500, 360],
  [-470, 450], [-380, 500], [-320, 470], [-240, 520], [-160, 560],
  [-70, 600], [40, 650], [140, 620], [240, 660], [330, 610],
  [400, 640], [450, 590], [480, 540], [520, 470], [575, 430],
  [615, 350], [670, 300], [705, 220], [660, 150], [712, 90],
  [690, 20], [726, -60], [658, -120], [600, -140], [560, -210],
  [610, -260], [680, -320], [770, -420], [660, -470], [540, -440],
  [430, -480], [320, -500], [200, -460], [110, -420], [40, -380],
  [-40, -430], [-120, -400], [-200, -450], [-280, -410], [-340, -450],
  [-400, -400], [-450, -470], [-520, -520], [-600, -545],
];

/** the Kingdom of the Sea, as a chain of islets east of the Mud Kingdom */
const ISLETS = [
  { x: 790, z: -40, rx: 30, rz: 38 },
  { x: 822, z: 60, rx: 26, rz: 34 },
  { x: 800, z: 158, rx: 34, rz: 40 },
  { x: 736, z: 248, rx: 24, rz: 30 },
];

// The river is sampled off a spline with a slow lateral meander, so it curves
// like water instead of running as a straight band across the map.
const RIVER_CTRL = [
  [24, -220], [82, -182], [140, -142], [190, -98], [242, -56], [298, -18],
  [358, 16], [422, 44], [490, 62], [558, 78], [622, 94], [688, 112],
];
const RIVER = (() => {
  const curve = new THREE.CatmullRomCurve3(RIVER_CTRL.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const n = 56;
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t);
    const nx = -tan.z, nz = tan.x;
    const meander = Math.sin(t * Math.PI * 2.7 + 0.4) * 2.8;
    const flare = 1 + 0.9 * Math.pow(smoothstep(0.84, 1.0, t), 1.5);
    const w = (2.4 + 5.2 * t) * flare * smoothstep(0.0, 0.07, t);
    out.push([p.x + nx * meander, p.z + nz * meander, w]);
  }
  return out;
})();

// ---------------------------------------------------------------- noise
function hash2(i, j) {
  const n = Math.sin(i * 127.1 + j * 311.7 + SEED * 74.7) * 43758.5453;
  return n - Math.floor(n);
}
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
function fbm(x, y, oct = 4) {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) {
    s += a * vnoise(x * f + i * 19.3, y * f - i * 7.7);
    f *= 2.03;
    a *= 0.5;
  }
  return s;
}
function ridge(x, y, oct = 4) {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) {
    const v = 1 - Math.abs(vnoise(x * f + i * 5.1, y * f + i * 11.9) * 2 - 1);
    s += a * v * v;
    f *= 2.07;
    a *= 0.52;
  }
  return clamp(s * 1.35, 0, 1);
}
const gauss = (x, z, cx, cz, r) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));

// ---------------------------------------------------------------- coastline
function polyDist(x, z) {
  let best = 1e9;
  for (let i = 0; i < COAST.length; i++) {
    const [ax, az] = COAST[i];
    const [bx, bz] = COAST[(i + 1) % COAST.length];
    const vx = bx - ax, vz = bz - az;
    const len2 = vx * vx + vz * vz || 1;
    const u = clamp(((x - ax) * vx + (z - az) * vz) / len2, 0, 1);
    const dx = x - (ax + vx * u), dz = z - (az + vz * u);
    const d = dx * dx + dz * dz;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}
function inPoly(x, z) {
  let hit = false;
  for (let i = 0, j = COAST.length - 1; i < COAST.length; j = i++) {
    const [xi, zi] = COAST[i];
    const [xj, zj] = COAST[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit;
  }
  return hit;
}

function landness(x, z) {
  const d = polyDist(x, z);
  const signed = inPoly(x, z) ? d : -d;
  const ragged = (fbm(x * 0.012, z * 0.012, 4) - 0.5) * 46;
  let L = smoothstep(-10, 46, signed + ragged);
  // islets
  for (const s of ISLETS) {
    const u = (x - s.x) / s.rx, v = (z - s.z) / s.rz;
    const e = Math.sqrt(u * u + v * v);
    L = Math.max(L, smoothstep(1.05, 0.72, e));
  }
  return clamp(L, 0, 1);
}

const iceAt = (x, z) => clamp(gauss(x, z, -520, -340, 330) + gauss(x, z, -600, -180, 210) * 0.8, 0, 1);
const sandAt = (x, z) => clamp(gauss(x, z, -410, 190, 280) + gauss(x, z, -450, 420, 170) * 0.8, 0, 1);
const rainAt = (x, z) => clamp(gauss(x, z, 90, 470, 360) + gauss(x, z, 340, 420, 210) * 0.8, 0, 1);
const mudAt = (x, z) => clamp(gauss(x, z, 580, 160, 220) + gauss(x, z, 660, 20, 170), 0, 1);
const spineAt = (x, z) =>
  clamp(gauss(x, z, -40, -330, 230) + gauss(x, z, 0, -140, 200) +
    gauss(x, z, 40, 60, 160) * 0.9 + gauss(x, z, -80, 210, 150) * 0.55, 0, 1.05);
const jadeAt = (x, z) => gauss(x, z, -96, 206, 105);

function riverDistance(x, z) {
  let best = 1e9, bestW = 2;
  for (let i = 1; i < RIVER.length; i++) {
    const [ax, az, aw] = RIVER[i - 1];
    const [bx, bz, bw] = RIVER[i];
    const vx = bx - ax, vz = bz - az;
    const len2 = vx * vx + vz * vz || 1;
    const u = clamp(((x - ax) * vx + (z - az) * vz) / len2, 0, 1);
    const px = ax + vx * u, pz = az + vz * u;
    const d = Math.hypot(x - px, z - pz);
    if (d < best) { best = d; bestW = lerp(aw, bw, u); }
  }
  return { d: best, w: bestW };
}

function sampleHeight(x, z) {
  const L = landness(x, z);
  const shore = smoothstep(0.0, 0.30, L);
  const inland = smoothstep(0.16, 0.56, L);

  let h = -26 + shore * 29;                        // sea floor -> shoreline at ~3
  h += inland * (2 + 9 * fbm(x * 0.0072, z * 0.0072, 4));

  const spine = spineAt(x, z) * inland;
  h += spine * (12 + 158 * (0.20 + 0.80 * ridge(x * 0.0058, z * 0.0058, 5)));
  h += spine * 14 * ridge(x * 0.021, z * 0.021, 3);
  // crumple: fine ridges so the range does not read as poured clay
  h += (ridge(x * 0.038, z * 0.038, 3) - 0.35) * (1.0 + spine * 7.0 + iceAt(x, z) * 3.2) * inland;

  const ice = iceAt(x, z) * inland;
  h += ice * (34 + 42 * ridge(x * 0.0085, z * 0.0085, 4));

  const jade = jadeAt(x, z) * inland;
  h += jade * (24 + 88 * Math.pow(ridge(x * 0.012, z * 0.012, 3), 1.3));

  const sand = sandAt(x, z) * inland;
  h += sand * (Math.sin(x * 0.021 + Math.sin(z * 0.012) * 2.2) * 3.6 + Math.sin(z * 0.033 + 1.3) * 1.6);

  // The channel is carved wider than the water: at this mesh resolution a
  // 4 m stream falls between grid lines and the carve aliases into pits, which
  // is what left the water ribbon floating over un-carved ground.
  const r = riverDistance(x, z);
  const cw = Math.max(r.w * 1.6, 14);
  if (r.w > 0.01 && r.d < cw) h -= Math.pow(1 - r.d / cw, 2) * 5 * inland;

  h += inland * (fbm(x * 0.028, z * 0.028, 3) - 0.5) * 3.0;
  return h;
}

// ---------------------------------------------------------------- colours
const C = {
  grass: new THREE.Color(PAL.map.grass),
  grassDark: new THREE.Color(PAL.map.grassDark),
  forest: new THREE.Color(PAL.map.forest),
  rock: new THREE.Color(PAL.map.rock),
  snow: new THREE.Color(PAL.map.snow),
  ice: new THREE.Color(PAL.map.ice),
  sand: new THREE.Color(PAL.map.sand),
  dune: new THREE.Color(PAL.map.dune),
  mud: new THREE.Color(PAL.map.mud),
  rainforest: new THREE.Color(PAL.map.rainforest),
  beach: new THREE.Color(PAL.map.beach),
};

function paint(x, z, h, slope, out) {
  const ice = iceAt(x, z);
  const sand = sandAt(x, z);
  const rain = rainAt(x, z);
  const mud = mudAt(x, z);
  const n = fbm(x * 0.02, z * 0.02, 3);
  const n2 = fbm(x * 0.055, z * 0.055, 2);

  out.copy(C.grass).lerp(C.grassDark, clamp(n * 1.5 - 0.25, 0, 1) * 0.6);
  out.lerp(C.forest, smoothstep(0.38, 0.72, fbm(x * 0.017, z * 0.017, 3)) * 0.6);
  out.lerp(C.rainforest, smoothstep(0.25, 0.62, rain) * 0.9);
  out.lerp(C.mud, smoothstep(0.32, 0.70, mud) * 0.85);
  out.lerp(C.sand, smoothstep(0.28, 0.62, sand) * 0.92);
  out.lerp(C.dune, smoothstep(0.55, 0.92, sand) * 0.4 * (0.5 + 0.5 * Math.sin(x * 0.05 + z * 0.03)));

  // exposed rock on the steeps and above the tree line
  const rockW = smoothstep(0.55, 1.0, slope) * 0.85 + smoothstep(130, 176, h) * 0.6;
  out.lerp(C.rock, clamp(rockW, 0, 0.95));

  // snow only on the very tops; the ice lobe is permanent ice
  const snowW = smoothstep(168, 196, h);
  out.lerp(C.snow, clamp(snowW, 0, 0.95));
  out.lerp(C.ice, smoothstep(0.25, 0.65, ice) * 1.0);
  out.lerp(C.snow, smoothstep(0.82, 0.99, ice) * 0.30);

  // shoreline sand
  out.lerp(C.beach, smoothstep(5.0, 1.6, h));

  // damp sand along the river banks
  const rr = riverDistance(x, z);
  const cw = Math.max(rr.w * 1.6, 14);
  if (rr.d < cw * 1.3) {
    out.lerp(C.beach, smoothstep(cw * 1.3, cw * 0.85, rr.d) * 0.45);
  }

  const mottle = 0.90 + n * 0.16 + n2 * 0.05;
  out.multiplyScalar(mottle);
  return out;
}

// ---------------------------------------------------------------- entry
export function createMap({ quality = 'high' } = {}) {
  const seg = quality === 'low' ? 160 : 232;
  const N = seg + 1;
  const { x0, z0, w, h: d } = MAP_BOUNDS;
  const group = new THREE.Group();
  group.name = 'continent';

  const heights = new Float32Array(N * N);
  for (let j = 0; j < N; j++) {
    const z = z0 + (j / seg) * d;
    for (let i = 0; i < N; i++) {
      const x = x0 + (i / seg) * w;
      heights[j * N + i] = sampleHeight(x, z);
    }
  }

  function heightAt(x, z) {
    const fx = ((x - x0) / w) * seg;
    const fz = ((z - z0) / d) * seg;
    if (fx < 0 || fz < 0 || fx >= seg || fz >= seg) return -30;
    const i = Math.floor(fx), j = Math.floor(fz);
    const tx = fx - i, tz = fz - j;
    const a = heights[j * N + i], b = heights[j * N + i + 1];
    const c = heights[(j + 1) * N + i], e = heights[(j + 1) * N + i + 1];
    return lerp(lerp(a, b, tx), lerp(c, e, tx), tz);
  }

  const slopeAt = (x, z) => {
    const dx = heightAt(x + 2, z) - heightAt(x - 2, z);
    const dz = heightAt(x, z + 2) - heightAt(x, z - 2);
    return Math.hypot(dx, dz) / 4;
  };

  function biomeAt(x, z) {
    const y = heightAt(x, z);
    if (y < 1.6) return 'sea';
    if (iceAt(x, z) > 0.45) return 'ice';
    if (y > 168) return 'snow';
    if (sandAt(x, z) > 0.45) return 'sand';
    if (rainAt(x, z) > 0.36) return 'rainforest';
    if (mudAt(x, z) > 0.45) return 'mud';
    if (y > 110) return 'rock';
    return 'grass';
  }

  // ---- mesh
  const pos = new Float32Array(N * N * 3);
  const col = new Float32Array(N * N * 3);
  const tmpC = new THREE.Color();
  for (let j = 0; j < N; j++) {
    const z = z0 + (j / seg) * d;
    for (let i = 0; i < N; i++) {
      const x = x0 + (i / seg) * w;
      const k = j * N + i;
      const y = heights[k];
      pos[k * 3] = x;
      pos[k * 3 + 1] = y;
      pos[k * 3 + 2] = z;
      const slope = Math.min(1, (Math.abs(heightAt(x + 2, z) - heightAt(x - 2, z)) +
        Math.abs(heightAt(x, z + 2) - heightAt(x, z - 2))) / 8);
      paint(x, z, y, slope, tmpC);
      col[k * 3] = tmpC.r; col[k * 3 + 1] = tmpC.g; col[k * 3 + 2] = tmpC.b;
    }
  }
  const idx = new Uint32Array(seg * seg * 6);
  let p = 0;
  for (let j = 0; j < seg; j++) {
    for (let i = 0; i < seg; i++) {
      const a = j * N + i, b = a + 1, c = a + N, e = c + 1;
      idx[p++] = a; idx[p++] = c; idx[p++] = b;
      idx[p++] = b; idx[p++] = c; idx[p++] = e;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.97, metalness: 0.0,
  });
  // per-pixel grain: at 7 m between vertices the colours alone read as poured
  // clay, so a little world-space noise breaks up the smooth gradients
  terrainMat.customProgramCacheKey = () => 'terrain-grain-v1';
  terrainMat.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 vWPos;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n  vWPos = (modelMatrix * vec4(position, 1.0)).xyz;'
    );
    shader.fragmentShader = 'varying vec3 vWPos;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>',
      /* glsl */ `#include <color_fragment>
      {
        vec2 q = vWPos.xz;
        float broad = sin(q.x * 0.043 + sin(q.y * 0.031) * 1.7) * sin(q.y * 0.037 + 1.3);
        float mid = sin(q.x * 0.13 + q.y * 0.07) * sin(q.y * 0.17 - q.x * 0.05 + 2.1);
        float fine = sin(q.x * 0.61 + q.y * 0.37) * sin(q.y * 0.53 - q.x * 0.29);
        diffuseColor.rgb *= 1.0 + broad * 0.045 + mid * 0.028 + fine * 0.012;
        // valleys a touch cooler and darker than the ridges
        diffuseColor.rgb *= 0.955 + smoothstep(-10.0, 150.0, vWPos.y) * 0.05;
      }`
    );
  };
  const terrain = new THREE.Mesh(geo, terrainMat);
  terrain.name = 'terrain';
  terrain.frustumCulled = false;
  group.add(terrain);

  // ---- river / delta
  const ribPos = [];
  const ribIdx = [];
  for (let i = 0; i < RIVER.length; i++) {
    const [x, z, rw] = RIVER[i];
    const cw = Math.max(rw * 1.6, 14);
    const width = cw * 0.72;
    const [ax, az] = RIVER[Math.max(0, i - 1)];
    const [bx, bz] = RIVER[Math.min(RIVER.length - 1, i + 1)];
    const dx = bx - ax, dz = bz - az;
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len, nz = dx / len;
    // Sit the surface at the highest point of the valley rim. Any lower and the
    // interpolated bed pokes through the flat ribbon between cross-sections,
    // which reads as a chain of ponds instead of a river.
    let bank = -Infinity;
    for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const ca = Math.cos(a), sa = Math.sin(a);
      bank = Math.max(bank, heightAt(x + ca * width * 1.1, z + sa * width * 1.1));
    }
    const y = Math.max(1.0, bank - 0.28);
    ribPos.push(x + nx * width, y, z + nz * width, x - nx * width, y, z - nz * width);
    if (i > 0) {
      const a = (i - 1) * 2;
      ribIdx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const ribGeo = new THREE.BufferGeometry();
  ribGeo.setAttribute('position', new THREE.Float32BufferAttribute(ribPos, 3));
  ribGeo.setIndex(ribIdx);
  ribGeo.computeVertexNormals();
  const river = new THREE.Mesh(ribGeo, new THREE.MeshStandardMaterial({
    color: new THREE.Color(PAL.map.river), roughness: 0.16, metalness: 0.2,
    transparent: true, opacity: 0.86, side: THREE.DoubleSide,
  }));
  river.name = 'river';
  river.frustumCulled = false;
  group.add(river);

  // ---- forests
  const rng = mulberry(91);
  const treeGeo = (() => {
    const trunk = new THREE.CylinderGeometry(0.26, 0.4, 2.6, 5);
    trunk.translate(0, 1.3, 0);
    const trunkCols = new Float32Array(trunk.attributes.position.count * 3);
    for (let i = 0; i < trunkCols.length; i += 3) {
      trunkCols[i] = 0.30; trunkCols[i + 1] = 0.21; trunkCols[i + 2] = 0.15;
    }
    trunk.setAttribute('color', new THREE.BufferAttribute(trunkCols, 3));
    const c1 = new THREE.ConeGeometry(2.3, 5.8, 7);
    c1.translate(0, 4.6, 0);
    c1.setAttribute('color', new THREE.BufferAttribute(
      new Float32Array(c1.attributes.position.count * 3).fill(0.95), 3));
    const c2 = new THREE.ConeGeometry(1.6, 4.2, 7);
    c2.translate(0, 7.4, 0);
    c2.setAttribute('color', new THREE.BufferAttribute(
      new Float32Array(c2.attributes.position.count * 3).fill(1.0), 3));
    return mergeGeometries([trunk, c1, c2]);
  })();

  const treeCount = quality === 'low' ? 700 : 1700;
  const trees = new THREE.InstancedMesh(treeGeo, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.9, metalness: 0,
  }), treeCount);
  trees.name = 'forest';
  trees.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s3 = new THREE.Vector3();
  const v3 = new THREE.Vector3();
  const axisY = new THREE.Vector3(0, 1, 0);
  const tint = new THREE.Color();
  let placed = 0, attempts = 0;
  const isNearPlace = (x, z, pad) => PLACES.some((pl) => Math.hypot(x - pl.x, z - pl.z) < pl.r * 0.30 + pad);

  while (placed < treeCount && attempts < treeCount * 30) {
    attempts++;
    const x = x0 + rng() * w;
    const z = z0 + rng() * d;
    const y = heightAt(x, z);
    if (y < 4.2 || y > 132) continue;
    if (slopeAt(x, z) > 0.65) continue;
    const r = riverDistance(x, z);
    if (r.d < r.w + 4) continue;
    if (sandAt(x, z) > 0.52) continue;
    if (isNearPlace(x, z, 10)) continue;

    const ice = iceAt(x, z);
    const rain = rainAt(x, z);
    const mud = mudAt(x, z);
    const open = smoothstep(0.44, 0.68, fbm(x * 0.018, z * 0.018, 3));
    let chance = open * 0.9;
    if (rain > 0.36) chance = 0.96;
    else if (mud > 0.45) chance = 0.22;
    else if (ice > 0.45) chance = 0.22;
    if (rng() > chance) continue;

    let scl, cr, cg, cb;
    if (ice > 0.45) { scl = 0.5 + rng() * 0.35; cr = 0.48; cg = 0.62; cb = 0.66; }
    else if (rain > 0.36) { scl = 0.85 + rng() * 0.6; cr = 0.18; cg = 0.42; cb = 0.22; }
    else { scl = 0.6 + rng() * 0.55; cr = 0.26; cg = 0.50; cb = 0.24; }
    tint.setRGB(cr * (0.85 + rng() * 0.35), cg * (0.85 + rng() * 0.3), cb * (0.85 + rng() * 0.3));

    v3.set(x, y - 0.25, z);
    q.setFromAxisAngle(axisY, rng() * Math.PI * 2);
    s3.set(scl, scl * (0.85 + rng() * 0.4), scl);
    m4.compose(v3, q, s3);
    trees.setMatrixAt(placed, m4);
    trees.setColorAt(placed, tint);
    placed++;
  }
  trees.count = placed;
  trees.instanceMatrix.needsUpdate = true;
  if (trees.instanceColor) trees.instanceColor.needsUpdate = true;
  trees.frustumCulled = false;
  group.add(trees);

  // ---- scattered rock outcrops
  const rockCount = quality === 'low' ? 45 : 100;
  const rockGeo = new THREE.IcosahedronGeometry(1, 0);
  const rocks = new THREE.InstancedMesh(rockGeo, new THREE.MeshStandardMaterial({
    color: new THREE.Color(PAL.map.rock), roughness: 0.95, flatShading: true,
  }), rockCount);
  rocks.name = 'outcrops';
  let rp = 0, ra = 0;
  const rockTint = new THREE.Color();
  const e3 = new THREE.Euler();
  while (rp < rockCount && ra < rockCount * 20) {
    ra++;
    const x = x0 + rng() * w;
    const z = z0 + rng() * d;
    const y = heightAt(x, z);
    if (y < 3 || y > 170) continue;
    // the ice lobe is bare ice, not scattered boulders
    if (iceAt(x, z) > 0.42) continue;
    if (slopeAt(x, z) < 0.2) continue;
    const s = 1.4 + rng() * 3.8;
    v3.set(x, y + s * 0.3, z);
    q.setFromEuler(e3.set(rng() * 0.8, rng() * Math.PI * 2, rng() * 0.5));
    s3.set(s, s * (0.55 + rng() * 0.5), s);
    m4.compose(v3, q, s3);
    rocks.setMatrixAt(rp, m4);
    rockTint.setScalar(0.8 + rng() * 0.35);
    rocks.setColorAt(rp, rockTint);
    rp++;
  }
  rocks.count = rp;
  rocks.instanceMatrix.needsUpdate = true;
  if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
  rocks.frustumCulled = false;
  group.add(rocks);

  return {
    group,
    terrain,
    river,
    bounds: MAP_BOUNDS,
    heightAt,
    slopeAt,
    biomeAt,
    landness: (x, z) => landness(x, z) > 0.2,
    treeCount: placed,
    update() {},
  };
}
