import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL } from '../palette.js';
import { clamp, smoothstep, lerp, mulberry } from '../dragon/util.js';
import { PLACES } from './places.js';
import { getRockPbrTextures } from '../rendering/environment.js';
import { createCoastalBoulders } from './coastal-boulders.js';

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

// The river is sampled off a spline with natural S-curve valley meanders and
// pool-riffle width modulation, passing cleanly under the Diamond Spray bridge.
const RIVER_CTRL = [
  [24, -220], [76, -194], [130, -126], [194, -110], [252, -36], [318, -30],
  [376, 36], [444, 22], [520, 86], [590, 68], [648, 114], [700, 108],
];
function sampleRiverSpec(curve, t) {
  const p = curve.getPoint(t);
  const tan = curve.getTangent(t);
  const nx = -tan.z, nz = tan.x;
  const bridgePin = 1.0 - 0.78 * Math.exp(-(((t - 0.73) / 0.075) ** 2));
  const meander = (Math.sin(t * Math.PI * 5.0 + 0.35) * 13.5 + Math.sin(t * Math.PI * 11.0 - 0.7) * 3.8) * bridgePin;
  const flare = 1 + 1.05 * Math.pow(smoothstep(0.80, 1.0, t), 1.45);
  const poolRiffle = 0.86 + 0.28 * Math.sin(t * Math.PI * 9.0 + 0.6) + 0.16 * Math.cos(t * Math.PI * 5.0);
  const w = (2.6 + 5.8 * Math.pow(t, 0.88)) * poolRiffle * flare * smoothstep(0.0, 0.06, t);
  return { x: p.x + nx * meander, z: p.z + nz * meander, nx, nz, w, t };
}
const RIVER = (() => {
  const curve = new THREE.CatmullRomCurve3(RIVER_CTRL.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const n = 72;
  const out = [];
  for (let i = 0; i < n; i++) {
    const s = sampleRiverSpec(curve, i / (n - 1));
    out.push([s.x, s.z, s.w]);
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
  // Natural alpine rock summit terrace beneath Queen Scarlet's Palace (-128, -322)
  // so the western edge of the 50x38m fortress sits on a craggy rock shoulder at ~166m
  // without raising the central keep's summit elevation (~169m).
  const scarletPad = gauss(x, z, -134, -322, 38) * inland;
  const terraceH = 165.5 + 4.5 * ridge(x * 0.028, z * 0.028, 3);
  if (scarletPad > 0.01 && h < terraceH) {
    h = lerp(h, terraceH, Math.min(1, scarletPad * 1.15));
  }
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
  const scarletRock = gauss(x, z, -134, -322, 56) * 0.65;
  const rockW = smoothstep(0.55, 1.0, slope) * 0.85 + smoothstep(130, 176, h) * 0.6 + scarletRock;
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
  const rFineN = 200;
  const rFine = [];
  for (let i = 0; i < rFineN; i++) {
    const t = i / (rFineN - 1);
    const s = sampleRiverSpec(rCurve, t);
    rFine.push({ ...s, rawH: heightAt(s.x, s.z), bedY: 0 });
  }
  // Smooth downstream envelope so the riverbed never climbs uphill
  let runY = Math.min(54, rFine[0].rawH - 2.2);
  for (let i = 0; i < rFineN; i++) {
    const f = rFine[i];
    const target = Math.min(f.rawH - 1.8, 54 * Math.pow(1 - f.t, 1.35) + 0.4);
    runY = Math.min(runY - 0.055, Math.max(0.35, target));
    f.bedY = runY;
  }
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 1; i < rFineN - 1; i++) {
      rFine[i].bedY = Math.min(rFine[i - 1].bedY - 0.025,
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
      const chW = Math.max(bestF.w * 1.85, 14.5);
      const valW = Math.max(bestF.w * 4.8, 56.0);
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
  const pos = [];
  const col = [];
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
      // Two scales of grain: the painted field alone is a smooth plastic sheet.
      const grain = 0.90 + 0.18 * fbm(x * 0.34, z * 0.34, 2)
        + 0.06 * fbm(x * 1.9, z * 1.9, 1);
      col[k * 3] = tmpC.r * grain;
      col[k * 3 + 1] = tmpC.g * grain;
      col[k * 3 + 2] = tmpC.b * grain;
    }
  }
  // Retain the original smooth normal field. Recomputing area-weighted normals
  // across mixed-resolution cells would give their edges alternating dark tips.
  const baseIdx = [];
  for (let j = 0; j < seg; j++) {
    for (let i = 0; i < seg; i++) {
      const a = j * N + i, b = a + 1, c = a + N, e = c + 1;
      baseIdx.push(a, c, b, b, c, e);
    }
  }
  const normalGeo = new THREE.BufferGeometry();
  normalGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  normalGeo.setIndex(baseIdx);
  normalGeo.computeVertexNormals();
  const normals = Array.from(normalGeo.attributes.normal.array);
  normalGeo.dispose();

  // Resolve the steep coastal cells against the same bilinear surface used by
  // heightAt. Keep the heightfield (and all placement/collision queries) intact.
  // Shared edge samples and a transition fan prevent cracks at coarse cells.
  const shoreCells = new Uint8Array(seg * seg);
  for (let j = 0; j < seg; j++) {
    for (let i = 0; i < seg; i++) {
      const a = j * N + i;
      const hs = [heights[a], heights[a + 1], heights[a + N], heights[a + N + 1]];
      const x = x0 + (i + 0.5) / seg * w, z = z0 + (j + 0.5) / seg * d;
      const L = landness(x, z);
      shoreCells[j * seg + i] = Math.min(...hs) < 24 && Math.max(...hs) > -12
        && L > 0 && L < 0.85 ? 1 : 0;
    }
  }
  // Soften only the coastal normal field over one cell. This removes the
  // alternating grid-diagonal lighting wedges without moving solid ground.
  const baseNormals = normals.slice();
  const shoreNormal = new THREE.Vector3();
  for (let j = 1; j < seg; j++) {
    for (let i = 1; i < seg; i++) {
      if (![shoreCells[j * seg + i], shoreCells[j * seg + i - 1],
        shoreCells[(j - 1) * seg + i], shoreCells[(j - 1) * seg + i - 1]].some(Boolean)) continue;
      shoreNormal.set(0, 0, 0);
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          const k = ((j + dz) * N + i + dx) * 3;
          const weight = (dx === 0 ? 2 : 1) * (dz === 0 ? 2 : 1);
          shoreNormal.x += baseNormals[k] * weight;
          shoreNormal.y += baseNormals[k + 1] * weight;
          shoreNormal.z += baseNormals[k + 2] * weight;
        }
      }
      shoreNormal.normalize().toArray(normals, (j * N + i) * 3);
    }
  }
  const divisions = 2;
  const samples = new Map();
  const vertexAt = (u, v) => {
    if (u % divisions === 0 && v % divisions === 0) return v / divisions * N + u / divisions;
    const key = v * (seg * divisions + 1) + u;
    if (samples.has(key)) return samples.get(key);
    const x = x0 + u / (seg * divisions) * w;
    const z = z0 + v / (seg * divisions) * d;
    const y = heightAt(x, z);
    const k = pos.length / 3;
    pos.push(x, y, z);
    const i = Math.floor(u / divisions), j = Math.floor(v / divisions);
    const tx = u / divisions - i, tz = v / divisions - j;
    const a = j * N + i, b = a + 1, c = a + N, e = c + 1;
    const n = new THREE.Vector3();
    for (let axis = 0; axis < 3; axis++) {
      col.push(lerp(lerp(col[a * 3 + axis], col[b * 3 + axis], tx),
        lerp(col[c * 3 + axis], col[e * 3 + axis], tx), tz));
      n.setComponent(axis, lerp(lerp(normals[a * 3 + axis], normals[b * 3 + axis], tx),
        lerp(normals[c * 3 + axis], normals[e * 3 + axis], tx), tz));
    }
    n.normalize();
    normals.push(n.x, n.y, n.z);
    samples.set(key, k);
    return k;
  };
  const idx = [];
  for (let j = 0; j < seg; j++) {
    for (let i = 0; i < seg; i++) {
      const a = j * N + i, b = a + 1, c = a + N, e = c + 1;
      const u = i * divisions, v = j * divisions;
      if (shoreCells[j * seg + i]) {
        for (let dz = 0; dz < divisions; dz++) {
          for (let dx = 0; dx < divisions; dx++) {
            const aa = vertexAt(u + dx, v + dz), bb = vertexAt(u + dx + 1, v + dz);
            const cc = vertexAt(u + dx, v + dz + 1), ee = vertexAt(u + dx + 1, v + dz + 1);
            idx.push(aa, cc, bb, bb, cc, ee);
          }
        }
      } else {
        const edges = [
          j > 0 && shoreCells[(j - 1) * seg + i],
          i < seg - 1 && shoreCells[j * seg + i + 1],
          j < seg - 1 && shoreCells[(j + 1) * seg + i],
          i > 0 && shoreCells[j * seg + i - 1],
        ];
        if (!edges.some(Boolean)) {
          idx.push(a, c, b, b, c, e);
          continue;
        }
        const corners = [[u, v], [u + divisions, v], [u + divisions, v + divisions], [u, v + divisions]];
        const ring = [];
        for (let edge = 0; edge < 4; edge++) {
          const start = corners[edge], end = corners[(edge + 1) % 4];
          const steps = edges[edge] ? divisions : 1;
          for (let s = 0; s < steps; s++) {
            ring.push(vertexAt(lerp(start[0], end[0], s / steps), lerp(start[1], end[1], s / steps)));
          }
        }
        const center = vertexAt(u + divisions / 2, v + divisions / 2);
        for (let k = 0; k < ring.length; k++) idx.push(center, ring[(k + 1) % ring.length], ring[k]);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(idx);
  geo.computeBoundingSphere();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.97, metalness: 0.0,
  });
  // One world-meter bank material, not more smoothing or uniform grain.
  // Share the settled CC0 rock textures; leave inland lighting untouched.
  terrainMat.customProgramCacheKey = () => 'terrain-bank-pbr-v11-shelf';
  const bankTextures = getRockPbrTextures();
  terrainMat.onBeforeCompile = (shader) => {
    shader.uniforms.uBankTexture = { value: bankTextures.diffuse };
    shader.uniforms.uBankNormal = { value: bankTextures.normalGL };
    shader.uniforms.uBankArm = { value: bankTextures.arm };
    shader.uniforms.uShoreGround = { value: shoreHeight };
    shader.uniforms.uShoreBounds = { value: new THREE.Vector4(x0, z0, w, d) };
    shader.uniforms.uShoreSize = { value: N };
    // Live A/B handle: 0 restores the pre-119 ground exactly.
    shader.uniforms.uGrain = terrainMat.userData.grain ??= { value: 1.0 };
    shader.vertexShader = 'uniform sampler2D uShoreGround;\nuniform vec4 uShoreBounds;\nuniform float uShoreSize;\nvarying float vShoreContact;\nvarying vec3 vWPos;\nvarying vec3 vWNrm;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vWPos = (modelMatrix * vec4(position, 1.0)).xyz;
      vWNrm = normalize(mat3(modelMatrix) * normal);
      vec2 shoreUv = (vWPos.xz - uShoreBounds.xy) / uShoreBounds.zw;
      vShoreContact = texture2D(uShoreGround, (shoreUv * (uShoreSize - 1.0) + 0.5) / uShoreSize).b;`
    );
    shader.fragmentShader = /* glsl */ `
      uniform sampler2D uBankTexture, uBankNormal, uBankArm, uShoreGround;
      uniform vec4 uShoreBounds;
      uniform float uShoreSize;
      uniform float uGrain;
      varying float vShoreContact;
      varying vec3 vWPos, vWNrm;
      vec2 bankUv;
      float bank, bankWet, sandWet, contactWet;
      // Three's derivative tangent-frame construction, for world projection
      // without UV attributes, vertex tangents or any geometric displacement.
      mat3 bankFrame(vec3 eye, vec3 n, vec2 uv) {
        vec3 q0 = dFdx(eye), q1 = dFdy(eye);
        vec2 st0 = dFdx(uv), st1 = dFdy(uv);
        vec3 p1 = cross(q1, n), p0 = cross(n, q0);
        vec3 t = p1 * st0.x + p0 * st1.x;
        vec3 b = p1 * st0.y + p0 * st1.y;
        float scale = inversesqrt(max(max(dot(t, t), dot(b, b)), 1e-12));
        return mat3(t * scale, b * scale, n);
      }
    ` + shader.fragmentShader.replace(
      '#include <color_fragment>',
      /* glsl */ `#include <color_fragment>
      {
        vec2 q = vWPos.xz;
        float broad = sin(q.x * 0.043 + sin(q.y * 0.031) * 1.7) * sin(q.y * 0.037 + 1.3);
        float mid = sin(q.x * 0.13 + q.y * 0.07) * sin(q.y * 0.17 - q.x * 0.05 + 2.1);
        float fine = sin(q.x * 0.61 + q.y * 0.37) * sin(q.y * 0.53 - q.x * 0.29);
        float steep = 1.0 - clamp(vWNrm.y, 0.0, 1.0);
        float sediment = smoothstep(1.04, 1.30, diffuseColor.r / max(diffuseColor.g, 0.001));
        float coastBank = vShoreContact * sediment * (1.0 - smoothstep(14.0, 30.0, vWPos.y));
        bank = coastBank;
        // Keep this material study on the western cove, not every biome.
        bank *= 1.0 - smoothstep(0.55, 1.0,
          length((q - vec2(-490.0, 350.0)) / vec2(180.0, 170.0)));
        // A tile spans 12 world meters. The same projection drives colour,
        // normal and roughness, so the material has one consistent scale.
        bankUv = vec2(q.x * 0.65 + q.y * 0.76,
          vWPos.y * 0.90 + q.y * 0.26 - q.x * 0.30) / 12.0;
        bankWet = 0.0;
        // Sedimentary rock stratification along steep cliffs and mountain faces
        float strata = sin(vWPos.y * 0.55 + broad * 2.4 + sin(q.x * 0.09 - q.y * 0.08) * 1.6);
        float cliffBand = smoothstep(0.18, 0.52, steep) * strata * 0.075 * (1.0 - coastBank);
        diffuseColor.rgb *= 1.0 + broad * 0.052 + mid * 0.032 + fine * 0.015 + cliffBand;
        // Retain the previous bank treatment outside this local sample.
        if (coastBank - bank > 0.001) {
          vec2 oldUv = vec2(q.x * 0.65 + q.y * 0.76,
            vWPos.y * 0.80 + q.y * 0.40 - q.x * 0.46) * 0.085;
          float oldMineral = dot(texture2D(uBankTexture, oldUv).rgb, vec3(0.299, 0.587, 0.114));
          diffuseColor.rgb *= mix(1.0, 0.74 + oldMineral * 0.80, (coastBank - bank) * 0.80);
        }
        if (bank > 0.001) {
          float mineral = dot(texture2D(uBankTexture, bankUv).rgb, vec3(0.299, 0.587, 0.114));
          vec3 sedimentColor = vec3(0.34, 0.29, 0.22) * (0.70 + mineral * 1.40);
          diffuseColor.rgb = mix(diffuseColor.rgb, sedimentColor, bank * 0.72);
          bankWet = bank * (1.0 - smoothstep(2.6, 6.0 + mineral * 2.0, vWPos.y));
        }
        float deposit = smoothstep(-0.45, 0.65, broad * 0.65 + mid * 0.35);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.68, 0.73, 0.78),
          coastBank * deposit * 0.46);
        // A stylised tide/spray zone reaches above the water; its upper edge
        // is soft and tied to the same world-space sediment field.
        float wetShore = 1.0 - smoothstep(1.8, 9.5 + broad * 1.8 + mid * 0.8, vWPos.y);
        // The tide leaves a narrow, ragged wet strip right at the waterline.
        // A soft gradient alone reads as matte sand, so this edge carries the
        // darkening and the gloss while the dry beach above it stays pale.
        float tideEdge = broad * 0.9 + mid * 1.4
          + sin(q.x * 0.23 + q.y * 0.19) * sin(q.y * 0.17 - q.x * 0.13) * 0.8;
        sandWet = (1.0 - smoothstep(0.30, 2.10 + tideEdge, vWPos.y))
          * vShoreContact * smoothstep(0.45, 0.80, vWNrm.y);
        // Where the last wave actually reached. The shore heightfield is too
        // coarse to carry a 2 m band in world height, so the contact comes
        // from baked distance-to-water, packed in the free alpha channel.
        vec2 contactUv = (vWPos.xz - uShoreBounds.xy) / uShoreBounds.zw;
        float waterline = texture2D(uShoreGround,
          (contactUv * (uShoreSize - 1.0) + 0.5) / uShoreSize).a;
        // Alpha packs 40 m of distance linearly, so the band is sized in
        // meters here instead of in texture thresholds.
        float waterDist = (1.0 - waterline) * 40.0;
        // 7 m, not 14: the band should hug the waterline instead of reaching
        // into the grass as a mud wash (accept pass 139).
        contactWet = (1.0 - smoothstep(1.5, 7.0, waterDist)) * vShoreContact;
        float contactLine = (1.0 - smoothstep(0.0, 3.5, waterDist)) * vShoreContact;
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.52, 0.53, 0.51), contactWet * 0.85);
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.74, 0.76, 0.74), contactLine * 0.70);
        float inlandDamp = (1.0 - smoothstep(1.1, 5.5, vWPos.y)) * smoothstep(-3.0, 0.6, vWPos.y);
        vec3 oldDamp = mix(vec3(1.0), vec3(0.72, 0.79, 0.80), inlandDamp * 0.65);
        vec3 shoreDamp = mix(vec3(1.0), vec3(0.49, 0.58, 0.61), wetShore * 0.72);
        diffuseColor.rgb *= mix(mix(oldDamp, shoreDamp, vShoreContact),
          vec3(1.0 - bankWet * 0.50), bank);
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.60, 0.66, 0.69), sandWet * 0.80);
        // Dry sand is not one cream ribbon. Above the tide line, wind and the
        // last high tide leave damp patches and darker drifts; keep them on the
        // low near-shore sand so the meadow above keeps its own detail.
        float beachMask = smoothstep(1.2, 2.2, vWPos.y)
          * (1.0 - smoothstep(8.0, 10.0, vWPos.y)) * vShoreContact;
        if (beachMask > 0.001) {
          float drift = broad * 0.55 + mid * 0.45;
          float damp = 1.0 - smoothstep(-0.60, 0.40, drift);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.23, 0.09),
            damp * beachMask * 0.30);
          // Height contours sit parallel to the waterline on a beach slope,
          // so this reads as tide ripples rather than stripes across it.
          float ripple = sin(vWPos.y * 2.6 + broad * 1.6 + fine * 0.5);
          diffuseColor.rgb *= 1.0 + (drift * 0.10 + ripple * 0.045) * beachMask;
        }
        // Inland ground detail: the meadow read as one flat green plane. Sample
        // the same settled CC0 rock maps the bank uses, at two world scales, for
        // mineral grain and dry vegetation patches. Fade out on the beach, the
        // wet tide strip, cliffs, and the western cove the bank already owns.
        float inland = smoothstep(3.2, 8.5, vWPos.y) * (1.0 - bank) * (1.0 - sandWet)
          * (1.0 - smoothstep(0.24, 0.52, steep));
        if (inland > 0.001) {
          float patchField = dot(texture2D(uBankTexture, q * 0.0068 + vec2(0.37, 0.11)).rgb,
            vec3(0.299, 0.587, 0.114));
          float soil = dot(texture2D(uBankTexture, q * 0.034 + vec2(0.71, 0.23)).rgb,
            vec3(0.299, 0.587, 0.114));
          float dry = smoothstep(0.46, 0.64, patchField);
          // Rainforest floor: darker olive patches, not straw. Keeps the green
          // dominant while breaking the uniform saturation.
          vec3 patchGround = diffuseColor.rgb * vec3(1.04, 0.93, 0.74) * 0.82;
          diffuseColor.rgb = mix(diffuseColor.rgb, patchGround, dry * inland * 0.55);
          diffuseColor.rgb *= 1.0 + (soil - 0.5) * 0.24 * inland;
        }
        // At this altitude every 10-30 m patch averages into one green plane; only
        // landform-scale value structure survives the framing. Let broad faces sit
        // darker than flats, and let the low ground read as holding moisture.
        float basinField = sin(q.x * 0.031 + sin(q.y * 0.024) * 2.1)
                         * sin(q.y * 0.027 + sin(q.x * 0.021) * 1.7);
        // A finer meter-scale clump breaks the last flat green fill without
        // introducing a texture fetch or a new draw.
        float clump = sin(q.x * 1.9 + sin(q.y * 1.3) * 1.8)
                    * sin(q.y * 2.2 - q.x * 0.7);
        diffuseColor.rgb *= 1.0 + clump * 0.060 * inland;
        float formAmp = 0.45;
        diffuseColor.rgb *= 1.0 + basinField * formAmp;
        diffuseColor.rgb *= mix(1.0, 0.90, smoothstep(0.20, 0.55, steep) * 0.85);
        // Warm golden sunlight grazing on upper slopes, cooler ambient shadow in deep valleys
        float alt = smoothstep(-8.0, 155.0, vWPos.y);
        diffuseColor.rgb *= vec3(0.945 + alt * 0.075, 0.950 + alt * 0.055, 0.965 + alt * 0.030);
        // Pass 119: a normal sample flattens in the mip at this range (pass
        // 118), but albedo grain survives it as colour. Sample the same CC0 map
        // at 4.5 m tiles and carry the floor's relief in the diffuse term.
        {
          float grainMask = (1.0 - bank) * smoothstep(1.2, 3.0, vWPos.y)
            * (1.0 - smoothstep(0.24, 0.52, steep)) * (1.0 - sandWet);
          float grain = dot(texture2D(uBankTexture, vWPos.xz * 0.22).rgb,
            vec3(0.299, 0.587, 0.114));
          diffuseColor.rgb *= 1.0 + (grain - 0.5) * 1.05 * grainMask * uGrain;
        }
      }`
    ).replace(
      '#include <roughnessmap_fragment>',
      /* glsl */ `#include <roughnessmap_fragment>
      {
        float be = (1.0 - smoothstep(3.2, 4.6, vWPos.y + sin(vWPos.x * 0.11 + vWPos.z * 0.07) * 0.30)) * vShoreContact * 0.55;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.90, 0.84, 0.68), be);
      }
      if (bank > 0.001) {
        float grainRoughness = texture2D(uBankArm, bankUv).g;
        roughnessFactor = mix(roughnessFactor, 0.82 + grainRoughness * 0.17, bank);
        roughnessFactor = mix(roughnessFactor, 0.52, bankWet);
      }
      // Wet sand takes a sheen the dry beach above it cannot hold.
      roughnessFactor = mix(roughnessFactor, 0.34, sandWet * 0.85);
      // Standing film at the waterline: the one part of the beach that
      // mirrors the sky instead of scattering it.
      roughnessFactor = mix(roughnessFactor, 0.14, contactWet * 0.90);`
    ).replace(
      '#include <normal_fragment_maps>',
      /* glsl */ `#include <normal_fragment_maps>
      // Evaluate derivatives outside the varying bank branch.
      mat3 coastFrame = bankFrame(-vViewPosition, normal, bankUv);
      if (bank > 0.001) {
        vec3 grainNormal = texture2D(uBankNormal, bankUv).xyz * 2.0 - 1.0;
        grainNormal.xy *= mix(0.65, 0.32, bankWet);
        normal = normalize(mix(normal, coastFrame * normalize(grainNormal), bank));
      }`
    );
  };
  const terrain = new THREE.Mesh(geo, terrainMat);
  terrain.name = 'terrain';
  terrain.frustumCulled = false;
  // Packed linear height samples share the existing collision heightfield with
  // the ocean shader. RG decoding commutes with bilinear texture filtering.
  // No procedural coast proxy, new ground geometry or per-frame CPU sampling.
  const shorePixels = new Uint8Array(N * N * 4);
  // Approximate distance to actual submerged samples, not to the map's center
  // or to an elevation contour inland. Two chamfer sweeps cost setup time only.
  const shoreDistance = Float32Array.from(heights, y => y <= 0 ? 0 : 1e6);
  const dx = w / seg, dz = d / seg, diagonal = Math.hypot(dx, dz);
  for (const direction of [1, -1]) {
    for (let j = direction === 1 ? 0 : seg; j >= 0 && j <= seg; j += direction) {
      for (let i = direction === 1 ? 0 : seg; i >= 0 && i <= seg; i += direction) {
        const k = j * N + i, previousI = i - direction, previousJ = j - direction;
        if (previousI >= 0 && previousI <= seg) {
          shoreDistance[k] = Math.min(shoreDistance[k], shoreDistance[j * N + previousI] + dx);
        }
        if (previousJ < 0 || previousJ > seg) continue;
        shoreDistance[k] = Math.min(shoreDistance[k], shoreDistance[previousJ * N + i] + dz);
        for (const side of [-1, 1]) {
          if (i + side < 0 || i + side > seg) continue;
          shoreDistance[k] = Math.min(shoreDistance[k], shoreDistance[previousJ * N + i + side] + diagonal);
        }
      }
    }
  }
  for (let k = 0; k < heights.length; k++) {
    const packed = Math.round(clamp((heights[k] + 32) / 320, 0, 1) * 65535);
    shorePixels[k * 4] = packed >> 8;
    shorePixels[k * 4 + 1] = packed & 255;
    shorePixels[k * 4 + 2] = Math.round((1 - smoothstep(16, 64, shoreDistance[k])) * 255);
    shorePixels[k * 4 + 3] = Math.round((1 - Math.min(shoreDistance[k] / 40, 1)) * 255);
  }
  const shoreHeight = new THREE.DataTexture(shorePixels, N, N);
  shoreHeight.minFilter = shoreHeight.magFilter = THREE.LinearFilter;
  shoreHeight.generateMipmaps = false;
  shoreHeight.needsUpdate = true;
  terrain.userData.shore = { texture: shoreHeight, bounds: new THREE.Vector4(x0, z0, w, d) };
  terrain.addEventListener('removed', () => shoreHeight.dispose());
  group.add(terrain);
  if (import.meta.env.DEV && new URLSearchParams(location.search).get('composition') !== 'grass-jacaranda' && ['forest-floor', 'grass-path-2', 'grass001'].includes(new URLSearchParams(location.search).get('groundMaterial'))) {
    let removed = false;
    const cancelPending = () => { removed = true; };
    terrain.addEventListener('removed', cancelPending);
    group.userData.groundReady = import('./ground-material-blend.js').then(({ createGroundMaterialBlend }) => {
      terrain.removeEventListener('removed', cancelPending);
      if (removed) return { status: 'disposed' };
      const trial = createGroundMaterialBlend(terrain,
        ({ 'forest-floor': 'forest_floor', 'grass-path-2': 'grass_path_2', grass001: 'grass001' })[
          new URLSearchParams(location.search).get('groundMaterial')]);
      terrain.userData.groundTrial = trial;
      return trial.ready;
    });
  }

  // ---- river / delta: winding S-bend channel with pool-riffle width & current ripples
  const ribPos = [];
  const ribCol = [];
  const ribUv = [];
  const ribIdx = [];
  const cDeep = new THREE.Color('#195d78');
  const cMid = new THREE.Color(PAL.map.river);
  const cBank = new THREE.Color('#8cd7e3');
  const colsAcross = 7;
  for (let i = 0; i < rFine.length; i++) {
    const f = rFine[i];
    const width = Math.max(f.w * 1.48, 8.2 + 3.2 * f.t);
    const bendBias = Math.sin(f.t * Math.PI * 5.0 + 0.35) * 0.22;
    let hMax = f.bedY;
    for (const frac of [-1.05, -0.7, -0.35, 0, 0.35, 0.7, 1.05]) {
      hMax = Math.max(hMax, heightAt(f.x + f.nx * width * frac, f.z + f.nz * width * frac));
    }
    const yWater = Math.max(0.92, hMax + 0.92);
    for (let c = 0; c < colsAcross; c++) {
      const s = (c / (colsAcross - 1)) * 2 - 1; // -1 .. +1
      const wx = f.x + f.nx * width * s;
      const wz = f.z + f.nz * width * s;
      const edgeT = Math.abs(s);
      const thalweg = clamp(Math.abs(s - bendBias) / 1.15, 0, 1);
      const wy = Math.max(heightAt(wx, wz) + 0.62, edgeT > 0.82 ? Math.max(0.85, yWater - 0.10) : yWater);
      ribPos.push(wx, wy, wz);
      ribUv.push(s, f.t * 24.0);
      const colMix = thalweg < 0.46
        ? cDeep.clone().lerp(cMid, thalweg / 0.46)
        : cMid.clone().lerp(cBank, (thalweg - 0.46) / 0.54 * 0.75);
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
  ribGeo.setAttribute('uv', new THREE.Float32BufferAttribute(ribUv, 2));
  ribGeo.setIndex(ribIdx);
  ribGeo.computeVertexNormals();
  const riverMat = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.12, metalness: 0.24,
    transparent: true, opacity: 0.92, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  riverMat.customProgramCacheKey = () => 'river-flow-v1';
  riverMat.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec2 vRiverUv;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n  vRiverUv = uv;'
    );
    shader.fragmentShader = 'varying vec2 vRiverUv;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>',
      /* glsl */ `#include <color_fragment>
      {
        float bank = abs(vRiverUv.x);
        float streak = sin(vRiverUv.x * 14.0 + sin(vRiverUv.y * 2.2) * 1.8) * 0.5 + 0.5;
        float riffle = sin(vRiverUv.y * 6.5 - bank * 5.0) * sin(vRiverUv.x * 9.0 + vRiverUv.y * 3.1);
        float foam = smoothstep(0.68, 0.96, bank) * (0.45 + 0.55 * streak) + smoothstep(0.52, 0.85, riffle) * 0.22;
        diffuseColor.rgb = mix(diffuseColor.rgb * (0.94 + 0.10 * streak), vec3(0.84, 0.95, 0.98), clamp(foam, 0.0, 0.65));
      }`
    );
  };
  const river = new THREE.Mesh(ribGeo, riverMat);
  river.name = 'river';
  river.frustumCulled = false;
  group.add(river);

  // ---- forests: multi-tier asymmetric fluted conifers with buttressed roots & branches
  const rng = mulberry(91);
  function makeConiferGeometry({
    trunkRadial = 12, trunkHeight = 6, branchRadial = 8, branchHeight = 3,
    boughRadial = 18, boughHeight = 5,
  } = {}) {
    const trunk = new THREE.CylinderGeometry(0.16, 0.56, 3.6, trunkRadial, trunkHeight);
    trunk.translate(0, 1.75, 0);
    const tp = trunk.attributes.position;
    const trunkCols = new Float32Array(tp.count * 3);
    for (let i = 0; i < tp.count; i++) {
      let vx = tp.getX(i), vy = tp.getY(i), vz = tp.getZ(i);
      const u = clamp(vy / 3.6, 0, 1);
      const rad = Math.hypot(vx, vz);
      let buttress = 0;
      if (rad > 1e-4) {
        const ang = Math.atan2(vz, vx);
        // 5 flared root buttresses at the base + vertical bark flutes along the trunk
        buttress = Math.pow(Math.max(0, Math.cos(ang * 5 + 0.4)), 2) * Math.pow(1 - u, 2.2) * 0.48;
        const barkFlute = 0.06 * Math.sin(ang * 7 + vy * 1.4);
        const scale = 1 + buttress + barkFlute;
        vx = vx * scale + 0.08 * Math.sin(u * Math.PI);
        vz = vz * scale - 0.05 * u;
      }
      tp.setXYZ(i, vx, vy, vz);
      const barkShade = (0.72 + 0.28 * u) * (0.88 + 0.22 * buttress);
      trunkCols[i * 3] = 0.30 * barkShade;
      trunkCols[i * 3 + 1] = 0.20 * barkShade;
      trunkCols[i * 3 + 2] = 0.13 * barkShade;
    }
    trunk.computeVertexNormals();
    trunk.setAttribute('color', new THREE.BufferAttribute(trunkCols, 3));

    const makeBranch = (len, r0, r1, y0, angY, tiltZ) => {
      const br = new THREE.CylinderGeometry(r1, r0, len, branchRadial, branchHeight);
      br.translate(0, len * 0.5, 0);
      br.rotateZ(tiltZ);
      br.rotateY(angY);
      br.translate(0, y0, 0);
      const bp = br.attributes.position;
      const bCols = new Float32Array(bp.count * 3);
      for (let i = 0; i < bp.count; i++) {
        bCols[i * 3] = 0.26; bCols[i * 3 + 1] = 0.17; bCols[i * 3 + 2] = 0.11;
      }
      br.computeVertexNormals();
      br.setAttribute('color', new THREE.BufferAttribute(bCols, 3));
      return br;
    };
    const br1 = makeBranch(0.82, 0.13, 0.05, 1.05, 0.4, -1.08);
    const br2 = makeBranch(0.76, 0.12, 0.05, 1.25, 2.5, -1.04);
    const br3 = makeBranch(0.70, 0.11, 0.04, 1.42, -1.7, -1.00);

    const makeBough = (r, h, yLift, ox, oz, rx, rz, ry, baseMul, topMul, flutes = 6) => {
      const geo = new THREE.ConeGeometry(r, h, boughRadial, boughHeight);
      const p = geo.attributes.position;
      const cols = new Float32Array(p.count * 3);
      const hHalf = h * 0.5;
      for (let i = 0; i < p.count; i++) {
        let vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
        const u = clamp((vy + hHalf) / Math.max(0.1, h), 0, 1);
        const rad = Math.hypot(vx, vz);
        let frond = 0;
        if (rad > 1e-4) {
          const ang = Math.atan2(vz, vx);
          const bell = Math.pow(1.0 - u, 0.80);
          frond = 0.20 * Math.sin(ang * flutes + ry)
            + 0.09 * Math.cos(ang * (flutes * 2) - ry * 1.6)
            + 0.08 * Math.sin(ang * 3 + u * 4.0 + ry * 0.7);
          const flare = (1.0 + 0.14 * Math.sin(u * Math.PI)) * (1.0 + bell * frond);
          vx *= flare;
          vz *= flare;
          // Scalloped drooping bough tips near the skirt rim with upturned tips
          const droop = bell * 0.32 * (0.55 + 0.45 * Math.sin(ang * flutes + ry));
          const tipLift = Math.max(0, frond) * 0.14 * (1.0 - u);
          vy += tipLift - droop;
        }
        p.setXYZ(i, vx, vy, vz);
        const rimLight = rad > 0.2 ? (0.07 * (1.0 - u) + 0.06 * Math.max(0, frond)) : 0.0;
        const innerAO = rad < r * 0.28 && u < 0.25 ? -0.10 : 0.0;
        const shade = clamp(lerp(baseMul, topMul, smoothstep(0.0, 1.0, u)) + rimLight + innerAO, 0.28, 1.28);
        cols[i * 3] = shade * (0.93 + 0.11 * u);
        cols[i * 3 + 1] = shade;
        cols[i * 3 + 2] = shade * (1.05 - 0.09 * u);
      }
      geo.rotateX(rx);
      geo.rotateZ(rz);
      geo.rotateY(ry);
      geo.translate(ox, yLift, oz);
      geo.computeVertexNormals();
      geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      return geo;
    };

    const c1 = makeBough(2.62, 3.8, 3.3,  0.08, -0.06,  0.04, -0.03, 0.00, 0.52, 0.88, 7);
    const c2 = makeBough(2.26, 3.5, 4.7, -0.14,  0.10, -0.05,  0.04, 0.65, 0.60, 0.94, 7);
    const c3 = makeBough(1.90, 3.2, 6.0,  0.12,  0.08,  0.04,  0.05, 1.35, 0.68, 1.01, 6);
    const c4 = makeBough(1.54, 2.9, 7.2, -0.09, -0.08, -0.03, -0.04, 2.10, 0.75, 1.07, 6);
    const c5 = makeBough(1.18, 2.5, 8.4,  0.06,  0.05,  0.03, -0.02, 2.75, 0.82, 1.13, 5);
    const c6 = makeBough(0.80, 2.1, 9.5, -0.03,  0.03, -0.02,  0.02, 3.40, 0.88, 1.18, 5);
    const parts = [trunk, br1, br2, br3, c1, c2, c3, c4, c5, c6];
    const merged = mergeGeometries(parts);
    for (const g of parts) g.dispose();
    return merged;
  }
  const treeGeo = makeConiferGeometry();
  // A canopy 650 m away is roughly 22 px high at the shipped lens; its 18-sided
  // boughs and segmented trunk cannot resolve. Keep the same six-tier profile
  // and vertex colours, but spend far fewer segments on the same silhouette.
  const treeFarGeo = makeConiferGeometry({
    trunkRadial: 6, trunkHeight: 2, branchRadial: 4, branchHeight: 1,
    boughRadial: 8, boughHeight: 2,
  });

  // Canopy AO: two octaves of world-space value noise darken the crowns, so the
  // forest reads as a lit volume instead of one evenly lit green cushion. It is
  // albedo-only and low-frequency, so it survives the tone map as form.
  const CANOPY_AO_GLSL = `
float canopyHash(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
float canopyNoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(canopyHash(i), canopyHash(i + vec3(1.0, 0.0, 0.0)), f.x),
        mix(canopyHash(i + vec3(0.0, 1.0, 0.0)), canopyHash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
    mix(mix(canopyHash(i + vec3(0.0, 0.0, 1.0)), canopyHash(i + vec3(1.0, 0.0, 1.0)), f.x),
        mix(canopyHash(i + vec3(0.0, 1.0, 1.0)), canopyHash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
    f.z);
}`;

  const addCanopyAO = (material, strength = 1.6) => {
    const uCanopyAO = { value: strength };
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uCanopyAO = uCanopyAO;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vCanopyPos;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCanopyPos = (instanceMatrix * vec4(position, 1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vCanopyPos;\nuniform float uCanopyAO;\n' + CANOPY_AO_GLSL)
        .replace('#include <color_fragment>',
          '#include <color_fragment>\nfloat canopyM = canopyNoise(vCanopyPos * 1.2) * 0.65 + canopyNoise(vCanopyPos * 3.1) * 0.35;\ndiffuseColor.rgb *= mix(1.0, 0.60 + 0.44 * canopyM, uCanopyAO);');
    };
    material.customProgramCacheKey = () => 'canopyAO';
    material.needsUpdate = true;
  };

  const treeCount = quality === 'low' ? 700 : 1700;
  const trees = new THREE.InstancedMesh(treeGeo, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.88, metalness: 0,
  }), treeCount);
  trees.name = 'forest';
  addCanopyAO(trees.material);
  trees.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s3 = new THREE.Vector3();
  const v3 = new THREE.Vector3();
  const treeEuler = new THREE.Euler();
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
    if (r.d < r.w * 1.45 + 5.5) continue;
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

    const species = rng();
    const altT = clamp((y - 8) / 110, 0, 1);
    let scl, cr, cg, cb;
    if (ice > 0.45) {
      scl = 0.48 + rng() * 0.42;
      cr = 0.44 + species * 0.10; cg = 0.60 + species * 0.08; cb = 0.64 + species * 0.08;
    } else if (rain > 0.36) {
      scl = 0.80 + rng() * 0.72;
      cr = 0.15 + species * 0.12; cg = 0.38 + species * 0.14; cb = 0.18 + species * 0.08;
    } else if (species < 0.34) {
      // Deep emerald mountain pine
      scl = 0.58 + rng() * 0.62;
      cr = 0.20; cg = 0.46; cb = 0.24;
    } else if (species < 0.68) {
      // Warm sunlit olive-cypress / valley cedar
      scl = 0.55 + rng() * 0.60;
      cr = 0.31; cg = 0.53; cb = 0.23;
    } else {
      // Golden-moss larch / alpine blue-green fir
      scl = 0.52 + rng() * 0.64;
      cr = lerp(0.36, 0.22, altT);
      cg = lerp(0.54, 0.48, altT);
      cb = lerp(0.21, 0.32, altT);
    }
    tint.setRGB(
      cr * (0.84 + rng() * 0.34),
      cg * (0.84 + rng() * 0.32),
      cb * (0.84 + rng() * 0.32),
    );
    // Break the clone-stamp read: species tints alone still cluster.
    tint.offsetHSL((rng() - 0.5) * 0.06, (rng() - 0.5) * 0.08, (rng() - 0.5) * 0.10);

    // Canopy age: a stand matures together, so heights band by stand instead
    // of every tree drawing its own. Emergents punch through the roof and young
    // stands stay low, which is what makes the roof undulate in silhouette
    // rather than reading as one flat layer of clone stamps.
    const age = smoothstep(0.34, 0.72, fbm(x * 0.009, z * 0.009, 3));
    const eh = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
    scl *= (0.82 + 0.34 * age) * (eh < 0.055 ? 1.34 : 1.0);

    v3.set(x, y - 0.30, z);
    treeEuler.set((rng() - 0.5) * 0.14, rng() * Math.PI * 2, (rng() - 0.5) * 0.14);
    q.setFromEuler(treeEuler);
    const crownSpread = 0.82 + rng() * 0.38;
    const heightRatio = 0.70 + rng() * 0.66;
    s3.set(scl * crownSpread, scl * heightRatio * (0.90 + 0.22 * age), scl * (0.82 + rng() * 0.38));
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

  // ---- broadleaf rainforest crowns: a second silhouette so the canopy is not
  // one repeated conifer. Its own InstancedMesh, so the sealed compaction that
  // owns `trees` (and its instance buffer) is untouched.
  function makeBroadleafGeometry({ trunkRadial = 7, trunkHeight = 3, blobDetail = 1 } = {}) {
    const parts = [];
    const trunk = new THREE.CylinderGeometry(0.16, 0.44, 4.6, trunkRadial, trunkHeight);
    trunk.translate(0, 2.3, 0);
    const tp = trunk.attributes.position;
    const tc = new Float32Array(tp.count * 3);
    for (let i = 0; i < tp.count; i++) {
      const s = 0.72 + 0.28 * clamp(tp.getY(i) / 4.6, 0, 1);
      tc[i * 3] = 0.30 * s; tc[i * 3 + 1] = 0.21 * s; tc[i * 3 + 2] = 0.14 * s;
    }
    trunk.setAttribute('color', new THREE.BufferAttribute(tc, 3));
    parts.push(trunk);

    const blobs = [
      [0.0, 4.9, 0.0, 2.35], [1.55, 5.5, 0.55, 1.85], [-1.45, 5.3, -0.50, 1.95],
      [0.35, 6.9, -0.95, 1.75], [-0.55, 7.2, 0.85, 1.55], [1.65, 6.6, 1.05, 1.25],
    ];
    for (const [ox, oy, oz, r] of blobs) {
      const g = new THREE.IcosahedronGeometry(r, blobDetail);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const jx = p.getX(i), jy = p.getY(i), jz = p.getZ(i);
        const hsh = Math.sin(jx * 12.9898 + jy * 78.233 + jz * 37.719) * 43758.5453;
        const j = 0.84 + 0.30 * (hsh - Math.floor(hsh));
        p.setXYZ(i, jx * j, jy * j * 0.80, jz * j);
      }
      g.translate(ox, oy, oz);
      const gp = g.attributes.position;
      const cols = new Float32Array(gp.count * 3);
      for (let i = 0; i < gp.count; i++) {
        const s = 0.55 + 0.42 * clamp((gp.getY(i) - 2.8) / 5.2, 0, 1);
        cols[i * 3] = 0.30 * s; cols[i * 3 + 1] = 0.52 * s; cols[i * 3 + 2] = 0.26 * s;
      }
      g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      parts.push(g);
    }
    // Cylinder is indexed, icosahedra are not; normalise before merging.
    const normalized = parts.map((g) => {
      if (!g.index) return g;
      const n = g.toNonIndexed();
      g.dispose();
      return n;
    });
    const merged = mergeGeometries(normalized);
    for (const g of normalized) g.dispose();
    merged.computeVertexNormals();
    return merged;
  }
  const broadleafGeo = makeBroadleafGeometry();
  // A broadleaf crown beyond 650 m is also about 20 px high; six 80-face
  // icosahedra and a three-segment trunk cannot resolve. Keep the same six
  // lobes, their jitter and their colour ramp on a 20-face sphere and a
  // single trunk segment.
  const broadleafFarGeo = makeBroadleafGeometry({
    trunkRadial: 4, trunkHeight: 1, blobDetail: 0,
  });
  const broadleafCount = quality === 'low' ? 120 : 380;
  const broadleaf = new THREE.InstancedMesh(broadleafGeo, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.90, metalness: 0, flatShading: true,
  }), broadleafCount);
  broadleaf.name = 'broadleaf';
  addCanopyAO(broadleaf.material);
  const brng = mulberry(311);
  const bEuler = new THREE.Euler();
  const blTint = new THREE.Color();
  let bp = 0, ba = 0;
  while (bp < broadleafCount && ba < broadleafCount * 40) {
    ba++;
    const x = x0 + brng() * w;
    const z = z0 + brng() * d;
    const y = heightAt(x, z);
    if (y < 5.0 || y > 96) continue;
    if (slopeAt(x, z) > 0.55) continue;
    if (sandAt(x, z) > 0.45) continue;
    if (riverDistance(x, z).d < 8) continue;
    if (isNearPlace(x, z, 8)) continue;
    if (rainAt(x, z) < 0.30 && fbm(x * 0.021, z * 0.021, 3) < 0.52) continue;
    const s = 0.80 + brng() * 0.60;
    v3.set(x, y - 0.15, z);
    q.setFromEuler(bEuler.set((brng() - 0.5) * 0.06, brng() * Math.PI * 2, (brng() - 0.5) * 0.06));
    s3.set(s * (0.90 + brng() * 0.25), s * (0.90 + brng() * 0.30), s * (0.90 + brng() * 0.25));
    m4.compose(v3, q, s3);
    broadleaf.setMatrixAt(bp, m4);
    // Slightly yellower than the conifers, so the two species separate at range.
    blTint.setRGB(0.52 + brng() * 0.16, 0.72 + brng() * 0.14, 0.44 + brng() * 0.12);
    broadleaf.setColorAt(bp, blTint);
    bp++;
  }
  broadleaf.count = bp;
  broadleaf.instanceMatrix.needsUpdate = true;
  if (broadleaf.instanceColor) broadleaf.instanceColor.needsUpdate = true;
  broadleaf.frustumCulled = false;
  group.add(broadleaf);

  // ---- understorey and meadow tufts. The aerial camera made the meadow read
  // as a green carpet between clone-stamped trunks; these two cheap instanced
  // layers put a break at the scale the chase lens actually sees. Both are
  // built from the same low-poly vocabulary as the conifers, not imported assets.
  const shrubGeo = (() => {
    const parts = [];
    const srng = mulberry(617);
    for (const [ox, oy, oz, r] of [
      [0, 0.55, 0, 0.78], [-0.55, 0.38, 0.18, 0.55],
      [0.48, 0.32, -0.20, 0.62], [0.05, 0.85, 0.12, 0.42],
    ]) {
      const g = new THREE.IcosahedronGeometry(r, 0);
      const p = g.attributes.position, cols = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        const j = 0.82 + srng() * 0.34;
        let vx = p.getX(i) * j, vy = p.getY(i) * j, vz = p.getZ(i) * j;
        p.setXYZ(i, vx, vy * 0.72, vz);
        const t = clamp((vy / (r * 1.4)) * 0.5 + 0.5, 0, 1);
        const h = 0.92 + srng() * 0.16;
        cols[i * 3] = (0.16 + 0.16 * t) * h;
        cols[i * 3 + 1] = (0.31 + 0.22 * t) * h;
        cols[i * 3 + 2] = (0.13 + 0.10 * t) * h;
      }
      g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      g.translate(ox, oy, oz);
      parts.push(g);
    }
    const merged = mergeGeometries(parts);
    for (const g of parts) g.dispose();
    merged.computeVertexNormals();
    return merged;
  })();
  const shrubCount = quality === 'low' ? 220 : 520;
  const shrubs = new THREE.InstancedMesh(shrubGeo, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.92, metalness: 0, flatShading: true,
  }), shrubCount);
  shrubs.name = 'understorey';
  shrubs.receiveShadow = true;
  const urng = mulberry(613), uEuler = new THREE.Euler();
  let us = 0, ua = 0;
  while (us < shrubCount && ua < shrubCount * 40) {
    ua++;
    const x = x0 + urng() * w, z = z0 + urng() * d;
    const y = heightAt(x, z);
    if (y < 4.5 || y > 100) continue;
    if (slopeAt(x, z) > 0.70) continue;
    if (sandAt(x, z) > 0.50) continue;
    if (riverDistance(x, z).d < 7) continue;
    if (isNearPlace(x, z, 7)) continue;
    if (rainAt(x, z) < 0.26 && fbm(x * 0.028, z * 0.028, 2) < 0.42) continue;
    const s = 0.62 + urng() * 1.10;
    v3.set(x, y - 0.10, z);
    q.setFromEuler(uEuler.set(0, urng() * Math.PI * 2, 0));
    s3.set(s * (0.82 + urng() * 0.34), s * (0.68 + urng() * 0.38), s * (0.82 + urng() * 0.34));
    m4.compose(v3, q, s3);
    shrubs.setMatrixAt(us, m4);
    shrubs.setColorAt(us, tint.setRGB(0.78 + urng() * 0.26, 0.86 + urng() * 0.22, 0.72 + urng() * 0.24));
    us++;
  }
  shrubs.count = us;
  shrubs.instanceMatrix.needsUpdate = true;
  if (shrubs.instanceColor) shrubs.instanceColor.needsUpdate = true;
  shrubs.frustumCulled = false;
  group.add(shrubs);

  const tuftGeo = (() => {
    const parts = [];
    const trng = mulberry(731);
    for (let i = 0; i < 7; i++) {
      const h = 0.34 + trng() * 0.40;
      const g = new THREE.ConeGeometry(0.052, h, 3, 1);
      g.translate(0, h * 0.5, 0);
      g.rotateZ((trng() - 0.5) * 0.85);
      g.rotateX((trng() - 0.5) * 0.85);
      g.rotateY(trng() * Math.PI * 2);
      g.translate((trng() - 0.5) * 0.34, 0, (trng() - 0.5) * 0.34);
      const p = g.attributes.position, cols = new Float32Array(p.count * 3);
      for (let v = 0; v < p.count; v++) {
        const t = clamp(p.getY(v) / h, 0, 1);
        cols[v * 3] = 0.18 + 0.22 * t;
        cols[v * 3 + 1] = 0.30 + 0.27 * t;
        cols[v * 3 + 2] = 0.10 + 0.09 * t;
      }
      g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      parts.push(g);
    }
    const merged = mergeGeometries(parts);
    for (const g of parts) g.dispose();
    merged.computeVertexNormals();
    return merged;
  })();
  const tuftCount = quality === 'low' ? 420 : 1100;
  const tufts = new THREE.InstancedMesh(tuftGeo, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.96, metalness: 0, flatShading: true,
  }), tuftCount);
  tufts.name = 'meadow-tufts';
  tufts.receiveShadow = true;
  const trng = mulberry(733);
  let tp = 0, ta = 0;
  while (tp < tuftCount && ta < tuftCount * 40) {
    ta++;
    const x = x0 + trng() * w, z = z0 + trng() * d;
    const y = heightAt(x, z);
    if (y < 4.4 || y > 72) continue;
    if (slopeAt(x, z) > 0.58) continue;
    if (sandAt(x, z) > 0.48) continue;
    if (riverDistance(x, z).d < 5) continue;
    if (isNearPlace(x, z, 5)) continue;
    if (fbm(x * 0.055, z * 0.055, 2) < 0.46) continue;
    const s = 0.70 + trng() * 0.65;
    v3.set(x, y - 0.04, z);
    q.setFromEuler(uEuler.set(0, trng() * Math.PI * 2, 0));
    s3.set(s, s * (0.82 + trng() * 0.40), s);
    m4.compose(v3, q, s3);
    tufts.setMatrixAt(tp, m4);
    tufts.setColorAt(tp, tint.setRGB(0.82 + trng() * 0.22, 0.88 + trng() * 0.18, 0.70 + trng() * 0.22));
    tp++;
  }
  tufts.count = tp;
  tufts.instanceMatrix.needsUpdate = true;
  if (tufts.instanceColor) tufts.instanceColor.needsUpdate = true;
  tufts.frustumCulled = false;
  group.add(tufts);

  // Crown shade: splat both species' placed crowns into one coarse density
  // grid, then spend it twice. The floor underneath darkens, so the forest
  // gains contact depth instead of sitting on open meadow; crowns buried in
  // the mass darken too, so the canopy reads as a volume with lit rims rather
  // than evenly lit clone stamps. Baked at load, so it costs nothing per frame.
  if (placed > 0 || bp > 0) {
    const cell = 4.0;
    const gw = Math.ceil(w / cell) + 1, gd = Math.ceil(d / cell) + 1;
    const density = new Float32Array(gw * gd);
    const splat = (mesh, count) => {
      for (let i = 0; i < count; i++) {
        mesh.getMatrixAt(i, m4);
        v3.setFromMatrixPosition(m4);
        const gx = (v3.x - x0) / cell, gz = (v3.z - z0) / cell;
        const ix = Math.floor(gx), iz = Math.floor(gz);
        if (ix < 1 || iz < 1 || ix >= gw - 2 || iz >= gd - 2) continue;
        const tx = gx - ix, tz = gz - iz;
        density[iz * gw + ix] += (1 - tx) * (1 - tz);
        density[iz * gw + ix + 1] += tx * (1 - tz);
        density[(iz + 1) * gw + ix] += (1 - tx) * tz;
        density[(iz + 1) * gw + ix + 1] += tx * tz;
      }
    };
    splat(trees, placed);
    splat(broadleaf, bp);
    const blur = new Float32Array(gw * gd);
    for (let j = 0; j < gd; j++) {
      for (let i = 1; i < gw - 1; i++) {
        blur[j * gw + i] = (density[j * gw + i - 1] + density[j * gw + i] * 2 +
          density[j * gw + i + 1]) * 0.25;
      }
    }
    for (let j = 1; j < gd - 1; j++) {
      for (let i = 0; i < gw; i++) {
        density[j * gw + i] = (blur[(j - 1) * gw + i] + blur[j * gw + i] * 2 +
          blur[(j + 1) * gw + i]) * 0.25;
      }
    }
    const densityAt = (wx, wz) => {
      const gx = (wx - x0) / cell, gz = (wz - z0) / cell;
      const ix = Math.floor(gx), iz = Math.floor(gz);
      if (ix < 0 || iz < 0 || ix >= gw - 1 || iz >= gd - 1) return 0;
      const tx = gx - ix, tz = gz - iz;
      return lerp(lerp(density[iz * gw + ix], density[iz * gw + ix + 1], tx),
        lerp(density[(iz + 1) * gw + ix], density[(iz + 1) * gw + ix + 1], tx), tz);
    };

    // 1. Forest floor. The bake splats one unit per tree into 4 m cells, so a
    // whole forest sits between 0.01 and 0.06 trees per cell. The old 0.3..2.2
    // ramp never reached the low end, so the floor stayed as bright as meadow.
    const colorAttr = geo.attributes.color;
    for (let i = 0; i < colorAttr.count; i++) {
      const canopy = smoothstep(0.006, 0.032, densityAt(pos[i * 3], pos[i * 3 + 2]));
      // Deep forest floor: darker and browner than open meadow, so the canopy
      // sits over leaf litter instead of a sunlit lawn. Green and blue fall
      // faster than red, which is what turns the shade into litter rather
      // than simply dimming the grass.
      const r = 1 - 0.60 * canopy;
      const g = 1 - 0.70 * canopy;
      const b = 1 - 0.84 * canopy;
      colorAttr.setXYZ(i, colorAttr.getX(i) * r, colorAttr.getY(i) * g,
        colorAttr.getZ(i) * b);
    }
    colorAttr.needsUpdate = true;

    // 2. Crown interiors. Read the same field higher up the ramp, so rims and
    // isolated trees keep their lit tone while the canopy core sinks into it.
    for (const [mesh, count] of [[trees, placed], [broadleaf, bp]]) {
      for (let i = 0; i < count; i++) {
        mesh.getMatrixAt(i, m4);
        v3.setFromMatrixPosition(m4);
        const shade = 1 - 0.26 * smoothstep(0.020, 0.055, densityAt(v3.x, v3.z));
        mesh.getColorAt(i, tint);
        tint.multiplyScalar(shade);
        mesh.setColorAt(i, tint);
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  // The conifer layer is 1700 instances over the whole island. A single
  // InstancedMesh has a map-wide bounding sphere, so the chase camera submits
  // all ~4.8M tree triangles even over open water. Split tree layers into
  // world-space chunks; the hidden conifer source remains available for the
  // coastal compaction below, and is re-chunked when that async owner settles.
  const FOREST_LOD_ENTER = 650, FOREST_LOD_EXIT = 590;
  const forestLOD = [];
  function makeSpatialChunks(source, cell, prefix, farGeometry = null) {
    const buckets = new Map();
    const matrix = new THREE.Matrix4(), color = new THREE.Color();
    for (let i = 0; i < source.count; i++) {
      source.getMatrixAt(i, matrix);
      const key = `${Math.floor(matrix.elements[12] / cell)},${Math.floor(matrix.elements[14] / cell)}`;
      let items = buckets.get(key);
      if (!items) buckets.set(key, items = []);
      const item = { matrix: new THREE.Matrix4().copy(matrix) };
      if (source.instanceColor) { source.getColorAt(i, color); item.color = color.clone(); }
      items.push(item);
    }
    const root = new THREE.Group();
    root.name = `${prefix}-chunks`;
    for (const items of buckets.values()) {
      const makeChunk = (geometry, name, visible) => {
        const mesh = new THREE.InstancedMesh(geometry, source.material, items.length);
        mesh.name = name;
        mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
        items.forEach(({ matrix, color }, i) => {
          mesh.setMatrixAt(i, matrix);
          if (color) mesh.setColorAt(i, color);
        });
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        mesh.computeBoundingSphere();
        mesh.frustumCulled = true;
        mesh.castShadow = false;
        mesh.receiveShadow = true;
        mesh.visible = visible;
        root.add(mesh);
        return mesh;
      };
      const near = makeChunk(source.geometry, `${prefix}-chunk`, true);
      if (farGeometry) {
        const far = makeChunk(farGeometry, `${prefix}-chunk-far`, false);
        forestLOD.push({ near, far, sphere: near.boundingSphere });
      }
    }
    return root;
  }
  function updateForestLOD(camera) {
    for (const { near, far, sphere } of forestLOD) {
      // Only simplify a chunk when all of it is beyond the threshold, not just
      // its centre; a chunk straddling the camera must keep every near tree.
      const distance = Math.max(0, camera.position.distanceTo(sphere.center) - sphere.radius);
      const useFar = far.visible ? distance > FOREST_LOD_EXIT : distance > FOREST_LOD_ENTER;
      if (useFar !== far.visible) {
        far.visible = useFar;
        near.visible = !useFar;
      }
    }
  }
  let forestChunks = null;
  function buildForestChunks() {
    if (forestChunks) {
      group.remove(forestChunks);
      forestChunks.traverse(o => { if (o.isInstancedMesh) o.dispose(); });
    }
    forestLOD.length = 0;
    forestChunks = makeSpatialChunks(trees, 320, 'forest', treeFarGeo);
    group.add(forestChunks);
    trees.visible = false;
  }
  buildForestChunks();

  // The broadleaf layer is smaller but also map-wide. A coarser 640 m grid is
  // enough to cull its off-camera rainforest crowns without adding many draws;
  // unlike the conifers it has no async compaction owner.
  const broadleafChunks = makeSpatialChunks(broadleaf, 640, 'broadleaf', broadleafFarGeo);
  group.add(broadleafChunks);
  broadleaf.visible = false;

  // ---- fallen deadwood: pale broken trunks on the forest floor, the detail
  // that makes a canopy read as a place something happened in.
  const logsGeo = (() => {
    const bark = (g, r, gg, b) => {
      const p = g.attributes.position;
      const cols = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        const s = 0.78 + 0.26 * clamp((p.getY(i) - 0.1) / 1.0, 0, 1);
        cols[i * 3] = r * s; cols[i * 3 + 1] = gg * s; cols[i * 3 + 2] = b * s;
      }
      g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    };
    const parts = [];
    const body = new THREE.CylinderGeometry(0.26, 0.46, 7.4, 8, 3);
    body.rotateZ(Math.PI / 2);
    body.translate(0, 0.46, 0);
    bark(body, 0.34, 0.27, 0.21);
    parts.push(body);
    for (const [bx, by, bz, tilt, len, yaw] of [
      [1.6, 1.1, 0.5, 0.22, 1.3, 0.5],
      [-1.9, 0.8, -0.3, -0.35, 1.1, 2.2],
      [0.7, 0.7, -1.0, 0.10, 0.9, -1.0],
    ]) {
      const g = new THREE.CylinderGeometry(0.07, 0.13, len, 6, 2);
      g.translate(0, len * 0.5, 0);
      g.rotateZ(tilt);
      g.rotateY(yaw);
      g.translate(bx, by, bz);
      bark(g, 0.38, 0.30, 0.23);
      parts.push(g);
    }
    const merged = mergeGeometries(parts);
    for (const g of parts) g.dispose();
    merged.computeVertexNormals();
    return merged;
  })();
  const logCount = quality === 'low' ? 18 : 45;
  const fallen = new THREE.InstancedMesh(logsGeo, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.95, metalness: 0, flatShading: true,
  }), logCount);
  fallen.name = 'deadwood';
  fallen.castShadow = true;
  fallen.receiveShadow = true;
  const lrng = mulberry(509);
  const lEuler = new THREE.Euler();
  const logTint = new THREE.Color();
  let lp = 0, la = 0;
  while (lp < logCount && la < logCount * 40) {
    la++;
    const x = x0 + lrng() * w;
    const z = z0 + lrng() * d;
    const y = heightAt(x, z);
    // The open coastal meadow, where the floor is visible from the air, not
    // under the canopy where a trunk-length log disappears among shadows.
    if (y < 5.0 || y > 13.0) continue;
    if (slopeAt(x, z) > 0.30) continue;
    if (sandAt(x, z) > 0.50) continue;
    if (riverDistance(x, z).d < 10) continue;
    if (isNearPlace(x, z, 6)) continue;
    if (fbm(x * 0.023, z * 0.023, 3) < 0.40) continue;
    const s = 1.60 + lrng() * 0.80;
    v3.set(x, y - 0.16, z);
    q.setFromEuler(lEuler.set((lrng() - 0.5) * 0.05, lrng() * Math.PI * 2, (lrng() - 0.5) * 0.05));
    s3.set(s, s * (0.88 + lrng() * 0.24), s);
    m4.compose(v3, q, s3);
    fallen.setMatrixAt(lp, m4);
    logTint.setScalar(0.86 + lrng() * 0.30);
    fallen.setColorAt(lp, logTint);
    lp++;
  }
  fallen.count = lp;
  fallen.instanceMatrix.needsUpdate = true;
  if (fallen.instanceColor) fallen.instanceColor.needsUpdate = true;
  fallen.frustumCulled = false;
  group.add(fallen);

  // ---- scattered rock outcrops: stratified geological crags with basal talus
  const rockCount = quality === 'low' ? 45 : 100;
  const rockGeo = (() => {
    const geo = new THREE.IcosahedronGeometry(1, 2);
    const p = geo.attributes.position;
    const cols = new Float32Array(p.count * 3);
    const baseCol = new THREE.Color(PAL.map.rock);
    const topCol = new THREE.Color(PAL.map.grassDark).lerp(baseCol, 0.72);
    const darkCol = baseCol.clone().multiplyScalar(0.62);
    const cTmp = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      let vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
      const ang = Math.atan2(vz, vx);
      // Stratified horizontal bedding ledges + angular fracture ribs
      const strata = 0.08 * Math.sin(vy * 9.5 + ang * 2.0);
      const crag = 1.0 + 0.16 * Math.cos(ang * 3 + vy * 2.4) + 0.10 * Math.sin(ang * 5 - vy * 3.1) + strata;
      const talusFlare = vy < 0 ? 1.0 + 0.28 * Math.pow(-vy, 1.3) : 1.0 - 0.10 * vy;
      vx *= crag * talusFlare;
      vz *= crag * talusFlare;
      vy = vy < -0.45 ? -0.45 + (vy + 0.45) * 0.35 : vy * 0.92 + 0.05 * Math.abs(Math.cos(ang * 2.5));
      p.setXYZ(i, vx, vy, vz);
      const u = clamp((vy + 0.55) / 1.50, 0, 1);
      cTmp.copy(darkCol).lerp(baseCol, smoothstep(0.0, 0.55, u)).lerp(topCol, smoothstep(0.62, 0.98, u));
      const strShade = 0.94 + 0.08 * Math.sin(vy * 11.0);
      cols[i * 3] = cTmp.r * strShade;
      cols[i * 3 + 1] = cTmp.g * strShade;
      cols[i * 3 + 2] = cTmp.b * strShade;
    }
    geo.computeVertexNormals();
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    return geo;
  })();
  const rocks = new THREE.InstancedMesh(rockGeo, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.92, flatShading: true,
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
    const rr = riverDistance(x, z);
    if (rr.d < rr.w * 2.2 + 12) continue;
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

  // ---- outcrop contact: a soft, mineral apron under each crag so it sits in
  // the ground instead of on the grass. The shadow map supplies the hard cast
  // shadow; this supplies the soft seating the shadow cannot, and it is baked
  // into the terrain colour at load, so it costs nothing per frame.
  {
    const contactAttr = geo.attributes.color;
    const vCount = contactAttr.count;
    const rockPos = new THREE.Vector3();
    const rockScale = new THREE.Vector3();
    for (let i = 0; i < rp; i++) {
      rocks.getMatrixAt(i, m4);
      m4.decompose(rockPos, q, rockScale);
      const r = Math.max(2.4, rockScale.x * 2.6);
      const x0r = rockPos.x - r, x1r = rockPos.x + r;
      const z0r = rockPos.z - r, z1r = rockPos.z + r;
      const r2 = r * r;
      for (let v = 0; v < vCount; v++) {
        const px = pos[v * 3], pz = pos[v * 3 + 2];
        if (px < x0r || px > x1r || pz < z0r || pz > z1r) continue;
        const dx = px - rockPos.x, dz = pz - rockPos.z;
        const d2 = dx * dx + dz * dz;
        if (d2 > r2) continue;
        const f = 1 - Math.sqrt(d2) / r;
        const fall = f * f * (3 - 2 * f);
        const k = 1 - 0.30 * fall;
        // Slightly cooler than the grass, like weathered grit washed downhill.
        contactAttr.setXYZ(v,
          contactAttr.getX(v) * k * (1 + 0.02 * fall),
          contactAttr.getY(v) * k * (1 - 0.03 * fall),
          contactAttr.getZ(v) * k * (1 - 0.08 * fall));
      }
    }
    contactAttr.needsUpdate = true;
  }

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

  const coast = import.meta.env?.DEV && new URLSearchParams(location.search).get('coast') === '0'
    ? null : createCoastalBoulders({ heightAt, trees, terrain });
  if (coast) {
    group.add(coast.group);
    terrain.userData.solidAssets = coast;
    // The scan loader compacts the tree buffer once it settles. Flag shadow
    // participation afterwards, on the settled buffer, not before it is replaced.
    coast.ready.then(() => {
      for (const mesh of [trees, rocks, broadleaf, fallen]) {
        mesh.castShadow = true; mesh.receiveShadow = true;
        mesh.computeBoundingSphere();
      }
      terrain.castShadow = true; terrain.receiveShadow = true;
      // The coast loader compacts the source tree buffer in place.
      buildForestChunks();
    }).catch(() => {});
  }
  // Local-only studies own their temporary visibility, materials and solids.
  // The default and production world never import these trials.
  if (import.meta.env.DEV && new URLSearchParams(location.search).get('sceneAsset') === 'tokyo') {
    group.userData.scene31Ready = import('./tokyo-scene-trial.js').then(({ createTokyoSceneTrial }) => {
      const trial = createTokyoSceneTrial({ heightAt });
      group.add(trial);
      return trial.userData.ready;
    });
  } else if (import.meta.env.DEV && new URLSearchParams(location.search).get('sceneAsset') === 'coherent-family') {
    group.userData.coherentFamilyReady = import('./coherent-family.js').then(({ createCoherentFamily }) => {
      const family = createCoherentFamily({ terrain });
      group.add(family);
      return family.userData.ready;
    });
  } else if (import.meta.env.DEV && new URLSearchParams(location.search).get('sceneAsset') === 'natural-vignette') {
    group.userData.naturalVignetteReady = import('./natural-vignette.js').then(({ createNaturalVignette }) => {
      const vignette = createNaturalVignette({ heightAt, terrain });
      group.add(vignette);
      return vignette.userData.ready;
    });
  } else if (import.meta.env.DEV && new URLSearchParams(location.search).get('sceneAsset') === 'continuous-terrain') {
    group.userData.natureKitReady = import('./continuous-terrain-trial.js').then(({ createContinuousTerrainTrial }) => {
      const kit = createContinuousTerrainTrial({ heightAt });
      group.add(kit);
      return kit.userData.ready;
    });
  } else if (import.meta.env.DEV && new URLSearchParams(location.search).get('sceneAsset') === 'nature-kit-adapted') {
    group.userData.natureKitReady = import('./nature-kit-adapted.js').then(({ createNatureKitAdapted }) => {
      const kit = createNatureKitAdapted({ heightAt });
      group.add(kit);
      return kit.userData.ready;
    });
  } else if (import.meta.env.DEV && new URLSearchParams(location.search).get('sceneAsset') === 'nature-kit') {
    group.userData.natureKitReady = import('./nature-kit-trial.js').then(({ createNatureKitTrial }) => {
      const kit = createNatureKitTrial({ heightAt });
      group.add(kit);
      return kit.userData.ready;
    });
  } else if (import.meta.env.DEV && new URLSearchParams(location.search).get('sceneAsset') === 'landform') {
    group.userData.landformReady = import('./landform-trial.js').then(({ createLandformTrial }) => {
      const landform = createLandformTrial({ heightAt });
      group.add(landform);
      return landform.userData.ready;
    });
  } else if (import.meta.env.DEV && new URLSearchParams(location.search).get('habitat') === 'open-coast') {
    group.userData.habitatReady = import('./open-coast-habitat.js').then(({ createOpenCoastHabitat }) => {
      const habitat = createOpenCoastHabitat({ heightAt, terrain });
      group.add(habitat);
      return habitat.userData.ready;
    });
  } else if (import.meta.env.DEV && new URLSearchParams(location.search).get('composition') === 'grass-jacaranda') {
    group.userData.compositionReady = import('./coastal-vignette.js').then(({ createCoastalVignette }) => {
      const vignette = createCoastalVignette({ heightAt, terrain });
      group.add(vignette);
      return vignette.userData.ready;
    });
  } else if (import.meta.env.DEV && ['trial', 'source', 'mature'].includes(new URLSearchParams(location.search).get('vegetation'))) {
    group.userData.vegetationReady = import('./coastal-vegetation.js').then(async ({ createCoastalVegetation }) => {
      const vegetation = createCoastalVegetation({ heightAt,
        useOriginal: new URLSearchParams(location.search).get('vegetation') === 'source',
        mature: new URLSearchParams(location.search).get('vegetation') === 'mature' });
      group.add(vegetation);
      const state = await vegetation.userData.ready;
      if (state.status === 'loaded' && new URLSearchParams(location.search).get('vegetation') === 'mature') {
        while (!window.__world) await new Promise(resolve => setTimeout(resolve, 10));
        try { await vegetation.userData.register(window.__world); }
        catch (error) { vegetation.userData.dispose(); throw error; }
      }
      return state;
    });
  }
  return {
    group,
    terrain,
    coast,
    river,
    bounds: MAP_BOUNDS,
    heightAt,
    slopeAt,
    biomeAt,
    landness: (x, z) => landness(x, z) > 0.2,
    treeCount: placed,
    updateShadow,
    update(_dt, camera) { if (camera) updateForestLOD(camera); },
  };
}
