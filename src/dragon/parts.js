import * as THREE from 'three';
import { clamp, smoothstep, framesAlong } from './util.js';

const ZERO = new THREE.Vector3();
const _tubeTmp = new THREE.Vector3();
const _tubeRad = new THREE.Vector3();
const _tubeDTheta = new THREE.Vector3();
const _tubeDLong = new THREE.Vector3();
const _tubeNCalc = new THREE.Vector3();
const _defNear = new THREE.Color('#fbead2');
const _defFar = new THREE.Color('#eaba7f');
const _defEdge = new THREE.Color('#a3622b');
const _defVein = new THREE.Color('#c07f43');
const _defDeep = new THREE.Color('#d69a55');

// A part's previous sphere usually still bounds its rewritten local vertices.
// One containment walk is cheaper than the two passes and allocation inside
// computeBoundingSphere, and the display copies whatever sphere this leaves, so
// it only has to be valid. Recompute when a vertex escapes or the bound is bad.
function refreshBounds(geo) {
  const sphere = geo.boundingSphere;
  if (sphere) {
    const { x, y, z } = sphere.center, r = sphere.radius;
    if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z) && Number.isFinite(r)) {
      const a = geo.attributes.position.array, r2 = r * r;
      let i = 0;
      for (; i < a.length; i += 3) {
        const dx = a[i] - x, dy = a[i + 1] - y, dz = a[i + 2] - z;
        if (dx * dx + dy * dy + dz * dz > r2) break;
      }
      if (i >= a.length) return;
    }
  }
  geo.computeBoundingSphere();
}

function copyMembraneValue(value) {
  if (value?.clone) return value.clone();
  if (ArrayBuffer.isView(value)) return value.slice();
  if (Array.isArray(value)) return value.map(copyMembraneValue);
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, copyMembraneValue(v)]));
  return value;
}

class MembraneTarget {
  #ribs;
  #options;
  constructor(ribs, options) {
    const point = p => p && [p.x, p.y, p.z].every(Number.isFinite);
    if (!Array.isArray(ribs) || !ribs.length || ribs.some(row =>
      !Array.isArray(row) || row.length < 2 || row.some(p => !point(p))))
      throw new TypeError('Membrane target requires finite rib points');
    if (!Object.hasOwn(options, 'hinge')) throw new TypeError('Membrane target requires explicit hinge or null');
    const h = options.hinge;
    if (h !== null && typeof h !== 'object') throw new TypeError('Membrane hinge must be a frame or null');
    if (h && (!point(options.wrist) || !point(h.wrist) ||
      ['hingeNormal', 'hingeAxis', 'hingeTangent'].some(k => !point(h[k])) ||
      ![1, -1].includes(options.hingeSide) ||
      ['x', 'y', 'z'].some(k => options.wrist[k] !== h.wrist[k])))
      throw new TypeError('Membrane target requires a matching wrist and complete hinge frame');
    this.#ribs = copyMembraneValue(ribs);
    this.#options = copyMembraneValue(options);
    Object.freeze(this);
  }
  snapshot(ribs, spans) {
    if (this.#ribs.length !== ribs || this.#ribs.some(row => row.length < spans))
      throw new TypeError('Membrane target topology does not match captured sheet');
    return { ribs: copyMembraneValue(this.#ribs), options: copyMembraneValue(this.#options) };
  }
}

/**
 * A tube of fixed topology whose vertices are rewritten every frame.
 * Used for the spine, neck, tail, limbs and wing bones — pre-allocating means
 * deformation costs nothing but the vertex writes.
 */
export class Tube {
  constructor({ rings, sides, name = 'tube', capStart = false, capEnd = false } = {}) {
    this.rings = rings;
    this.sides = sides;
    this.capStart = capStart;
    this.capEnd = capEnd;
    const capVerts = (capStart ? 1 : 0) + (capEnd ? 1 : 0);
    const vertCount = rings * sides + capVerts;
    const pos = new Float32Array(vertCount * 3);
    const col = new Float32Array(vertCount * 3);
    const nrm = new Float32Array(vertCount * 3);
    // (arc length along the tube, angle around it, local radius). The hide's scale lattice
    // used world axes, which only worked where the tube happened to run along
    // Z: on the belly the wrap angle collapsed to a constant, and over the neck
    // and tail — the two most strongly banded parts of the painting's animal —
    // the rows ran diagonally across the grain.
    // The radius is in here because plate size has to follow the limb: at a
    // fixed world size a hide that looks right over the ribs becomes long thin
    // strips down a tail a third as thick.
    const skn = new Float32Array(vertCount * 3);
    // body-space uv: u runs tail->head, v runs around the barrel (v=0 back,
    // v=0.5 belly). The skin shader uses it for scales and belly scutes.
    const uv = new Float32Array(vertCount * 2);
    for (let i = 0; i < rings; i++) {
      for (let j = 0; j < sides; j++) {
        const k = (i * sides + j) * 2;
        uv[k] = i / (rings - 1);
        uv[k + 1] = j / sides;
        const v = (i * sides + j) * 3;
        skn[v + 1] = j / sides;
      }
    }
    const idx = [];
    for (let i = 0; i < rings - 1; i++) {
      for (let j = 0; j < sides; j++) {
        const j2 = (j + 1) % sides;
        const a = i * sides + j;
        const b = i * sides + j2;
        const c = (i + 1) * sides + j2;
        const d = (i + 1) * sides + j;
        // order chosen so the surface normal points outward
        idx.push(a, c, b, a, d, c);
      }
    }
    // optional caps: a single fan centre per end, so tubes never show their
    // hollow inside through the muzzle or a stump
    let next = rings * sides;
    this.capStartAt = capStart ? next++ : -1;
    this.capEndAt = capEnd ? next++ : -1;
    // Cap winding is the *opposite* of the barrel's, and getting it wrong is
    // invisible on a thin horn (radius ~0) but punches a hole in every blunt
    // end: with the fan built the other way round the snout tip was back-face
    // culled and the muzzle showed the sky through it.
    if (capStart) {
      for (let j = 0; j < sides; j++) {
        const j2 = (j + 1) % sides;
        idx.push(this.capStartAt, j, j2);
      }
    }
    if (capEnd) {
      const base = (rings - 1) * sides;
      for (let j = 0; j < sides; j++) {
        const j2 = (j + 1) % sides;
        idx.push(this.capEndAt, base + j2, base + j);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setAttribute('aSkin', new THREE.BufferAttribute(skn, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setIndex(idx);
    this.geometry = geo;
    this.geo = geo;
    this.name = name;
    this._frames = Array.from({ length: rings }, () => ({
      tangent: new THREE.Vector3(),
      side: new THREE.Vector3(),
      up: new THREE.Vector3(),
      normal: new THREE.Vector3(),
      binormal: new THREE.Vector3(),
    }));
  }

  /**
   * @param {THREE.Vector3[]} path      centre line, one point per ring
   * @param {object} o
   *   radii    number[]  half width per ring (side axis)
   *   radiiY   number[]  half height per ring (up axis)
   *   top/belly/side  THREE.Color  colour ramp around the circumference
   *   ramp     optional [[c, Color], ...] replacing the three-stop ramp
   *   stripe   number[]  per-ring darkening 0..1
   *   flatten  number[]  per-ring belly flattening 0..1
   *   square   number[]  0 = round section, 1 = slab-sided superellipse
   *   offsetY  number[]  per-ring vertical shift of the cross-section
   */
  set(path, o) {
    const { sides, rings } = this;
    if (path.length !== rings) {
      throw new Error(`${this.name}: path has ${path.length} points but the tube was built for ${rings} rings`);
    }
    const pos = this.geo.attributes.position.array;
    const col = this.geo.attributes.color.array;
    const nrm = this.geo.attributes.normal.array;
    const fr = framesAlong(path, undefined, this._frames);
    const tmp = _tubeTmp;
    const rad = _tubeRad;
    const skn = this.geo.attributes.aSkin.array;
    // arc length measured from the *start* of the path, so the plates keep a
    // constant size in world units all the way down a tapering limb
    let arc = 0;
    for (let i = 0; i < rings; i++) {
      if (i > 0) arc += path[i].distanceTo(path[i - 1]);
      const rad = o.radii[i];
      for (let j = 0; j < sides; j++) {
        const v = (i * sides + j) * 3;
        skn[v] = arc;
        skn[v + 2] = rad;
      }
    }

    for (let i = 0; i < rings; i++) {
      const f = fr[Math.min(i, fr.length - 1)];
      const rx = o.radii[i];
      const ry = o.radiiY ? o.radiiY[i] : rx;
      const offY = o.offsetY ? o.offsetY[i] : 0;
      const flat = o.flatten ? o.flatten[i] : 0;
      const stripe = o.stripe ? o.stripe[i] : 0;
      const cTop = o.top, cSide = o.side, cBelly = o.belly;

      const sq = o.square ? o.square[i] : 0;
      const keel = o.keel ? o.keel[i] : 0;
      const pect = o.pectoral ? o.pectoral[i] : 0;
      const groove = o.spineGroove ? o.spineGroove[i] : 0;
      const girdle = o.girdle ? o.girdle[i] : 0;
      const flute = o.flute ? o.flute[i] : 0;
      const hasSculpt = (keel !== 0) || (pect !== 0) || (groove !== 0) || (girdle !== 0) || (flute !== 0) || !!o.sculpt;

      for (let j = 0; j < sides; j++) {
        const th = (j / sides) * Math.PI * 2;
        const ccu = Math.cos(th), csu = Math.sin(th);
        // superellipse: blowing the exponent out past 2 turns the section from
        // an ellipse into a slab, which is what gives a skull its flat planes
        const e = sq > 0 ? 2 / (2 + sq * 5.5) : 1;
        let cu = ccu, su = csu;
        if (sq > 0) {
          cu = (cu < 0 ? -1 : 1) * Math.pow(Math.abs(cu), e);
          su = (su < 0 ? -1 : 1) * Math.pow(Math.abs(su), e);
        }
        // squashed underneath so the belly reads flat and heavy
        let rr = 1;
        const down = clamp(-cu, 0, 1);
        rr *= 1 + flat * down * 0.55;

        let sx = su * rx * rr;
        let sy = cu * ry * rr + offY;

        if (hasSculpt) {
          const absSu = Math.abs(csu);
          // Sternal keel ridge along ventral midline (ccu ~ -1, csu ~ 0)
          if (keel !== 0 && ccu < -0.15) {
            const kMask = Math.pow(clamp((-ccu - 0.15) / 0.85, 0, 1), 1.8) * Math.exp(-csu * csu * 10.0);
            sy -= keel * ry * kMask;
          }
          // Paired pectoral / ventrolateral muscle bellies flanking the sternum
          if (pect !== 0 && ccu < 0.25) {
            const pLat = Math.exp(-Math.pow(absSu - 0.56, 2) * 14.0);
            const pVert = smoothstep(0.25, -0.35, ccu) * smoothstep(-0.98, -0.42, ccu);
            const pSw = pect * pLat * pVert;
            sx += (csu < 0 ? -1 : 1) * rx * pSw * 0.55;
            sy -= ry * pSw * 0.75;
          }
          // Dorsal epaxial muscle ridges & shallow median vertebral trough
          if (groove !== 0 && ccu > 0.25) {
            const gVert = Math.pow(clamp((ccu - 0.25) / 0.75, 0, 1), 1.5);
            const paraRidge = Math.exp(-Math.pow(absSu - 0.34, 2) * 28.0) * 0.65;
            const midDip = Math.exp(-csu * csu * 36.0) * 0.48;
            sy += groove * ry * gVert * (paraRidge - midDip);
          }
          // Dorsolateral scapular / pelvic muscular girdle bosses
          if (girdle !== 0) {
            const gLat = Math.exp(-Math.pow(ccu - 0.22, 2) * 7.5) * Math.exp(-Math.pow(absSu - 0.86, 2) * 10.0);
            sx += (csu < 0 ? -1 : 1) * girdle * rx * gLat * 0.85;
            sy += girdle * ry * gLat * 0.42;
          }
          // Circumferential muscular/tendon fluting on limbs, horns, or tail
          if (flute !== 0) {
            const fl = 1 + flute * (0.65 * Math.cos(th * 4) + 0.35 * Math.cos(th * 6));
            sx *= fl;
            sy = (sy - offY) * fl + offY;
          }
          if (o.sculpt) {
            const d = o.sculpt(i, th, ccu, csu, rx, ry);
            if (d) {
              sx += d.dx || 0;
              sy += d.dy || 0;
            }
          }
        }

        tmp.copy(f.up).multiplyScalar(sy)
          .addScaledVector(f.side, sx);
        // Surface normal from the section's own gradient, not from the radial
        // direction. On a round section the two are identical, so this is a
        // no-op for every limb and horn; on a slab-sided one (the skull) they
        // differ by up to 40 degrees, and the radial normal shades a box as if
        // it were a cylinder — which is why the head had no planes and no
        // crease at the brow however boxy its stations were made.
        //
        // For x = a·|sin|^e, y = b·|cos|^e the implicit exponent is p = 2/e,
        // so the normal goes as |sin|^(2-e) across and |cos|^(2-e) up.
        const ne = 2 - e;
        const nx = (su < 0 ? -1 : 1) * Math.pow(Math.abs(su), ne) / (rx || 1);
        const ny = (cu < 0 ? -1 : 1) * Math.pow(Math.abs(cu), ne) / (ry || 1);
        rad.copy(f.up).multiplyScalar(ny).addScaledVector(f.side, nx).normalize();
        const p = path[i];
        const k = (i * sides + j) * 3;
        pos[k] = p.x + tmp.x;
        pos[k + 1] = p.y + tmp.y;
        pos[k + 2] = p.z + tmp.z;
        nrm[k] = rad.x; nrm[k + 1] = rad.y; nrm[k + 2] = rad.z;

        // Circumferential colour ramp around the section (c = cos(theta), +1
        // at the spine, 0 at the widest point, -1 at the belly).
        //
        // Three stops is not enough for the reference's hide, which runs taupe
        // at the spine, taupe to the widest point, then *orange* on the flank
        // and cream only at the throat: with top/side/belly the orange can
        // only occupy the whole lower half, so the flank went cream and the
        // back went rust. `ramp` is an optional [c, colour] list, descending,
        // interpolated linearly between its stops.
        const c = ccu;
        let r, g, b;
        // `ramp` may also be a function of the ring index, so a surface can
        // change its colour split along its length — the skull needs a grey
        // muzzle and an orange cheek, which one circumferential ramp cannot do.
        if (o.ramp) {
          const R = typeof o.ramp === 'function' ? o.ramp(i) : o.ramp;
          let s = 0;
          while (s < R.length - 2 && c < R[s + 1][0]) s++;
          const [c0, k0] = R[s], [c1, k1] = R[s + 1];
          const span = c0 - c1;
          const t = clamp(span > 1e-6 ? (c0 - c) / span : 0, 0, 1);
          r = k0.r + (k1.r - k0.r) * t;
          g = k0.g + (k1.g - k0.g) * t;
          b = k0.b + (k1.b - k0.b) * t;
        } else if (c >= 0) {
          const t = smoothstep(0.0, 1.0, c);
          r = cSide.r + (cTop.r - cSide.r) * t;
          g = cSide.g + (cTop.g - cSide.g) * t;
          b = cSide.b + (cTop.b - cSide.b) * t;
        } else {
          const t = smoothstep(0.0, 1.0, -c);
          r = cSide.r + (cBelly.r - cSide.r) * t;
          g = cSide.g + (cBelly.g - cSide.g) * t;
          b = cSide.b + (cBelly.b - cSide.b) * t;
        }
        const dark = 1 - stripe * 0.85;
        col[k] = r * dark; col[k + 1] = g * dark; col[k + 2] = b * dark;
      }
    }
    // Refine normals across circumferential and longitudinal neighbors when anatomical sculpting is active
    if (o.computeNormals || o.keel || o.pectoral || o.spineGroove || o.girdle || o.flute || o.sculpt) {
      const dTheta = _tubeDTheta;
      const dLong = _tubeDLong;
      const nCalc = _tubeNCalc;
      for (let i = 0; i < rings; i++) {
        const iPrev = Math.max(0, i - 1);
        const iNext = Math.min(rings - 1, i + 1);
        for (let j = 0; j < sides; j++) {
          const jPrev = (j - 1 + sides) % sides;
          const jNext = (j + 1) % sides;
          const k = (i * sides + j) * 3;
          const kPrevJ = (i * sides + jPrev) * 3;
          const kNextJ = (i * sides + jNext) * 3;
          const kPrevI = (iPrev * sides + j) * 3;
          const kNextI = (iNext * sides + j) * 3;
          dTheta.set(
            pos[kNextJ] - pos[kPrevJ],
            pos[kNextJ + 1] - pos[kPrevJ + 1],
            pos[kNextJ + 2] - pos[kPrevJ + 2],
          );
          dLong.set(
            pos[kNextI] - pos[kPrevI],
            pos[kNextI + 1] - pos[kPrevI + 1],
            pos[kNextI + 2] - pos[kPrevI + 2],
          );
          nCalc.crossVectors(dLong, dTheta);
          if (nCalc.lengthSq() > 1e-10) {
            nCalc.normalize();
            // Ensure outward orientation matches the analytical section normal
            if (nCalc.x * nrm[k] + nCalc.y * nrm[k + 1] + nCalc.z * nrm[k + 2] < 0) {
              nCalc.negate();
            }
            nrm[k] = nrm[k] * 0.35 + nCalc.x * 0.65;
            nrm[k + 1] = nrm[k + 1] * 0.35 + nCalc.y * 0.65;
            nrm[k + 2] = nrm[k + 2] * 0.35 + nCalc.z * 0.65;
            const len = Math.hypot(nrm[k], nrm[k + 1], nrm[k + 2]) || 1;
            nrm[k] /= len; nrm[k + 1] /= len; nrm[k + 2] /= len;
          }
        }
      }
    }
    // cap centres
    if (this.capStartAt >= 0) {
      const i = this.capStartAt;
      skn[i * 3] = 0; skn[i * 3 + 1] = 0.5; skn[i * 3 + 2] = o.radii[0];
      const p0 = path[0];
      const f0 = fr[0];
      pos[i * 3] = p0.x - f0.tangent.x * 0.01;
      pos[i * 3 + 1] = p0.y - f0.tangent.y * 0.01;
      pos[i * 3 + 2] = p0.z - f0.tangent.z * 0.01;
      nrm[i * 3] = -f0.tangent.x; nrm[i * 3 + 1] = -f0.tangent.y; nrm[i * 3 + 2] = -f0.tangent.z;
      col[i * 3] = o.side.r * 0.9; col[i * 3 + 1] = o.side.g * 0.9; col[i * 3 + 2] = o.side.b * 0.9;
    }
    if (this.capEndAt >= 0) {
      const i = this.capEndAt;
      skn[i * 3] = arc; skn[i * 3 + 1] = 0.5; skn[i * 3 + 2] = o.radii[rings - 1];
      const p1 = path[rings - 1];
      const f1 = fr[fr.length - 1];
      pos[i * 3] = p1.x + f1.tangent.x * 0.01;
      pos[i * 3 + 1] = p1.y + f1.tangent.y * 0.01;
      pos[i * 3 + 2] = p1.z + f1.tangent.z * 0.01;
      nrm[i * 3] = f1.tangent.x; nrm[i * 3 + 1] = f1.tangent.y; nrm[i * 3 + 2] = f1.tangent.z;
      col[i * 3] = o.belly.r * 0.9; col[i * 3 + 1] = o.belly.g * 0.9; col[i * 3 + 2] = o.belly.b * 0.9;
    }

    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
    this.geo.attributes.normal.needsUpdate = true;
    this.geo.attributes.aSkin.needsUpdate = true;
    refreshBounds(this.geo);
    return this;
  }
}

/**
 * The wing membrane.
 *
 * Built as a fan of "ribs": the leading edge plus one rib per finger plus a rib
 * that runs to the hip. Between neighbouring ribs the surface is interpolated,
 * with a scallop pulled in toward the wrist along the trailing edge and a lag
 * term that lets the sheet trail behind the bones as the wing beats.
 */
export class Membrane {
  /** Owned immutable target, independent of any integration history. */
  static captureTarget(ribPoints, options) { return new MembraneTarget(ribPoints, options); }

  constructor({ ribs = 5, spans = 22, cols = 4, name = 'membrane' } = {}) {
    this.ribs = ribs;
    this.spans = spans;   // samples along each rib
    this.cols = cols;     // interpolated columns between neighbouring ribs
    this.totalCols = (ribs - 1) * cols + 1;
    const vertCount = this.totalCols * spans;
    const pos = new Float32Array(vertCount * 3);
    const col = new Float32Array(vertCount * 3);
    const idx = [];
    for (let c = 0; c < this.totalCols - 1; c++) {
      for (let k = 0; k < spans - 1; k++) {
        const a = c * spans + k;
        const b = (c + 1) * spans + k;
        const d = c * spans + k + 1;
        const e = (c + 1) * spans + k + 1;
        idx.push(a, d, e, a, e, b);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setIndex(idx);
    this.geo = geo;
    this.geometry = geo;
    this.name = name;
    this._prev = null;   // lagged positions for the billow
    this._cur = new Float32Array(vertCount * 3);
    this._tmp = new THREE.Vector3();
    this._dir = new THREE.Vector3();
    this._lagOrigin = new THREE.Vector3();
    this._lagNormal = new THREE.Vector3();
    this._lagAxis = new THREE.Vector3();
    this._lagTangent = new THREE.Vector3();
    this._hingeReady = false;
    this._palette = Array.from({ length: 5 }, () => new THREE.Color(-1, -1, -1));
    this._lagShape = Float32Array.from({ length: vertCount }, (_, i) => {
      const c = Math.floor(i / spans), v = (i % spans) / (spans - 1);
      return Math.sin(Math.PI * (c % cols) / cols) ** 2 * Math.sin(Math.PI * v) ** 2;
    });
  }

  /**
   * Own the current pre-transition lag, hinge frame, palette and geometry.
   * Each call creates a fresh producer; its geometry is owned by the caller.
   */
  captureState() {
    const copy = copyMembraneValue;
    const layout = { ribs: this.ribs, spans: this.spans, cols: this.cols, name: this.name };
    const fields = ['_prev', '_cur', '_lagOrigin', '_lagNormal', '_lagAxis',
      '_lagTangent', '_hingeReady', '_palette', '_lagShape'];
    const state = Object.fromEntries(fields.map(k => [k, copy(this[k])]));
    const geometry = this.geo.clone();
    return () => {
      const membrane = new Membrane(layout);
      for (const k of fields) membrane[k] = copy(state[k]);
      membrane.geo.dispose();
      membrane.geo = membrane.geometry = geometry.clone();
      return membrane;
    };
  }

  /**
   * Capture one transition without advancing live lag or hinge history.
   * Each evaluation runs the existing algorithm on detached state and returns
   * a new geometry, owned and disposed by the caller. Optional per-evaluation
   * membrane option overrides are copied; captured inputs stay unchanged.
   * The second argument may replace the owned rib/hinge target, never the
   * captured pre-transition lag history or dt.
   */
  captureEvaluation(ribPoints, o, dt) {
    const copy = copyMembraneValue;
    const create = this.captureState();
    const layout = { ribs: this.ribs, spans: this.spans };
    const options = copy(o);
    const capturedTarget = Membrane.captureTarget(ribPoints, { ...o, hinge: o.hinge ?? null });
    return (overrides = {}, target = capturedTarget) => {
      if (!(target instanceof MembraneTarget)) throw new TypeError('Expected an owned membrane target');
      const next = target.snapshot(layout.ribs, layout.spans);
      const membrane = create();
      membrane.update(next.ribs, { ...options, ...next.options, ...copy(overrides) }, dt);
      return membrane.geometry;
    };
  }

  /**
   * @param {THREE.Vector3[][]} ribPoints  ribPoints[rib][span]
   * @param {object} o  { wrist, scallop, sag, billow, hinge, hingeSide, cNear, cFar, cEdge, edgeT }
   */
  update(ribPoints, o, dt, recomputeNormals = true) {
    const { spans, cols, totalCols, ribs } = this;
    const tmp = this._tmp;
    const dirTmp = this._dir;
    const wrist = o.wrist;

    for (let c = 0; c < totalCols; c++) {
      const ribA = Math.min(ribs - 1, Math.floor(c / cols));
      const ribB = Math.min(ribs - 1, ribA + 1);
      const t = (c % cols) / cols;
      const ribF = c / (totalCols - 1);   // 0 at the leading edge, 1 at the hip
      const ease = t * t * (3 - 2 * t);
      for (let k = 0; k < spans; k++) {
        const A = ribPoints[ribA][k];
        const B = ribPoints[ribB][k];
        tmp.lerpVectors(A, B, ease);

        const v = k / (spans - 1);
        // scalloped trailing edge: the sheet dips in between finger tips. Kept
        // shallow and late — a deep scallop leaves the finger bones poking out
        // past the sheet as bare spikes, which reads as a skeleton
        // panels 0..2 are the finger webs; panel 3 is the sheet back to the
        // body, whose edge is the flank and must not be notched
        // ribA 0 is the web between the leading digit and the first free one.
        // It used to be skipped, which left the biggest panel on the wing with
        // a dead-straight margin — the one margin the painting scallops
        // hardest, a deep V running back toward the wrist.
        if (ribA >= 0 && ribA <= 3 && o.scallop > 0) {
          const bulge = Math.sin(Math.PI * t);
          // 0.30, not 0.62: starting the bite this early inside the rib makes
          // the margin a broad smooth arc instead of a sharp notch at each tip.
          // The painting's webs are deep but *gentle* — a shallow, wide scoop
          // across the whole panel, where a late falloff draws a sawtooth.
          const outer = smoothstep(0.30, 1.0, v);
          const amt = o.scallop * bulge * outer;
          if (amt > 0.0001 && wrist) {
            const dir = dirTmp.subVectors(wrist, tmp).normalize();
            tmp.addScaledVector(dir, amt);
          }
        }
        // Keep the authored camber/ripple amplitude, but reflect any inward
        // excursion at the material hinge. Both full sheets remain present.
        let bow = 0;
        if (o.sag) {
          // Billow *per panel*, peaking halfway between two digits and zero on
          // the bones. A single dome across the whole fan (keyed to ribF) left
          // every panel a flat ruled surface, so the sheet read as folded paper
          // with a hard crease at each finger.
          const spanShape = 0.42 + 0.58 * Math.sin(Math.PI * clamp(ribF, 0, 1));
          // zero *on* the bones: any bow at the rib pushes the sheet past the
          // finger tube and hides it from the far side
          const panelShape = Math.sin(Math.PI * t);
          const chordShape = Math.sin(Math.PI * Math.pow(v, 0.68));
          bow += o.sag * spanShape * panelShape * chordShape;
        }
        // Soft spanwise wrinkles. The plagiopatagium is one patch of sheet
        // stretched between the arm and the flank, and with only a single dome
        // of sag it lit as one flat plane — the biggest pale surface on the
        // animal, and the one that read as paper. Two or three shallow folds
        // across the chord give it something to shade.
        if (o.ripple) {
          const tw = t;
          const rip = Math.sin(Math.PI * 3.1 * tw + 0.55) * 0.62
            + Math.sin(Math.PI * 5.3 * tw + 1.9) * 0.26;
          // Zero slope at the shared edge as well as zero displacement.
          // The old fractional power made an infinite-slope crease there.
          const ends = Math.pow(Math.max(0, Math.sin(Math.PI * v)), 2);
          bow += o.ripple * rip * ends * Math.sin(Math.PI * t);
        }
        const billow = o.billow ?? ZERO;
        tmp.addScaledVector(billow, bow);
        if (o.hinge) {
          const inward = billow.dot(o.hinge.hingeNormal) * bow;
          if (inward * o.hingeSide < 0) tmp.addScaledVector(o.hinge.hingeNormal, -2 * inward);
        }
        const idx = (c * spans + k) * 3;
        this._cur[idx] = tmp.x;
        this._cur[idx + 1] = tmp.y;
        this._cur[idx + 2] = tmp.z;
      }
    }

    const pos = this.geo.attributes.position.array;
    if (!this._prev || dt <= 0) {
      pos.set(this._cur);
      this._prev = Float32Array.from(this._cur);
    } else {
      // One-pole lag: the membrane trails the bones, which is what makes a
      // beating wing look like cloth instead of cardboard.
      //
      // lagFrac is a *time constant*, not a weight: it divides the smoothing
      // rate, so a small value means "locked to the bone". Using it as a plain
      // blend weight instead would make small values mean "never moves", and
      // every vertex pinned to a bone would freeze in place while the skeleton
      // flew out from under it.
      const lambda = o.lagLambda ?? 26;
      for (let i = 0; i < pos.length; i += 3) {
        const vertex = i / 3, column = Math.floor(vertex / spans), row = vertex % spans;
        const pinned = column % cols === 0 || row === 0 || row === spans - 1;
        // Free cloth lags; the neighborhood of a shared pinned edge must
        // approach the same rigid motion on both independently meshed sides.
        const lag = Math.max(0.05, (o.lagFrac ? o.lagFrac[i / 3] : 0.3) * this._lagShape[vertex]);
        const w = pinned ? 1 : 1 - Math.exp(-(lambda / lag) * dt);
        if (o.hinge && this._hingeReady && !pinned) {
          // Lag in material coordinates, not stale model-space coordinates:
          // transport last frame's cloth with the hinge before damping it.
          // Convex damping then preserves each sheet's signed halfspace.
          const h = o.hinge;
          const x = this._prev[i] - this._lagOrigin.x;
          const y = this._prev[i + 1] - this._lagOrigin.y;
          const z = this._prev[i + 2] - this._lagOrigin.z;
          const n = x * this._lagNormal.x + y * this._lagNormal.y + z * this._lagNormal.z;
          const a = x * this._lagAxis.x + y * this._lagAxis.y + z * this._lagAxis.z;
          const t = x * this._lagTangent.x + y * this._lagTangent.y + z * this._lagTangent.z;
          this._prev[i] = h.wrist.x + h.hingeNormal.x * n + h.hingeAxis.x * a + h.hingeTangent.x * t;
          this._prev[i + 1] = h.wrist.y + h.hingeNormal.y * n + h.hingeAxis.y * a + h.hingeTangent.y * t;
          this._prev[i + 2] = h.wrist.z + h.hingeNormal.z * n + h.hingeAxis.z * a + h.hingeTangent.z * t;
        }
        this._prev[i] += (this._cur[i + 0] - this._prev[i]) * w;
        this._prev[i + 1] += (this._cur[i + 1] - this._prev[i + 1]) * w;
        this._prev[i + 2] += (this._cur[i + 2] - this._prev[i + 2]) * w;
      }
      pos.set(this._prev);
    }
    this._hingeReady = !!o.hinge;
    if (o.hinge) {
      this._lagOrigin.copy(o.hinge.wrist);
      this._lagNormal.copy(o.hinge.hingeNormal);
      this._lagAxis.copy(o.hinge.hingeAxis);
      this._lagTangent.copy(o.hinge.hingeTangent);
    }

    // Colour. The reference sheet is bleached cream along the leading edge and
    // the outer panel, and only picks up warmth as it runs back toward the body
    // — so the gradient is inverted relative to how a cloth wing would shade.
    const col = this.geo.attributes.color.array;
    const ca = o.cNear ?? _defNear;     // leading edge / outer panel
    const cb = o.cFar ?? _defFar;       // toward the trailing edge
    const cc = o.cEdge ?? _defEdge;     // rim shade
    const vein = o.cVein ?? _defVein;
    const cd = o.cDeep ?? _defDeep;     // where it folds on the body
    // These washes depend on the palette and the fixed grid, never the pose.
    // Compare values as callers may mutate a Color in place.
    if (
      !ca.equals(this._palette[0]) ||
      !cb.equals(this._palette[1]) ||
      !cc.equals(this._palette[2]) ||
      !vein.equals(this._palette[3]) ||
      !cd.equals(this._palette[4])
    ) {
      this._palette[0].copy(ca);
      this._palette[1].copy(cb);
      this._palette[2].copy(cc);
      this._palette[3].copy(vein);
      this._palette[4].copy(cd);
      for (let c = 0; c < totalCols; c++) {
        const ribF = c / (totalCols - 1);
        // which panel of the wing we are in, and where inside it
        const panelT = (c % cols) / cols;
        for (let k = 0; k < spans; k++) {
          const v = k / (spans - 1);
          const i = (c * spans + k) * 3;

          // base wash
          // The chord-wise gradient is what the eye actually reads on a wing:
          // bleached along the leading edge, warming all the way back to the
          // trailing margin. Keyed to ribF (lead -> body) it starts at the arm,
          // not at 62% of the way back, so the whole inner sheet carries it.
          // 0.85 of the way to the warm root, not 0.55: on the painting the
          // plagiopatagium — the panel between the arm and the flank — is
          // distinctly *orange*, and only the digit fan is bleached cream. At
          // 0.55 the whole sheet read as one pale colour with a faint wash at
          // the far edge.
          const seamMatch = ribs > 2 ? (1.0 + (smoothstep(0.06, 0.92, v) - 1.0) * smoothstep(0.76, 1.0, ribF)) : 1.0;
          const kRoot = smoothstep(0.06, 0.92, ribF) * 0.85 * seamMatch;
          let r = ca.r + (cd.r - ca.r) * kRoot;
          let g = ca.g + (cd.g - ca.g) * kRoot;
          let b = ca.b + (cd.b - ca.b) * kRoot;
          // The sheet warms where it folds into the arm and the body and bleaches
          // out along the outer web. The old gradient ran the other way, so the
          // tips were tan and the wrist was paper.
          const tailFade = o.isArm ? 0.35 : (ribs > 2 ? (1.0 - smoothstep(0.76, 1.0, ribF)) : 1.0);
          const tail = smoothstep(0.62, 0.02, v) * 0.24 * tailFade;
          r += (cb.r - r) * tail; g += (cb.g - g) * tail; b += (cb.b - b) * tail;

          // veins: soft darkening along the bones, plus fine streaking running
          // outward from the wrist like a real blood supply
          const bone = o.isArm
            ? Math.pow(1 - Math.sin(Math.PI * Math.min(1, panelT * 1.02)), 3.2) * 0.45
            : Math.pow(1 - Math.sin(Math.PI * Math.min(1, panelT * 1.02)), 2.6);
          // A thin rim, not a wash: the painting's outer panels are the palest
          // thing on the animal, and holding a brown gradient over the last 40%
          // of every rib turned the digit fan salmon.
          const edgeMask = o.isArm ? smoothstep(0.55, 1.0, ribF) * 0.35 : (ribs > 2 ? (1.0 - 0.65 * smoothstep(0.78, 1.0, ribF)) : 1.0);
          const edge = smoothstep(0.80, 1.0, v) * edgeMask;
          // a few soft rays, not a 44-cycle comb — the fine version aliased into
          // a starburst of hard lines across the sheet
          const streak = Math.pow(Math.abs(Math.sin(v * 9.0 + ribF * 4.0)), 6) * (0.25 + 0.75 * v);
          // The reference sheet is pale almost everywhere: the bones are dark
          // lines *on* cream, not a brown wash over it. Weighting the vein this
          // heavily (it used to be 0.72/0.62) turned the whole wing the colour of
          // the bones.
          // The actual dark finger tubes already define the ribs. A broad
          // 66% vein wash doubled them into brown bands on compressed webs.
          const mixv = clamp(bone * 0.34 + edge * 0.24 + streak * 0.10, 0, 1);
          r += (vein.r - r) * mixv;
          g += (vein.g - g) * mixv;
          b += (vein.b - b) * mixv;

          // Thin hide lights from the inside: a soft bloom in the middle of each
          // panel, away from the bones, following the panel rather than the
          // sheet. That is what keeps the big pale areas from reading as paper.
          const glow = Math.sin(Math.PI * panelT) * Math.sin(Math.PI * Math.min(1, v * 1.12));
          r += 0.060 * glow; g += 0.048 * glow; b += 0.034 * glow;

          // the very outer edge shade, so the silhouette reads defined — a thin
          // rim, not a wash: at 0.62 over the last 14% it painted a brown border
          // round every panel
          const rim = smoothstep(0.93, 1.0, v) * 0.38 * edgeMask;
          r += (cc.r - r) * rim; g += (cc.g - g) * rim; b += (cc.b - b) * rim;

          // mottling so the big sheet never reads as one flat colour swatch. The
          // first term is deliberately low-frequency: on a six-unit wing the fine
          // terms are sub-pixel and did nothing at chase distance, which is where
          // the sheet read as a single flat peach silhouette.
          const m = 1 + 0.060 * Math.sin(ribF * 6.3 + v * 4.1)
            + 0.035 * Math.sin(ribF * 17.0 + v * 23.0) + 0.02 * Math.sin(v * 61.0);
          // Directional cross-chord gradient, alternating web to web: each web
          // brightens toward one finger and falls into shade toward the next,
          // so the fan reads as curved sheets instead of an evenly tinted panel.
          const webDir = Math.floor(c / cols) % 2 === 0 ? 1 : -1;
          const webShade = 1 + webDir * 0.18 * (0.5 - panelT);
          col[i] = r * m * webShade; col[i + 1] = g * m * webShade; col[i + 2] = b * m * webShade;
        }
      }
      this.geo.attributes.color.needsUpdate = true;
    }

    this.geo.attributes.position.needsUpdate = true;
    // The fan sheet only needs new normals when its shape moved; one update of
    // lag at 60 Hz is well below a visible shading step. dt <= 0 is the first
    // frame or a forced repaint, which always recomputes.
    if (recomputeNormals) {
      this._normalTick = (this._normalTick ?? 0) + 1;
      if (dt <= 0 || (this._normalTick & 1) === 0) this.geo.computeVertexNormals();
    }
    refreshBounds(this.geo);
  }
}

/**
 * A row of dorsal spikes, all placed from the spine each frame.
 *
 * These are real 3D blades — a flattened cone swept back along the body — not
 * single triangles. A flat triangle is degenerate from most angles (and reads
 * as a hairline head-on), which is exactly how the first version vanished.
 */
export class SpikeStrip {
  constructor(count, name = 'spikes', { sides = 10, rings = 8 } = {}) {
    this.count = count;
    this.sides = sides;
    this.sidesN = sides;
    this.ringsN = rings;
    const per = sides * rings;
    this.per = per;
    const vertCount = count * per;
    const pos = new Float32Array(vertCount * 3);
    const nrm = new Float32Array(vertCount * 3);
    const col = new Float32Array(vertCount * 3);
    // Falcate dorsal horn-scale blade template: flared basal scale collar,
    // pinched anterior/posterior keel edge, lateral mid-rib flute, and swept-back scimitar tip.
    this.local = new Float32Array(per * 3);
    for (let r = 0; r < rings; r++) {
      const t = r / (rings - 1);
      const collar = Math.exp(-t * 11.0) * 0.24;
      const rad = (Math.pow(1 - t, 0.80) * 0.5 + collar * 0.5) + 0.002;
      const sweep = -0.34 * t * t - 0.08 * t * t * t;
      for (let s = 0; s < sides; s++) {
        const a = (s / sides) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        // Lateral mid-rib ridge + pinched sharp keel along fore/aft blade edges
        const rib = 1 + 0.16 * Math.cos(2 * a) * (1 - 0.65 * t);
        const edgePinch = 1 - 0.24 * Math.pow(Math.abs(sa), 1.6) * smoothstep(0.15, 0.95, t);
        const k = (r * sides + s) * 3;
        this.local[k] = ca * rad * rib * edgePinch;
        this.local[k + 1] = sa * rad * (1 + collar * 0.35) + sweep;
        this.local[k + 2] = t;
      }
    }
    // Closed body: quads round the barrel plus a base cap, so no back face
    // shows through when the blade is seen from below.
    //
    // Winding is the reverse of Tube's. Tube lays its ring out as
    // (side, up, tangent); this one lays it out as (across, tangent, dir), and
    // those two are opposite-handed — so the same triangle order that is
    // outward-facing on a limb would put every crest blade inside-out and
    // backface-cull the entire ridge away.
    //
    // One template, repeated per spike with the vertex block's offset baked in.
    // Sharing a single un-offset template makes every blade draw the *first*
    // spike's vertices, so the whole ridge collapses onto one spike at the tail.
    const idx = [];
    for (let i = 0; i < count; i++) {
      const o = i * per;
      for (let r = 0; r < rings - 1; r++) {
        for (let s = 0; s < sides; s++) {
          const s2 = (s + 1) % sides;
          const a = o + r * sides + s;
          const b = o + r * sides + s2;
          const c = o + (r + 1) * sides + s2;
          const d = o + (r + 1) * sides + s;
          idx.push(a, b, c, a, c, d);
        }
      }
      for (let s = 0; s < sides; s++) {
        const s2 = (s + 1) % sides;
        idx.push(o, o + s2, o + s);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setIndex(idx);
    this.geo = geo;
    this.geometry = geo;
    this.name = name;
    this._x = new THREE.Vector3();
    this._y = new THREE.Vector3();
    this._z = new THREE.Vector3();
  }

  /** bases/dirs/across: unit vectors in body space; heights/widths: number[] */
  set(bases, dirs, across, heights, widths, color, colorTip) {
    const pos = this.geo.attributes.position.array;
    const col = this.geo.attributes.color.array;
    const local = this.local;
    const per = this.per;
    for (let i = 0; i < this.count; i++) {
      const b = bases[i];
      const ty = this._y.copy(dirs[i]).normalize();
      const tx = this._x.copy(across[i]);
      tx.addScaledVector(ty, -tx.dot(ty));
      if (tx.lengthSq() < 1e-8) tx.set(1, 0, 0).addScaledVector(ty, -ty.x);
      tx.normalize();
      // third axis so the blade has thickness across the ridge
      const tz = this._z.crossVectors(ty, tx).normalize();
      const h = heights[i];
      // the section is an ellipse: thin across the body (tx), broad along it
      // (tz), so the spike reads as a blade rather than a thorn
      const halfWide = widths[i] * 0.5;
      // 0.24 of the width, not 0.16: a blade seen from straight above is a
      // hairline, and the chase camera spends most of its time looking down the
      // back — the ridge read as a dashed line pencilled along the spine.
      const halfThick = widths[i] * 0.24;
      const o = i * per * 3;
      for (let v = 0; v < per; v++) {
        const k = v * 3;
        const lx = local[k] * halfThick * 2, ly = local[k + 1] * halfWide * 2, lz = local[k + 2] * h;
        const j = o + k;
        pos[j] = b.x + tx.x * lx + tz.x * ly + ty.x * lz;
        pos[j + 1] = b.y + tx.y * lx + tz.y * ly + ty.y * lz;
        pos[j + 2] = b.z + tx.z * lx + tz.z * ly + ty.z * lz;
        const t = local[k + 2];
        const collarShade = 0.84 + 0.16 * smoothstep(0.0, 0.25, t);
        const cr = (color.r + (colorTip.r - color.r) * Math.pow(t, 0.85)) * collarShade;
        const cg = (color.g + (colorTip.g - color.g) * Math.pow(t, 0.85)) * collarShade;
        const cb = (color.b + (colorTip.b - color.b) * Math.pow(t, 0.85)) * collarShade;
        col[j] = cr; col[j + 1] = cg; col[j + 2] = cb;
      }
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
    // Blades are rewritten every pose but their local shape changes slowly;
    // refresh shading every other pose, one step of lag at most.
    this._normalTick = (this._normalTick ?? 0) + 1;
    if ((this._normalTick & 1) === 1) this.geo.computeVertexNormals();
    refreshBounds(this.geo);
  }
}

/** static tapered cone/thorn, built once and re-used for claws, horns, teeth */
export function makeCone({ length = 1, radius = 0.1, sides = 12, rings = 10, curve = 0.25, tipBend = 0 } = {}) {
  const capped = true;
  const path = [];
  const radii = [];
  const radiiY = [];
  const keel = [];
  for (let i = 0; i < rings; i++) {
    const t = i / (rings - 1);
    // Ungual talon arch: gentle proximal shaft curving into a sharp distal hook
    const bend = curve * length * (0.32 * t * t + 0.68 * t * t * t);
    path.push(new THREE.Vector3(tipBend * t * t, bend, t * length));
    const collar = Math.exp(-t * 14.0) * 0.14;
    const r = radius * (Math.pow(1 - t, 0.82) + collar) + 0.003;
    radii.push(r * 0.86);
    radiiY.push(r * 1.16);
    keel.push(0.18 * (1 - t));
  }
  const tube = new Tube({ rings, sides, capStart: capped, capEnd: capped });
  tube.set(path, {
    radii,
    radiiY,
    keel,
    top: new THREE.Color('#ffffff'),
    side: new THREE.Color('#f4ead8'),
    belly: new THREE.Color('#d8c6a8'),
  });
  return tube.geometry;
}
