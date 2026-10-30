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

  // ---- carve monotonically descending river gorge into heightfield ------
  // Without a monotonically descending bed, the spline crosses mountain spurs
  // where the terrain rises and falls, leaving a flat ribbon floating high in
  // the air across valleys or climbing uphill over ridges.
  const rCurve = new THREE.CatmullRomCurve3(RIVER_CTRL.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const rFineN = 180;
  const rFine = [];
  for (let i = 0; i < rFineN; i++) {
    const t = i / (rFineN - 1);
    const p = rCurve.getPoint(t);
    const tan = rCurve.getTangent(t);
    const nx = -tan.z, nz = tan.x;
    const meander = Math.sin(t * Math.PI * 2.7 + 0.4) * 2.8;
    const flare = 1 + 0.9 * Math.pow(smoothstep(0.84, 1.0, t), 1.5);
    const rw = (2.4 + 5.2 * t) * flare * smoothstep(0.0, 0.07, t);
    const rx = p.x + nx * meander, rz = p.z + nz * meander;
    rFine.push({ x: rx, z: rz, nx, nz, w: rw, t, rawH: heightAt(rx, rz), bedY: 0 });
  }
  // Smooth downstream envelope so the riverbed never climbs uphill
  let runY = Math.min(54, rFine[0].rawH - 2.2);
  for (let i = 0; i < rFineN; i++) {
    const f = rFine[i];
    const target = Math.min(f.rawH - 1.8, 54 * Math.pow(1 - f.t, 1.35) + 0.4);
    runY = Math.min(runY - 0.06, Math.max(0.35, target));
    f.bedY = runY;
  }
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 1; i < rFineN - 1; i++) {
      rFine[i].bedY = Math.min(rFine[i - 1].bedY - 0.03,
        0.25 * rFine[i - 1].bedY + 0.5 * rFine[i].bedY + 0.25 * rFine[i + 1].bedY);
    }
  }
  for (let j = 0; j < N; j++) {
    const z = z0 + (j / seg) * d;
    if (z < -280 || z > 180) continue;
    for (let i = 0; i < N; i++) {
      const x = x0 + (i / seg) * w;
      if (x < -40 || x > 760) continue;
      const k = j * N + i;
      const h0 = heights[k];
      if (h0 < 2.2) continue;
      let bestD = 1e9, bestF = null;
      for (let m = 0; m < rFineN; m++) {
        const f = rFine[m];
        const dist = Math.hypot(x - f.x, z - f.z);
        if (dist < bestD) { bestD = dist; bestF = f; }
      }
      if (!bestF) continue;
      const chW = Math.max(bestF.w * 2.7, 24.0);
      const valW = Math.max(bestF.w * 5.2, 64.0);
      if (bestD < valW) {
        const gorgeInland = smoothstep(2.2, 7.5, h0);
        let carvedH = h0;
        if (bestD <= chW) {
          const u = bestD / chW;
          carvedH = bestF.bedY + Math.pow(u, 3) * 0.9;
        } else {
          const s = Math.pow(smoothstep(chW, valW, bestD), 1.55);
          carvedH = lerp(bestF.bedY + 0.9, h0, s);
        }
        heights[k] = lerp(h0, Math.min(h0, carvedH), gorgeInland);
      }
    }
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
  terrainMat.customProgramCacheKey = () => 'terrain-grain-v2';
  terrainMat.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 vWPos;\nvarying vec3 vWNrm;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n  vWPos = (modelMatrix * vec4(position, 1.0)).xyz;\n  vWNrm = normalize(mat3(modelMatrix) * normal);'
    );
    shader.fragmentShader = 'varying vec3 vWPos;\nvarying vec3 vWNrm;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>',
      /* glsl */ `#include <color_fragment>
      {
        vec2 q = vWPos.xz;
        float broad = sin(q.x * 0.043 + sin(q.y * 0.031) * 1.7) * sin(q.y * 0.037 + 1.3);
        float mid = sin(q.x * 0.13 + q.y * 0.07) * sin(q.y * 0.17 - q.x * 0.05 + 2.1);
        float fine = sin(q.x * 0.61 + q.y * 0.37) * sin(q.y * 0.53 - q.x * 0.29);
        float steep = 1.0 - clamp(vWNrm.y, 0.0, 1.0);
        // Sedimentary rock stratification along steep cliffs and mountain faces
        float strata = sin(vWPos.y * 0.55 + broad * 2.4 + sin(q.x * 0.09 - q.y * 0.08) * 1.6);
        float cliffBand = smoothstep(0.18, 0.52, steep) * strata * 0.075;
        diffuseColor.rgb *= 1.0 + broad * 0.052 + mid * 0.032 + fine * 0.015 + cliffBand;
        // Warm golden sunlight grazing on upper slopes, cooler ambient shadow in deep valleys
        float alt = smoothstep(-8.0, 155.0, vWPos.y);
        diffuseColor.rgb *= vec3(0.945 + alt * 0.075, 0.950 + alt * 0.055, 0.965 + alt * 0.030);
      }`
    );
  };
  const terrain = new THREE.Mesh(geo, terrainMat);
  terrain.name = 'terrain';
  terrain.frustumCulled = false;
  group.add(terrain);

  // ---- river / delta: grounded 5-column ribbon inside the carved gorge
  const ribPos = [];
  const ribCol = [];
  const ribIdx = [];
  const cDeep = new THREE.Color('#1f6f8b');
  const cMid = new THREE.Color(PAL.map.river);
  const cBank = new THREE.Color('#78c6d4');
  const colsAcross = 5;
  for (let i = 0; i < rFine.length; i++) {
    const f = rFine[i];
    const width = Math.max(f.w * 1.38, 12.0);
    let hMax = f.bedY;
    for (const frac of [-1.05, -0.7, -0.35, 0, 0.35, 0.7, 1.05]) {
      hMax = Math.max(hMax, heightAt(f.x + f.nx * width * frac, f.z + f.nz * width * frac));
    }
    const yWater = Math.max(0.92, hMax + 0.95);
    for (let c = 0; c < colsAcross; c++) {
      const s = (c / (colsAcross - 1)) * 2 - 1; // -1 .. +1
      const wx = f.x + f.nx * width * s;
      const wz = f.z + f.nz * width * s;
      const edgeT = Math.abs(s);
      const wy = Math.max(heightAt(wx, wz) + 0.65, edgeT > 0.8 ? Math.max(0.85, yWater - 0.10) : yWater);
      ribPos.push(wx, wy, wz);
      const colMix = edgeT < 0.45
        ? cDeep.clone().lerp(cMid, edgeT / 0.45)
        : cMid.clone().lerp(cBank, (edgeT - 0.45) / 0.55 * 0.65);
      ribCol.push(colMix.r, colMix.g, colMix.b);
    }
    if (i > 0) {
      const base = (i - 1) * colsAcross;
      for (let c = 0; c < colsAcross - 1; c++) {
        const a = base + c, b = a + 1, d0 = a + colsAcross, d1 = d0 + 1;
        ribIdx.push(a, d0, b, b, d0, d1);
      }
    }
  }
  const ribGeo = new THREE.BufferGeometry();
  ribGeo.setAttribute('position', new THREE.Float32BufferAttribute(ribPos, 3));
  ribGeo.setAttribute('color', new THREE.Float32BufferAttribute(ribCol, 3));
  ribGeo.setIndex(ribIdx);
  ribGeo.computeVertexNormals();
  const river = new THREE.Mesh(ribGeo, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.14, metalness: 0.22,
    transparent: true, opacity: 0.90, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));
  river.name = 'river';
  river.frustumCulled = false;
  group.add(river);

  // ---- forests: 3-tier AO-shaded conifers
  const rng = mulberry(91);
  const treeGeo = (() => {
    const trunk = new THREE.CylinderGeometry(0.24, 0.42, 2.7, 6);
    trunk.translate(0, 1.35, 0);
    const trunkCols = new Float32Array(trunk.attributes.position.count * 3);
    for (let i = 0; i < trunkCols.length; i += 3) {
      trunkCols[i] = 0.28; trunkCols[i + 1] = 0.19; trunkCols[i + 2] = 0.13;
    }
    trunk.setAttribute('color', new THREE.BufferAttribute(trunkCols, 3));
    const paintCone = (geo, yMin, yMax, baseMul, topMul) => {
      const p = geo.attributes.position;
      const cols = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        const u = clamp((p.getY(i) - yMin) / Math.max(0.1, yMax - yMin), 0, 1);
        const shade = lerp(baseMul, topMul, smoothstep(0.0, 1.0, u));
        cols[i * 3] = shade * (0.96 + 0.08 * u);
        cols[i * 3 + 1] = shade;
        cols[i * 3 + 2] = shade * (1.02 - 0.06 * u);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    };
    const c1 = new THREE.ConeGeometry(2.45, 4.4, 8);
    c1.translate(0, 3.8, 0);
    paintCone(c1, 1.6, 6.0, 0.62, 0.94);
    const c2 = new THREE.ConeGeometry(1.90, 3.8, 8);
    c2.rotateY(0.38);
    c2.translate(0, 6.1, 0);
    paintCone(c2, 4.2, 8.0, 0.72, 1.02);
    const c3 = new THREE.ConeGeometry(1.25, 3.2, 8);
    c3.rotateY(0.76);
    c3.translate(0, 8.2, 0);
    paintCone(c3, 6.6, 9.8, 0.82, 1.12);
    return mergeGeometries([trunk, c1, c2, c3]);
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

  // ---- soft terrain-draped ground contact shadow for the hero dragon -----
  const shSeg = 8;
  const shadowGeo = new THREE.PlaneGeometry(1, 1, shSeg, shSeg);
  shadowGeo.rotateX(-Math.PI / 2);
  const shBasePos = shadowGeo.attributes.position.array.slice();
  const shadowMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: {
      uOpacity: { value: 0.35 },
      uFold: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform float uFold;
      varying vec2 vUv;
      void main() {
        // Anisotropic dragon silhouette: wider across wings when flying, compact oval when perched
        vec2 p = vUv;
        float wingSpan = mix(1.0, 0.52, uFold);
        float body = exp(-dot(vec2(p.x * 2.6, p.y * 1.15), vec2(p.x * 2.6, p.y * 1.15)) * 2.4);
        float wings = exp(-pow(p.x / wingSpan, 2.0) * 2.2 - pow((p.y - 0.06) * 2.4, 2.0) * 2.2) * (1.0 - 0.55 * uFold);
        float a = clamp(max(body, wings * 0.85) * smoothstep(1.0, 0.25, length(p)), 0.0, 1.0);
        gl_FragColor = vec4(0.06, 0.08, 0.11, a * uOpacity);
      }
    `,
  });
  const dragonShadow = new THREE.Mesh(shadowGeo, shadowMat);
  dragonShadow.name = 'dragonShadow';
  dragonShadow.frustumCulled = false;
  dragonShadow.renderOrder = 1;
  group.add(dragonShadow);

  function updateShadow(dragon) {
    const f = dragon?.instance?.flight ?? dragon?.state;
    if (!f || !f.position) {
      dragonShadow.visible = false;
      return;
    }
    const px = f.position.x, py = f.position.y, pz = f.position.z;
    const gCenter = heightAt(px, pz);
    const agl = Math.max(0, py - gCenter);
    if (gCenter < 0.6 || agl > 85) {
      dragonShadow.visible = false;
      return;
    }
    dragonShadow.visible = true;
    const fold = dragon?.instance?.flight?.controls?.wingFold ?? (f.perched ? 0.94 : 0.0);
    shadowMat.uniforms.uFold.value = fold;
    shadowMat.uniforms.uOpacity.value = (0.44 - 0.26 * smoothstep(2.0, 55.0, agl)) *
      smoothstep(85.0, 35.0, agl) * smoothstep(0.6, 2.4, gCenter);
    const heading = f.heading ?? 0;
    const ch = Math.cos(heading), sh = Math.sin(heading);
    const rx = lerp(7.8, 5.2, fold) + clamp(agl * 0.06, 0, 2.5);
    const rz = lerp(6.8, 5.8, fold) + clamp(agl * 0.05, 0, 2.0);
    // Offset slightly away from sun direction with altitude
    const ox = px - clamp(agl * 0.16, 0, 5.0);
    const oz = pz - clamp(agl * 0.10, 0, 3.2);
    const posAttr = shadowGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const lx = shBasePos[i * 3] * rx;
      const lz = shBasePos[i * 3 + 2] * rz;
      const wx = ox + lx * ch + lz * sh;
      const wz = oz - lx * sh + lz * ch;
      const wy = Math.max(0.85, heightAt(wx, wz) + 0.16);
      posAttr.setXYZ(i, wx, wy, wz);
    }
    posAttr.needsUpdate = true;
  }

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
    updateShadow,
    update() {},
  };
}
