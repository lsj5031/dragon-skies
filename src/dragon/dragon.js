import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL } from '../palette.js';
import { BODY, HEAD_SCALE, DragonRig } from './anatomy.js';
import { FlightController } from './flight.js';
import { Tube, Membrane, SpikeStrip, makeCone } from './parts.js';
import { resample, clamp, smoothstep, frameQuat, mulberry } from './util.js';
import {
  createCgEyeMaterial,
  createCgLidMaterial,
  createCgSkinMaterial,
  createCgSkinHeadMaterial,
  attachMembraneUv,
  createCgMembraneMaterial,
  createCgFrillMaterial,
  createCgBoneMaterial,
  createCgKeratinMaterial,
  createCgCrestMaterial,
  createCgClawMaterial,
  createCgToothMaterial,
  createCgMouthMaterial,
  createCgTongueMaterial,
} from './cg-materials.js';

const C = (h) => new THREE.Color(h);

/** world-space direction *toward* the sun, shared by every membrane material */
const _sunUniform = { value: new THREE.Vector3(0.3, 0.8, 0.4).normalize() };

/** keeps the membrane's transmitted-light term pointing at the real sun */
export function setMembraneSun(dir) {
  if (dir) _sunUniform.value.copy(dir).normalize();
}

const MAT = {
  skin: () => createCgSkinMaterial(),
  skinHead: () => createCgSkinHeadMaterial(),
  membrane: (rootTissue = false, panels = 4) => createCgMembraneMaterial(_sunUniform, rootTissue, panels),
  bone: () => createCgBoneMaterial(),
  horn: () => createCgKeratinMaterial({ vertexColors: false, color: PAL.dragon.horn }),
  crest: () => createCgCrestMaterial(),
  keratin: () => createCgKeratinMaterial({ vertexColors: true }),
  lid: () => createCgLidMaterial(),
  claw: () => createCgClawMaterial(),
  eye: () => createCgEyeMaterial(irisTexture()),
  pupil: () => new THREE.MeshBasicMaterial({ color: C(PAL.dragon.pupil) }),
};

// ------------------------------------------------------------------ head
/**
 * Station table lookup. Each row is [z, top, halfHeight, halfWidth, boxiness];
 * everything else about the skull is derived from those four numbers.
 */
function sampleTable(rows, z, col) {
  if (z <= rows[0][0]) return rows[0][col];
  const last = rows[rows.length - 1];
  if (z >= last[0]) return last[col];
  for (let i = 1; i < rows.length; i++) {
    if (z <= rows[i][0]) {
      const a = rows[i - 1], b = rows[i];
      const u = (z - a[0]) / (b[0] - a[0]);
      return a[col] + (b[col] - a[col]) * u;
    }
  }
  return last[col];
}

/**
 * Weld a list of placements of one base geometry into a single buffer. Teeth,
 * horns, brow ridges and frill blades are static, so they only need one draw
 * call per material instead of one per spike.
 */
function mergeParts(base, parts) {
  const geos = parts.map((p) => base.clone().applyMatrix4(p.m));
  const merged = mergeGeometries(geos, false);
  for (const gg of geos) gg.dispose();
  merged.computeBoundingSphere();
  return merged;
}

/** place a +Z-aligned cone at `pos` pointing along `dir`, bending toward `bend` */
function coneXform(pos, dir, bend, scale = 1) {
  const zA = dir.clone().normalize();
  const yA = bend.clone().addScaledVector(zA, -bend.dot(zA));
  if (yA.lengthSq() < 1e-6) yA.set(0, 1, 0).addScaledVector(zA, -zA.y);
  yA.normalize();
  const xA = new THREE.Vector3().crossVectors(yA, zA).normalize();
  const m = new THREE.Matrix4().makeBasis(xA, yA, zA);
  m.setPosition(pos);
  if (scale !== 1) m.multiply(new THREE.Matrix4().makeScale(scale, scale, scale));
  return m;
}

/**
 * The iris, painted once into a canvas and shared by every dragon.
 * Flat colour is what made the old eye read as a sticker: a real iris is
 * radial fibres, a bright inner ring and a hard dark limbus. The slit pupil is
 * part of the texture so it can be soft-edged instead of a black lozenge.
 */
const _clawDir = new THREE.Vector3();
const _clawTang = new THREE.Vector3();
const _clawQ = new THREE.Quaternion();
let _irisTex = null;
function irisTexture() {
  // Baseline 1.0 painter restored verbatim (review 1008: the CG 512px
  // texture's caustic/crypt/collarette layers made the pupil less bold than
  // the baseline's clean dark slit).
  if (_irisTex) return _irisTex;
  if (typeof document === 'undefined') return null;
  const S = 256, c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  const R = S * 0.5;
  const rnd = mulberry(9173);

  x.translate(R, R);
  // base: hot amber at the pupil falling to burnt orange at the rim
  const base = x.createRadialGradient(0, 0, R * 0.04, 0, 0, R);
  base.addColorStop(0.00, '#ffe58a');
  base.addColorStop(0.34, '#ffcb3f');
  base.addColorStop(0.62, '#f0a01c');
  base.addColorStop(0.80, '#c8730f');
  base.addColorStop(1.00, '#6d3405');
  x.fillStyle = base;
  x.beginPath(); x.arc(0, 0, R, 0, Math.PI * 2); x.fill();

  // radial fibres, crowding toward the rim
  x.lineCap = 'round';
  for (let i = 0; i < 260; i++) {
    const a = rnd() * Math.PI * 2;
    const inner = R * (0.16 + 0.22 * rnd());
    const outer = R * (0.80 + 0.19 * rnd());
    x.strokeStyle = rnd() < 0.5
      ? `rgba(255,226,130,${0.10 + 0.16 * rnd()})`
      : `rgba(150,74,8,${0.08 + 0.16 * rnd()})`;
    x.lineWidth = 0.7 + 1.6 * rnd();
    x.beginPath();
    x.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    x.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
    x.stroke();
  }

  // limbus: a hard dark ring, the single cheapest thing that stops an eye
  // looking like a painted circle
  x.strokeStyle = 'rgba(58,22,4,0.92)';
  x.lineWidth = R * 0.075;
  x.beginPath(); x.arc(0, 0, R * 0.962, 0, Math.PI * 2); x.stroke();
  x.strokeStyle = 'rgba(24,8,2,0.85)';
  x.lineWidth = R * 0.03;
  x.beginPath(); x.arc(0, 0, R * 1.0, 0, Math.PI * 2); x.stroke();

  // slit pupil: narrow, slightly waisted, soft at the ends
  const pw = R * 0.095, ph = R * 0.78;
  x.save();
  for (let i = 0; i < 4; i++) {
    x.fillStyle = `rgba(10,4,2,${0.22 + i * 0.24})`;
    x.beginPath();
    x.ellipse(0, 0, pw * (1 + i * 0.35), ph * (1 + i * 0.06), 0, 0, Math.PI * 2);
    x.fill();
  }
  x.restore();

  // a warm rim glow inside the pupil edge, as light comes through the iris
  x.strokeStyle = 'rgba(255,196,60,0.12)';
  x.lineWidth = R * 0.035;
  x.beginPath(); x.ellipse(0, 0, pw * 1.75, ph * 1.05, 0, 0, Math.PI * 2); x.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  _irisTex = tex;
  return tex;
}

/**
 * Upper skull stations. The table is built so the *underside* of every section
 * traces the mouth line: centre = top - halfHeight, so the bite sits at
 * top - 2*halfHeight, which runs -0.20 at the hinge up to -0.05 at the snout.
 * That rising bite is what lets the jaw hinge deep and still close flush.
 */
const SKULL = [
  // z     top    halfH  halfW  boxy
  //
  // Read as a skull, not a tube: the cranium swells to its widest at the
  // temple, a heavy brow shelf runs over the socket, and then both top and
  // depth step down onto the muzzle. Every row's underside traces the bite
  // line (top - 2*halfH), which climbs from -0.116 at the hinge to 0 at the
  // nose — that rising bite is what lets the jaw swing open.
  //
  // Widths are the real ones now (the old table was multiplied by 0.80 past
  // the brow, which is how the muzzle ended up a needle: 0.066 at the nose pad
  // against a 1.14-long head). The painting's muzzle is a blunt box — it keeps
  // roughly two thirds of the temple's width all the way to a rounded nose pad
  // — and that bluntness, not the length, is what stops it reading as a
  // crocodile. `boxy` climbs on the snout for the same reason: flat planes.
  // Width is 0.44 of the head's length at the temple. At 0.54 the skull was as
  // broad as it was deep and read as an egg from every angle; the painting's
  // head is a narrow wedge, and that narrowness is most of the "dragon" in it.
  [-0.32, 0.140, 0.098, 0.048, 0.02],   // neck stub, buried inside the neck
  [-0.22, 0.198, 0.140, 0.085, 0.06],
  // The cranium's top is nearly *flat* from the occiput to the brow — the
  // painting's skull has no dome, and a rising top line above the eye made the
  // head read as a duck's.
  [-0.12, 0.310, 0.185, 0.151, 0.10],   // occiput, tucked into the neck
  [-0.02, 0.346, 0.215, 0.199, 0.12],
  [ 0.08, 0.364, 0.226, 0.226, 0.42],   // cranium
  // Narrower across than through: at 1:1 the skull's flat top was as wide as
  // the head was deep, and from the front it read as a brick with eyes at the
  // corners. The painting's cranium is a narrow wedge over a deep jaw.
  [ 0.17, 0.386, 0.244, 0.212, 0.46],   // temple — widest point
  // The cheek swells *out* under the brow instead of tapering with it: the
  // painting's head is a flat grey plate sitting on a round orange cheek, and
  // the cheek is the widest thing on the skull. Widening it here (while the
  // muzzle below stays narrow) is what puts a step in the outline behind the
  // eye; without it the profile was one smooth wedge from occiput to nose.
  [ 0.25, 0.372, 0.250, 0.218, 0.50],   // brow shelf, the high point
  [ 0.31, 0.368, 0.240, 0.205, 0.48],   // brow ends
  // Smooth brow/muzzle stop and cheek-to-snout transition so the face flows into
  // a tapered reptilian wedge rather than stepping into a parallel square box.
  [ 0.332, 0.350, 0.213, 0.194, 0.38],
  [ 0.362, 0.330, 0.193, 0.172, 0.36],
  // Taper both roof height (halfH) and width (halfW) progressively along the
  // snout while keeping a subtle predatory wave along the upper lip margin.
  [ 0.46, 0.308, 0.168, 0.144, 0.44],   // nasal bridge
  [ 0.53, 0.290, 0.156, 0.134, 0.42],
  [ 0.60, 0.273, 0.144, 0.124, 0.40],
  [ 0.67, 0.256, 0.132, 0.115, 0.38],
  [ 0.74, 0.240, 0.121, 0.106, 0.36],
  [ 0.80, 0.227, 0.112, 0.098, 0.34],
  // Sleeker rostral shoulder and upturned nasal tip pad.
  [0.862, 0.216, 0.104, 0.089, 0.35],
  [0.892, 0.204, 0.086, 0.072, 0.28],   // the pad's own shoulder
  [0.914, 0.178, 0.058, 0.048, 0.20],   // the pad's front face
  [0.930, 0.138, 0.026, 0.024, 0.12],   // sculpted rostral tip
].map(([z, top, h, w, boxy]) => [z, top, h, w, boxy * 0.65]);
/** the mouth line: the underside of the skull's section at z */
function biteAt(z) {
  return sampleTable(SKULL, z, 1) - sampleTable(SKULL, z, 2) * 2;
}

export const JAW_PIVOT_Y = -0.115;

/**
 * Lower jaw. The top of every section is *derived from the bite line* rather
 * than tuned by hand: a hand-set column drifts out of register every time the
 * skull's height changes, and a jaw even 20 mm low shows the red mouth cavity
 * through the closed lip for the whole length of the head.
 */
const JAW = [
  // z_local  halfH  halfW  boxy
  // Deep, heavy and wide at the hinge (that mass is the cheek), then tapering
  // into a sleek predatory mandible that tucks cleanly inside the upper snout.
  [-0.09, 0.024, 0.038, 0.10],  // rounded ramus end, buried under cheek tissue
  [0.00, 0.066, 0.128, 0.16],
  [0.10, 0.070, 0.135, 0.22],
  [0.20, 0.076, 0.138, 0.22],
  [0.30, 0.072, 0.120, 0.20],
  [0.40, 0.069, 0.102, 0.18],
  [0.48, 0.059, 0.086, 0.17],
  [0.56, 0.048, 0.069, 0.16],
  [0.64, 0.036, 0.049, 0.14],
  [0.70, 0.022, 0.026, 0.12],  // stops short of the upper lip, as it should
].map(([z, h, w, sq]) => [z, biteAt(z + 0.14) + 0.016 - JAW_PIVOT_Y, h, w, sq]);

/** point on the upper skull's surface at station z, at angle th round the
 *  section (0 = spine, PI/2 = right flank, PI = bite line). */
function skullSurf(z, th, off = 0) {
  const top = sampleTable(SKULL, z, 1);
  const h = sampleTable(SKULL, z, 2);
  const w = sampleTable(SKULL, z, 3);
  const sq = sampleTable(SKULL, z, 4);
  const e = 2 / (2 + sq * 5.5);
  const cu = Math.cos(th), su = Math.sin(th);
  const sgn = (v) => (v < 0 ? -1 : 1);
  const x = sgn(su) * Math.pow(Math.abs(su), e) * w;
  const yy = sgn(cu) * Math.pow(Math.abs(cu), e) * h;
  // outward normal of a superellipse ~ (x/w^2, y/h^2)
  let nx = x / (w * w), ny = yy / (h * h);
  const l = Math.hypot(nx, ny) || 1;
  nx /= l; ny /= l;
  return { p: new THREE.Vector3(x + nx * off, top - h + yy + ny * off, z), n: new THREE.Vector3(nx, ny, 0) };
}

/** the skull's colour split behind the stop: grey plate, orange cheek */
const CHEEK_RAMP = [
  [1.00, C(PAL.dragon.headTop)],
  [0.62, C('#8b7161')],
  [0.34, C('#97785f')],
  // the break sits just under the eye: in the painting the taupe bridge and
  // the orange cheek meet in a line, not a gradient
  [0.06, C('#b87546')],
  [-0.26, C(PAL.dragon.cheek)],
  [-0.86, C('#b05e2c')],
  [-1.00, C(PAL.dragon.mouthDeep)],
];
/**
 * The muzzle: the grey plate is the *top plane only*. Measured off the
 * painting, the grey ends about 55 degrees from the spine and the side of the
 * muzzle is a warm rust-brown down to the lip — holding it grey all the way
 * down made the snout a grey sock with a hard vertical seam at the stop.
 */
const MUZZLE_RAMP = [
  // The snout's top plane is *not* the cranium's taupe. Sampling the painting's
  // muzzle at (398,248) gives #8c522f and (410,252) #9a6442 — a dark rust, a
  // full step darker and warmer than the grey plate behind the eye. Running the
  // taupe all the way to the nose is what made the snout read as pale and the
  // whole head as one orange mass: the painting's head is *three* values, grey
  // cranium, dark rust snout, hot orange cheek.
  [1.00, C('#7f4d2e')],
  [0.62, C('#87532f')],
  [0.26, C('#a5612f')],
  [0.02, C('#c4691f')],
  [-0.30, C(PAL.dragon.cheek)],
  [-0.86, C('#b05e2c')],
  [-1.00, C(PAL.dragon.mouthDeep)],
];

export function buildHead(skinMat = MAT.skinHead(), hornMat = MAT.horn()) {
  const g = new THREE.Group();
  g.name = 'head';

  // ---- upper skull ------------------------------------------------------
  const stations = Array.from({ length: (SKULL.length - 1) * 4 + 1 }, (_, i) => {
    const a = Math.min(SKULL.length - 2, Math.floor(i / 4)), t = (i - a * 4) / 4;
    return SKULL[a].map((v, j) => THREE.MathUtils.lerp(v, SKULL[a + 1][j], t));
  });
  const rings = stations.length;
  const skull = new Tube({ rings, sides: 192, name: 'skull', capStart: true, capEnd: true });
  const path = [], radii = [], radiiY = [], square = [];
  for (const [z, top, h, w, sq] of stations) {
    path.push(new THREE.Vector3(0, top - h, z));
    radii.push(w);
    radiiY.push(h);
    square.push(sq);
  }
  const rostralTop = C('#8f5633');
  const rostralMid = C('#a35e30');
  const rostralLip = C('#914f27');
  skull.set(path, {
    radii, radiiY, square,
    // The orange cheek begins below the eye; the muzzle's taupe reaches the
    // tooth line. Blend their ramps through the stop instead of painting a
    // hard section boundary onto the otherwise continuous skin.
    // Ahead of the tooth line (z > 0.82), the underside rounds up to form the
    // visible front face of the rostral nose pad rather than the interior roof
    // of the mouth, so transition out of mouthDeep into warm rostral rust.
    ramp: (i) => {
      const z = stations[i][0];
      const tMuzzle = smoothstep(0.27, 0.43, z);
      const tTip = smoothstep(0.81, 0.90, z);
      return CHEEK_RAMP.map(([c, color], j) => {
        const col = color.clone().lerp(MUZZLE_RAMP[j][1], tMuzzle);
        if (tTip > 0) {
          const tipCol = c > 0.2 ? rostralTop : (c > -0.4 ? rostralMid : rostralLip);
          col.lerp(tipCol, c < -0.2 ? tTip * 0.92 : tTip * 0.45);
        }
        return [c, col];
      });
    },
    top: C(PAL.dragon.headTop), side: C(PAL.dragon.back), belly: C(PAL.dragon.cheek),
    // flat toning: the head skins gets its detail from the shader lattice,
    // not from per-ring banding, which turned the skull into a drum
    stripe: stations.map((s, i) => (i === 0 ? 0.24 : 0.04)),
    flatten: stations.map(() => 0.0),
  });
  // These are anatomical Z stations, not a swept tube. Transporting frames
  // around the varying section centers tilted/overlapped the brow rings,
  // whereas every fitted ridge and tooth uses skullSurf's fixed Z sections.
  const skullPos = skull.geometry.attributes.position;
  const skullCol = skull.geometry.attributes.color;
  const skullSkin = skull.geometry.attributes.aSkin;
  for (let i = 0; i < rings; i++) {
    const z = stations[i][0];
    const w = stations[i][3];
    const tipFade = 1 - 0.78 * smoothstep(0.84, 0.925, z);
    for (let j = 0; j < skull.sides; j++) {
      const idx = i * skull.sides + j;
      const theta = j / skull.sides * Math.PI * 2;
      // Spend the existing rings' samples on the socket's side plane, where
      // the superellipse otherwise leaves a wide vertical face polygon.
      const orbital = smoothstep(0.20, 0.27, z) * (1 - smoothstep(0.40, 0.47, z));
      const p = skullSurf(z, theta - 0.18 * orbital * Math.sin(4 * theta)).p;
      skullPos.setXYZ(idx, p.x, p.y, p.z);
      if (skullSkin && z > 0.84) {
        skullSkin.setZ(idx, w * tipFade);
      }
    }
  }
  for (const [index, station] of [[skull.capStartAt, stations[0]], [skull.capEndAt, stations.at(-1)]]) {
    if (index >= 0) skullPos.setXYZ(index, 0, station[1] - station[2], station[0]);
  }
  if (skull.capEndAt >= 0) {
    skullCol.setXYZ(skull.capEndAt, rostralMid.r, rostralMid.g, rostralMid.b);
    if (skullSkin) skullSkin.setXYZ(skull.capEndAt, skullSkin.getX(skull.capEndAt), 0.5, 0.004);
  }
  skull.geometry.computeVertexNormals();
  const skullMesh = new THREE.Mesh(skull.geometry, skinMat);
  skullMesh.name = 'skull';
  skullMesh.frustumCulled = false;
  g.add(skullMesh);

  // ---- sculpted surface -------------------------------------------------
  // The station tube gives the volume; a predator skull is read from its
  // ridges. Each one is *fitted to the section it crosses* (skullSurf), so it
  // is a wide shallow blade sunk into the surface rather than a round sausage
  // resting on top of it — the old version's biggest tell.
  const TOP = C(PAL.dragon.headTop);
  const SIDE = C(PAL.dragon.back);
  const BELLY = C(PAL.dragon.jaw);
  const DARK = C(PAL.dragon.stripe);
  // the cheek's own orange, a step under the skin so a crease still reads
  const CHEEK = C('#a85c30');
  // the dark contour along the muzzle's top edge
  const EDGE = C('#7a4526');
  // The deepest fold on the head. The palette's `stripe` is a banding colour,
  // two steps too light to read as a crease: the lip line and the shadow under
  // the brow both rendered as a warm brown line lying on the face rather than
  // as a cut.
  const CREASE = C('#4a2214');
  const sculpt = [];
  /** pts: [[z, theta], ...] in skull space; rx across, ry out of the surface */
  const ridge = (pts, rx, ry, top, side, belly, name = 'ridge', sink = 0.010, sides = 7, mirror = 1) => {
    // Broad plates and facial contours are part of the skull, not overlapping capped tubes.
    // Displace the existing surface along its normal with a smooth falloff.
    if (['brow', 'nosepad', 'keel', 'cheek', 'muzzleedge', 'lip'].includes(name)) {
      const pos = skull.geometry.attributes.position, normals = skull.geometry.attributes.normal;
      const col = skull.geometry.attributes.color;
      const p = new THREE.Vector3(), n = new THREE.Vector3(), curC = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        p.fromBufferAttribute(pos, i);
        const z = p.z;
        if (z <= pts[0][0] || z >= pts.at(-1)[0]) continue;
        let j = 0;
        while (j < pts.length - 2 && pts[j + 1][0] < z) j++;
        const t = (z - pts[j][0]) / (pts[j + 1][0] - pts[j][0]);
        const theta = THREE.MathUtils.lerp(pts[j][1], pts[j + 1][1], t) * mirror;
        const surface = skullSurf(z, theta).p;
        const width = THREE.MathUtils.lerp(rx[j], rx[j + 1], t);
        const height = THREE.MathUtils.lerp(ry[j], ry[j + 1], t);
        const effW = name === 'muzzleedge' ? width * 2.4 : (name === 'lip' ? width * 2.2 : (name === 'cheek' ? width * 1.45 : width));
        const d = p.distanceTo(surface) / Math.max(0.001, effW);
        if (d >= 1) continue;
        const w = (1 - d * d) ** 2;
        n.fromBufferAttribute(normals, i);
        p.addScaledVector(n, height * (name === 'lip' ? 0.35 : 1.0) * w);
        pos.setXYZ(i, p.x, p.y, p.z);
        // Never touch the neck boundary ring (z <= 0.02) so neck seam colorGap stays 0.
        if (z > 0.06 && (name === 'muzzleedge' || name === 'cheek' || name === 'lip')) {
          curC.fromBufferAttribute(col, i);
          curC.lerp(side, w * (name === 'muzzleedge' ? 0.38 : (name === 'lip' ? 0.34 : 0.26)));
          col.setXYZ(i, curC.r, curC.g, curC.b);
        }
      }
      return;
    }
    // theta is measured from the spine; negating it mirrors the whole line
    // across the midline, which is how the left and right ridges stay identical
    //
    // The two end points are pulled a few millimetres *into* the skull. A ridge
    // is a capped tube, and its cap is shaded from the belly stop — pale sand —
    // so every ridge ended in a small cream triangle lying on the cheek. Buried
    // ends have no cap to shade.
    const path = pts.map(([z, th], i) => skullSurf(z, th * mirror,
      i === 0 || i === pts.length - 1 ? sink - 0.018 : sink).p);
    const t = new Tube({ rings: path.length, sides, name, capStart: true, capEnd: true });
    t.set(path, {
      radii: rx, radiiY: ry, top, side, belly,
      stripe: pts.map(() => 0.04),
    });
    sculpt.push(t.geometry);
  };

  for (let side = -1; side <= 1; side += 2) {
    // Brow shelf: temple -> hard over the socket -> down onto the bridge.
    // The thickest part sits directly above the eye, so it shadows it. It moved
    // 0.10 back with the eye: measured off the painting the socket sits at a
    // quarter of the head's length from the occiput, not at the brow's forward
    // end, and that rear-set eye is most of the distance between a dragon's
    // face and a collie's.
    // ...and it has to ride *above* theta 1.33, which is where the eye sits:
    // at 1.30 the shelf is a 54 mm sausage threaded straight through the socket
    // and the eye disappears into it entirely.
    // The underside of the shelf is painted the deepest crease colour, not the
    // hide's taupe: the brow's whole job is to shade the socket, and a ridge lit
    // the same on both sides has no underside to be in shadow. It is also a
    // little heavier over the eye (0.092 rather than 0.082) so the overhang is
    // deep enough to see from a three-quarter view.
    ridge([
      [-0.02, 1.30], [0.08, 1.14], [0.18, 1.02], [0.28, 0.92],
      [0.38, 0.82], [0.48, 0.72], [0.58, 0.64],
    ], [0.005, 0.085, 0.086, 0.068, 0.047, 0.029, 0.003],
       [0.002, 0.040, 0.040, 0.031, 0.023, 0.014, 0.002],
       TOP, SIDE, CREASE, 'brow', 0.010, 8, side);

    // cheekbone: under the socket, sweeping back and down to the hinge — this
    // is the line that gives the face a cheek instead of a barrel
    // Muzzle edge: the line where the grey top plane of the snout breaks onto
    // its rust side. In the painting it is a hard dark contour running from the
    // stop to the nose pad, and it is what makes the muzzle read as a *box*
    // with planes rather than as a rounded tube — surface colour alone, however
    // well placed, shades across it instead of turning a corner.
    // Heavier than a hairline (0.007 across): at 0.005 it was a shade edge and
    // the muzzle's top plane read as a wash rather than as a plate with a rim.
    ridge([[0.37, 0.96], [0.50, 0.93], [0.63, 0.91], [0.75, 0.89], [0.87, 0.87]],
      [0.006, 0.007, 0.007, 0.006, 0.004],
      [0.004, 0.005, 0.005, 0.004, 0.003],
      EDGE, EDGE, CREASE, 'muzzleedge', 0.003, 5, side);

    // Coloured in the *cheek's* hue rather than the hide's taupe. `back` on
    // this ridge rendered as a pale grey bar lying across an orange face — the
    // groove under the eye in the painting is a crease in the cheek, not a bone
    // laid on it — and it also stopped short of the lip's corner, where the two
    // ridges met in a hard grey V.
    ridge([
      [0.10, 2.10], [0.17, 2.06], [0.25, 1.96], [0.33, 1.86], [0.43, 1.78],
    ], [0.006, 0.048, 0.056, 0.044, 0.004],
       [0.001, 0.006, 0.008, 0.006, 0.001],
       CHEEK, CHEEK, CHEEK, 'cheek', 0.008, 7, side);

    // Nose pad: a blunt plate over the front of the snout with the slit sitting
    // on top of it, as the painting has. It used to sit at z 0.70-0.78, i.e.
    // *behind* the nostril, so the only thing at the tip of the muzzle was a
    // round-off and the snout read as a tube closed at one end. Moving it out
    // to the tip and keeping it blunt is what gives the muzzle a front face.
    // Short, broad and low: a plate, not a blade. Running it back to z 0.60 at
    // 0.03 across put two long pale sticks lying down the top of the snout,
    // which is most of what the muzzle read as from the front.
    ridge([[0.71, 0.64], [0.76, 0.58], [0.82, 0.54], [0.875, 0.50]],
      [0.008, 0.042, 0.052, 0.008], [0.002, 0.012, 0.013, 0.002],
      TOP, SIDE, SIDE, 'nosepad', 0.004, 7, side);

    // lip: a dark crease along the *outer lip margin* where the cheek meets the
    // tooth row (theta ~ 2.40..2.54). At theta ~ 3.00 it ran near the midline
    // of the palate inside the teeth instead of framing the upper lip border.
    ridge([
      [0.21, 2.38], [0.31, 2.42], [0.42, 2.46], [0.53, 2.49],
      [0.64, 2.52], [0.73, 2.54], [0.80, 2.56], [0.845, 2.58],
    ], [0.004, 0.005, 0.0055, 0.0055, 0.005, 0.0045, 0.004, 0.003],
       [0.004, 0.0045, 0.005, 0.005, 0.0045, 0.004, 0.0035, 0.0025],
       CREASE, CREASE, CREASE, 'lip', -0.0025, 5, side);
  }
  // nasal keel down the midline of the muzzle, breaking the top plane
  ridge([[0.36, 0.0], [0.48, 0.0], [0.60, 0.0], [0.70, 0.0], [0.78, 0.0], [0.85, 0.0]],
    [0.008, 0.030, 0.030, 0.026, 0.018, 0.006],
    [0.004, 0.011, 0.011, 0.010, 0.007, 0.003],
    TOP, SIDE, SIDE, 'keel', 0.004);

  // Recess the existing face, rather than assigning socket volume to a lid
  // overlay. The same frame seats the cornea below the surrounding hide.
  const eyeFrames = [-1, 1].map(side => {
    const origin = skullSurf(0.330, 1.62).p;
    origin.x *= side;
    const normal = new THREE.Vector3(side * 0.94, -0.06, 0.34).normalize();
    const x = new THREE.Vector3(0, 1, 0).cross(normal).normalize();
    const y = new THREE.Vector3().crossVectors(normal, x).normalize();
    return { side, origin, normal, x, y };
  });
  const socketPoint = new THREE.Vector3(), socketDelta = new THREE.Vector3();
  for (const { side, origin, normal, x, y } of eyeFrames) {
    for (let i = 0; i < skullPos.count; i++) {
      socketPoint.fromBufferAttribute(skullPos, i);
      if (socketPoint.x * side <= 0 || socketPoint.z < 0.22 || socketPoint.z > 0.44) continue;
      socketDelta.copy(socketPoint).sub(origin);
      const sx = socketDelta.dot(x) / 0.043, sy = socketDelta.dot(y) / 0.031;
      const radius = Math.hypot(sx, sy);
      if (radius >= 2) continue;
      const recess = 1 - smoothstep(0.15, 0.90, radius);
      const brow = Math.exp(-Math.pow((radius - 1.3) / 0.42, 2)) * smoothstep(0, 0.9, sy);
      const depth = socketDelta.dot(normal);
      const socketDepth = -0.014 * recess + 0.008 * brow;
      const socketBlend = 1 - smoothstep(1.05, 2, radius);
      socketPoint.addScaledVector(normal, (socketDepth - depth) * socketBlend);
      skullPos.setXYZ(i, socketPoint.x, socketPoint.y, socketPoint.z);
    }
  }
  skull.geometry.computeVertexNormals();
  // The ridges and sockets above moved skull vertices after the tube's own
  // sphere was computed. The display now copies this bound instead of walking
  // the posed vertices again, so it has to be current at build.
  skull.geometry.computeBoundingSphere();
  if (sculpt.length) {
    const sculptGeo = mergeGeometries(sculpt, false);
    for (const gg of sculpt) gg.dispose();
    const sculptMesh = new THREE.Mesh(sculptGeo, skinMat);
    sculptMesh.name = 'sculpt';
    sculptMesh.frustumCulled = false;
    g.add(sculptMesh);
  }

  // ---- lower jaw, hinged where the mouth line meets the skull ----------
  const jawPivot = new THREE.Group();
  jawPivot.name = 'jawPivot';
  jawPivot.position.set(0, JAW_PIVOT_Y, 0.140);
  const jawStations = Array.from({ length: (JAW.length - 1) * 3 + 1 }, (_, i) => {
    const a = Math.min(JAW.length - 2, Math.floor(i / 3)), t = (i - a * 3) / 3;
    const s = t * t * (3 - 2 * t);
    return [
      THREE.MathUtils.lerp(JAW[a][0], JAW[a + 1][0], t),
      THREE.MathUtils.lerp(JAW[a][1], JAW[a + 1][1], t),
      THREE.MathUtils.lerp(JAW[a][2], JAW[a + 1][2], s),
      THREE.MathUtils.lerp(JAW[a][3], JAW[a + 1][3], t),
      THREE.MathUtils.lerp(JAW[a][4], JAW[a + 1][4], s),
    ];
  });
  const jr = jawStations.length;
  const jaw = new Tube({ rings: jr, sides: 36, name: 'jaw', capStart: true, capEnd: true });
  const jpath = [], jr1 = [], jr2 = [], jsq = [], jKeel = [], jPec = [];
  for (const [z, top, h, w, sq] of jawStations) {
    jpath.push(new THREE.Vector3(0, top - h, z));
    jr1.push(w);
    jr2.push(h);
    jsq.push(sq);
    // Ventral mandibular keel along the symphysis and rear angular ramus swell
    jKeel.push(0.08 * smoothstep(0.20, 0.56, z) * (1 - 0.5 * smoothstep(0.64, 0.72, z)));
    jPec.push(0.10 * (1 - smoothstep(0.16, 0.34, z)));
  }
  // Only the *underside* of the jaw is pale. Painting the whole jaw in the
  // throat colour made it read as a separate object bolted to the skull; the
  // side has to carry the same rust as the cheek.
  jaw.set(jpath, {
    radii: jr1, radiiY: jr2, square: jsq,
    keel: jKeel, pectoral: jPec,
    // The top of this tube *is* the floor of the mouth: with the jaw open it
    // was the widest, brightest surface in the head, so the open mouth read as
    // a pale slab with red only at the corners. Dark maroon here, rust on the
    // side, pale under the chin — the ramp lands the change at the lip line.
    // The mandible sits *under* the head and in its shadow, so it has to be a
    // shade darker than the cheek. Painted in the cheek's own orange it became
    // the brightest, largest thing in the face — a duck's bill.
    top: C(PAL.dragon.mouthDeep), side: C('#ac592c'), belly: C('#a97c52'),
    stripe: jawStations.map((s) => (s[0] < 0.19 ? 0.22 : 0.06)),
  });
  const jawMesh = new THREE.Mesh(jaw.geometry, skinMat);
  jawMesh.name = 'jaw';
  jawMesh.frustumCulled = false;
  jawPivot.add(jawMesh);

  // ---- chin --------------------------------------------------------------
  // Rides the *underside* of the jaw, derived from the jaw table the same way
  // the jaw's own top is derived from the bite. Hand-placed heights put it
  // 0.05 below the jaw's floor, which from the front was a pale nub floating
  // in the middle of the open mouth.
  const chinZ = [0.34, 0.39, 0.44, 0.49, 0.54, 0.58, 0.62, 0.66, 0.695];
  const chin = new Tube({ rings: chinZ.length, sides: 16, name: 'chin', capStart: true, capEnd: true });
  chin.set(
    chinZ.map((z, i) => {
      const u = i / (chinZ.length - 1);
      const tuck = 0.008 + 0.005 * Math.sin(u * Math.PI);
      return new THREE.Vector3(
        0, sampleTable(JAW, z, 1) - 2 * sampleTable(JAW, z, 2) + tuck, z,
      );
    }),
    {
      radii: [0.056, 0.054, 0.049, 0.042, 0.034, 0.026, 0.019, 0.013, 0.007],
      radiiY: [0.018, 0.021, 0.021, 0.019, 0.016, 0.013, 0.010, 0.007, 0.004],
      keel: [0.06, 0.10, 0.14, 0.16, 0.15, 0.12, 0.08, 0.04, 0.0],
      top: C(PAL.dragon.back), side: C(PAL.dragon.jaw), belly: C(PAL.dragon.jaw),
      stripe: [0.10, 0.09, 0.08, 0.07, 0.05, 0.04, 0.02, 0.01, 0],
    }
  );
  const chinMesh = new THREE.Mesh(chin.geometry, skinMat);
  chinMesh.name = 'chin';
  chinMesh.frustumCulled = false;
  jawPivot.add(chinMesh);

  // ---- mouth: full-depth inner oral cavity & pharyngeal pouch -----------
  // Rendered with THREE.BackSide so the near wall is culled (never hiding the
  // tongue or near-side teeth) while the far interior wall and rear rictus
  // close off the open gape in side and three-quarter views so background sky
  // never leaks through the open mouth. At the rear third (z = 0.14..0.42) the
  // rictus commissure bridges upper skull and lower mandible; forward of z = 0.45
  // the cavity tucks up into the maxillary palate so no pouch hangs into the
  // anterior open bite in side profile.
  const cavBaseZ = [0.14, 0.22, 0.30, 0.38, 0.47, 0.60, 0.74];
  const cavBaseRoof = [0.078, 0.074, 0.066, 0.056, 0.044, 0.030, 0.016];
  const cavBaseFloor = [0.026, 0.022, 0.016, 0.010, 0.004, 0.000, 0.000];
  const cavBasePinch = [0.0, 0.0, 0.08, 0.46, 0.92, 1.0, 1.0];
  const cavBaseRX = [0.114, 0.118, 0.106, 0.088, 0.068, 0.048, 0.026];
  const cavZ = [], cavRoofLift = [], cavFloorDrop = [], cavFrontPinch = [], cavRadiiX = [];
  for (let i = 0; i < (cavBaseZ.length - 1) * 2 + 1; i++) {
    const a = Math.min(cavBaseZ.length - 2, Math.floor(i / 2)), t = (i - a * 2) / 2;
    cavZ.push(THREE.MathUtils.lerp(cavBaseZ[a], cavBaseZ[a + 1], t));
    cavRoofLift.push(THREE.MathUtils.lerp(cavBaseRoof[a], cavBaseRoof[a + 1], t));
    cavFloorDrop.push(THREE.MathUtils.lerp(cavBaseFloor[a], cavBaseFloor[a + 1], t));
    cavFrontPinch.push(THREE.MathUtils.lerp(cavBasePinch[a], cavBasePinch[a + 1], t));
    cavRadiiX.push(THREE.MathUtils.lerp(cavBaseRX[a], cavBaseRX[a + 1], t));
  }
  const cav = new Tube({ rings: cavZ.length, sides: 24, name: 'mouth', capStart: true, capEnd: true });
  const cavityInputs = { cavZ, cavRoofLift, cavFloorDrop, cavFrontPinch, cavRadiiX,
    sides: cav.sides, capStartAt: cav.capStartAt, capEndAt: cav.capEndAt,
    positionCount: cav.geometry.attributes.position.count };
  const initCav = cavityFrame(cavityInputs, 0.200);
  cav.set(initCav.pts, {
    radii: cavRadiiX,
    radiiY: initCav.ry,
    top: C('#4c1714'), side: C('#63201c'), belly: C('#38100e'),
    stripe: new Array(cavZ.length).fill(0.12),
  });
  const cavityState = { lastCavAngle: 0.200 };
  const makeOralCavityUpdater = (posAttr, geometry) => makeCavityUpdater(posAttr, cavityInputs, undefined, geometry);
  const mouthMesh = new THREE.Mesh(cav.geometry, createCgMouthMaterial());
  mouthMesh.name = 'mouth';
  mouthMesh.frustumCulled = false;
  g.add(mouthMesh);

  // Keep only a short, thin mouth corner at the hinge. The former broad
  // cheek sheet covered the mandible instead of defining its separation.
  const cheekRows = 17, cheekCols = 9;
  const cheekGeo = new THREE.BufferGeometry();
  const cheekPos = new THREE.Float32BufferAttribute(new Float32Array(2 * cheekRows * cheekCols * 3), 3);
  const cheekColors = new Float32Array(cheekPos.count * 3), cheekIndex = [];
  const cheekAnchors = [];
  const cheekSample = (table, attributes, sides, z, theta, attribute) => {
    let r = 0;
    while (r < table.length - 2 && table[r + 1][0] < z) r++;
    const t = clamp((z - table[r][0]) / (table[r + 1][0] - table[r][0]), 0, 1);
    const j = theta * sides / (Math.PI * 2), a = Math.floor(j), f = j - a;
    const sample = ring => new THREE.Vector3().fromBufferAttribute(attributes[attribute], ring * sides + a)
      .lerp(new THREE.Vector3().fromBufferAttribute(attributes[attribute], ring * sides + (a + 1) % sides), f);
    return sample(r).lerp(sample(r + 1), t);
  };
  for (let s = 0; s < 2; s++) {
    const side = s ? 1 : -1;
    for (let r = 0; r < cheekRows; r++) {
      const u = r / (cheekRows - 1), z = 0.095 + u * 0.105;
      const upperTheta = 2.52 + u * 0.12;
      const lowerTheta = 0.72 + u * 0.18;
      const upper = cheekSample(stations, skull.geometry.attributes, skull.sides, z, upperTheta, 'position');
      const lower = cheekSample(jawStations, jaw.geometry.attributes, jaw.sides, z - 0.14, lowerTheta, 'position');
      const upperColor = cheekSample(stations, skull.geometry.attributes, skull.sides, z, upperTheta, 'color');
      const lowerColor = cheekSample(jawStations, jaw.geometry.attributes, jaw.sides, z - 0.14, lowerTheta, 'color');
      const upperNormal = cheekSample(stations, skull.geometry.attributes, skull.sides, z, upperTheta, 'normal').normalize();
      const lowerNormal = cheekSample(jawStations, jaw.geometry.attributes, jaw.sides, z - 0.14, lowerTheta, 'normal').normalize();
      // Bury the posterior edge in the existing ramus instead of drawing a
      // straight exposed sheet edge across the cheek silhouette.
      const tuck = THREE.MathUtils.lerp(0.42, 1, smoothstep(0, 0.30, u));
      // Mirror one canonical attachment, avoiding accumulated bilateral
      // differences from the skull's sequential surface sculpt.
      upper.x *= tuck * side;
      lower.x *= tuck * side;
      upperNormal.x *= side;
      lowerNormal.x *= side;
      cheekAnchors.push({ upper, lower, upperNormal, lowerNormal, side, u });
      for (let c = 0; c < cheekCols; c++) {
        const at = (s * cheekRows + r) * cheekCols + c;
        const color = upperColor.clone().lerp(lowerColor, c / (cheekCols - 1));
        cheekColors.set(color.toArray(), at * 3);
        if (r < cheekRows - 1 && c < cheekCols - 1) {
          const a = at, b = at + 1, d = at + cheekCols, e = d + 1;
          if (side > 0) cheekIndex.push(a, d, b, b, d, e);
          else cheekIndex.push(a, b, d, b, e, d);
        }
      }
    }
  }
  cheekGeo.setAttribute('position', cheekPos);
  cheekGeo.setAttribute('color', new THREE.BufferAttribute(cheekColors, 3));
  cheekGeo.setIndex(cheekIndex);
  const cheekMat = skinMat.clone();
  cheekMat.onBeforeCompile = skinMat.onBeforeCompile;
  cheekMat.customProgramCacheKey = skinMat.customProgramCacheKey;
  cheekMat.side = THREE.DoubleSide;
  const cheekMesh = new THREE.Mesh(cheekGeo, cheekMat);
  cheekMesh.name = 'commissures';
  cheekMesh.frustumCulled = false;
  g.add(cheekMesh);
  const oralWriter = makeOralWriter(cav.geometry, cheekGeo,
    { cavity: cavityInputs, anchors: cheekAnchors, cheekCols }, cavityState);
  const updateOralCavity = oralWriter.update;
  updateOralCavity(0.2);

  // ---- tongue, riding in the lower jaw
  const tongueZ = [0.22, 0.27, 0.32, 0.37, 0.42, 0.47, 0.52, 0.57, 0.61, 0.65, 0.69, 0.72, 0.75];
  const tongue = new Tube({ rings: tongueZ.length, sides: 18, name: 'tongue', capStart: true, capEnd: true });
  tongue.set(
    // Seated along the floor of the mandible with a muscular dorsal arch in
    // the middle, median lingual sulcus, and a tapered reptilian tip so it
    // reads as an organic tongue inside the dark oral cavity.
    tongueZ.map((z, idx) => {
      const u = idx / (tongueZ.length - 1);
      const lift = 0.016 + 0.013 * Math.sin(u * Math.PI * 0.92) - 0.006 * u * u;
      return new THREE.Vector3(0, biteAt(z) + lift - JAW_PIVOT_Y, z - 0.14);
    }),
    {
      radii: tongueZ.map((_, idx) => {
        const u = idx / (tongueZ.length - 1);
        return 0.064 * Math.pow(1 - u * 0.88, 0.85) * (1 + 0.08 * Math.sin(u * Math.PI));
      }),
      radiiY: tongueZ.map((_, idx) => {
        const u = idx / (tongueZ.length - 1);
        return (0.017 + 0.008 * Math.sin(u * Math.PI)) * (1 - 0.72 * u * u);
      }),
      spineGroove: tongueZ.map((_, idx) => 0.18 * Math.sin((idx / (tongueZ.length - 1)) * Math.PI)),
      top: C(PAL.dragon.tongue), side: C('#9a3e2c'), belly: C('#6e261b'),
      stripe: new Array(tongueZ.length).fill(0.14),
    }
  );
  const tongueMesh = new THREE.Mesh(tongue.geometry, createCgTongueMaterial());
  tongueMesh.name = 'tongue';
  tongueMesh.frustumCulled = false;
  jawPivot.add(tongueMesh);

  // ---- teeth ------------------------------------------------------------
  // Merged into one mesh per jaw (12 upper + 11 lower per side = 46 total).
  // Use an 8-sided sleek recurved predator fang (radius 0.22, curve 0.24)
  // with prominent anterior canines and a smooth maxillary/mandibular wave
  // instead of stubby 6-sided equilateral triangles with random height jitter.
  const toothGeo = makeCone({ length: 1, radius: 0.22, sides: 8, curve: 0.24 });
  const toothMat = createCgToothMaterial();
  const uppers = [], lowers = [];
  const N_UP = 12, N_LO = 11;
  // u = 1 - t runs 0 at the front (snout tip) to 1 at the rear (jaw hinge).
  // Strong anterior canine peak near u = 0.08 plus a secondary cheek wave near
  // u = 0.46 so frontPeak > rearPeak while mid-jaw teeth have genuine predator mass.
  const fang = (u, front) => front * (
    0.48
    + 0.54 * Math.exp(-Math.pow((u - 0.075) / 0.125, 2))
    + 0.16 * Math.exp(-Math.pow((u - 0.46) / 0.18, 2))
  ) * (1 - 0.22 * u);
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < N_UP; i++) {
      const t = i / (N_UP - 1);
      const u = 1 - t;
      const z = 0.285 + t * 0.550 + Math.sin(i * 1.7) * 0.004;
      const w = sampleTable(SKULL, z, 3);
      const bite = sampleTable(SKULL, z, 1) - sampleTable(SKULL, z, 2) * 2;
      const jw = sampleTable(JAW, Math.max(0, z - 0.14), 3);
      const s = fang(u, 0.072) * (0.92 + 0.08 * Math.sin(i * 2.1 + 0.7));
      const dir = new THREE.Vector3(side * -0.06, -1, 0.14);
      const archW = Math.min(w * 0.68, jw * 0.78, 0.042 + 0.056 * Math.pow(u, 0.82));
      uppers.push({
        m: coneXform(new THREE.Vector3(side * archW, bite + 0.008, z), dir,
          new THREE.Vector3(0, 0, -1), s),
      });
    }
    for (let i = 0; i < N_LO; i++) {
      const t = i / (N_LO - 1);
      const u = 1 - t;
      const z = 0.165 + t * 0.520 + Math.sin(i * 1.9 + 0.5) * 0.004;
      const w = sampleTable(JAW, z, 3);
      const bite = sampleTable(JAW, z, 1);
      const s = fang(u, 0.058) * (0.92 + 0.08 * Math.sin(i * 2.3 + 0.4));
      const dir = new THREE.Vector3(side * -0.05, 1, 0.12);
      lowers.push({
        m: coneXform(new THREE.Vector3(side * w * 0.80, bite - 0.008, z), dir,
          new THREE.Vector3(0, 0, -1), s),
      });
    }
  }
  const upperMesh = new THREE.Mesh(mergeParts(toothGeo, uppers), toothMat);
  upperMesh.name = 'upperTeeth';
  upperMesh.frustumCulled = false;
  g.add(upperMesh);
  const lowerMesh = new THREE.Mesh(mergeParts(toothGeo, lowers), toothMat);
  lowerMesh.name = 'lowerTeeth';
  lowerMesh.frustumCulled = false;
  jawPivot.add(lowerMesh);

  // ---- horns ------------------------------------------------------------
  // Swept tubes, not cones. A cone is straight and dead; a horn should leave
  // the skull thick, bow backwards and thin to a needle, with growth rings
  // printed across it. Colour fades dark-at-the-root to hot at the tip via the
  // per-ring stripe value, so all of that still lands in one draw call.
  const hornParts = [];
  const sweepHorn = ({ from, to, ctrl, r0 = 0.05, rTip = 0.003, ribs = 9, ribAmp = 0.075, flare = 1.55, flat = 1, pale = false, cols = null }) => {
    const rings = 22;
    const path = [], radii = [], stripe = [], flute = [];
    for (let i = 0; i < rings; i++) {
      const t = i / (rings - 1);
      const u = 1 - t;
      path.push(new THREE.Vector3(
        u * u * from.x + 2 * u * t * ctrl.x + t * t * to.x,
        u * u * from.y + 2 * u * t * ctrl.y + t * t * to.y,
        u * u * from.z + 2 * u * t * ctrl.z + t * t * to.z,
      ));
      // 0.70 rather than 0.82: a faster-than-that taper leaves the horns as
      // thin antennae for most of their length, and the reference's are thick
      // for the first half before they come to a point.
      const taper = Math.pow(1 - t, 0.70);
      const rib = 1 + ribAmp * Math.sin(t * ribs * Math.PI) * (1 - t) * (1 - t);
      const root = 1 + (flare - 1) * Math.exp(-t * 13);
      radii.push((r0 * taper + rTip) * rib * root);
      // heavier than 0.42: the painting's horns are near-black where they
      // leave the skull and only pale out along the last third
      // 0.45, not 0.75: at three quarters dark over the first half, the crown
      // horn rendered as a dark chocolate blade against the sky where the
      // painting's is a mid-taupe with a darker crease along its underside.
      stripe.push(pale ? 0.10 : 0.45 * Math.pow(1 - t, 0.95));
      flute.push(0.032 * (1 - t) * (1 - 0.5 * t));
    }
    const tube = new Tube({ rings, sides: 18, name: 'horn', capStart: true, capEnd: true });
    tube.set(path, {
      radii: radii.map((r) => r * flat), radiiY: radii, flute,
      top: C(cols ? cols[0] : pale ? '#ceb591' : PAL.dragon.spikeTip),
      side: C(cols ? cols[1] : pale ? '#c8ae8b' : PAL.dragon.horn),
      belly: C(cols ? cols[2] : pale ? '#b49b78' : '#6d4c34'),
      stripe,
    });
    hornParts.push(tube.geometry);
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  for (let side = -1; side <= 1; side += 2) {
    // The crown. The painting has *one* big horn a side: it leaves the temple
    // thick, bows back and up, and thins to a point behind the jaw. It is the
    // head's whole silhouette in profile, so it is heavy at the root — and it
    // is alone. With a second pair and a brow pair beside it, the head carried
    // five spikes a side and read as a fan of antennae rather than a crown.
    // Rooted on the temple just *behind* the eye, which is where the painting
    // puts it — the eye sits inside the horn's crescent. Both moved back with
    // the socket.
    // rooted on the *crown*, not the cheek: at y=0.290 the base sat on the side
    // of the skull and the horn came out of the jaw hinge like a tusk.
    sweepHorn({
      // Root ball buried INSIDE the skull (center y 0.225 vs surface top ~0.316
      // at z -0.06, x pulled to 0.118 off the side wall): the capped flare dome
      // no longer sits on the crown as an abrupt dark-rimmed boss; the horn
      // now emerges through the bone like a socketed root.
      from: V(side * 0.118, 0.225, -0.060), to: V(side * 0.150, 0.452, -0.660),
      ctrl: V(side * 0.232, 0.500, -0.280), r0: 0.052, ribs: 11, flare: 1.08, flat: 0.80,
    });
    // There used to be a third pair here: a pale cream spur meant to sit on the
    // cheekbone under the eye. Measured properly it is not there — the
    // painting's cream plate is at the jaw hinge, which is what the ear frill
    // already covers — and the spur was the wrong instrument anyway: rooted by
    // hand it sat 40 mm inside the cheek and showed a splinter of its tip;
    // rooted on the surface through `skullSurf` it crossed the lip crease and
    // read as a splintered jaw. The head is a cleaner read without it.
    // Brow horn. The painting's most recognisable head feature is not the
    // crown at all: it is the *dark* horn that leaves the outer brow corner and
    // sweeps up and back over the eye, and the eye sits inside its crescent.
    // The old version had a low flattened boss here, which put the socket in
    // shadow but gave the profile nothing — in silhouette the head went from
    // occiput to snout with no break above the eye at all.
    // ...but a *small* one. At r0 0.042 it was a bull's horn rising 0.19 above
    // the brow, and from the front the head carried two big up-curving blades
    // that the painting does not have: its brow spur is a flat hook lying along
    // the skull, about the eye's own depth across. Halved in gauge.
    // ...and it points *forward*. In the painting the brow horn leaves the
    // orbital rim behind the eye, arcs up over the socket and hooks down toward
    // the snout, so the eye sits inside its crescent and the brow line is the
    // strongest dark stroke on the head. Sweeping it backwards put that stroke
    // over the neck instead, where it read as a second crown horn.
    sweepHorn({
      // Root sunk to y 0.314 (below the local brow surface) so the capped base
      // is buried in the orbital rim instead of butting against it.
      from: V(side * 0.184, 0.293, 0.120), to: V(side * 0.166, 0.310, 0.396),
      ctrl: V(side * 0.218, 0.342, 0.282), r0: 0.021, ribs: 8,
      flare: 1.05, flat: 0.52,
    });
  }
  // a short crest of nubs down the midline from the occiput to the brow: from
  // the chase camera (which looks straight down the back) this is most of what
  // shows of the skull, and without it the head reads as a smooth lump
  for (let i = 0; i < 3; i++) {
    const z = 0.150 - i * 0.080;
    // Roots sunk to just under the local crown surface (top ~0.386 at z 0.150
    // falling to ~0.338 by z -0.010): each nub now grows out of the skull
    // instead of sitting on it as a capped dark bead.
    const y = 0.352 - i * 0.024;
    // Rounded nubs, not fins: at flat 0.36 these were 9 mm wide and 36 mm tall,
    // so from above the three of them in a row read as one deep dark slot cut
    // down the middle of the skull.
    sweepHorn({
      from: V(0, y, z), to: V(0, y + 0.070 - i * 0.012, z - 0.070),
      ctrl: V(0, y + 0.055, z - 0.030), r0: 0.030 - i * 0.003, ribs: 3, flare: 1.15, flat: 0.72,
      // the skull's own taupe: in the horn's dark keratin these read as holes
      // punched down the midline
      cols: [PAL.dragon.headTop, PAL.dragon.headTop, '#6d4c34'],
    });
  }
  const hornMesh = new THREE.Mesh(mergeGeometries(hornParts, false), MAT.keratin());
  for (const gg of hornParts) gg.dispose();
  hornMesh.name = 'horns';
  hornMesh.frustumCulled = false;
  g.add(hornMesh);

  // ---- ear frill -------------------------------------------------------
  // The painting carries a webbed fan behind the jaw hinge: a half-disc of
  // orange membrane with darker rays running out through it, scalloped along
  // its margin. In profile it is most of what distinguishes the head from a
  // crocodile's, and it had never been modelled. Built as a polar grid off a
  // root on the cheek — alternating ray / web directions, the web ones pulled
  // in, which is what gives the scalloped edge without a second topology.
  const frillGeos = [];
  for (let side = -1; side <= 1; side += 2) {
    const RAYS = 17, STEPS = 9;
    // 0.212, not 0.256: the skull is narrower across now, and a fan rooted
    // that far out hung off the cheek on a stalk.
    const root = new THREE.Vector3(side * 0.212, 0.056, -0.030);
    const back = new THREE.Vector3(side * 0.52, -0.06, -1.0).normalize();
    const up = new THREE.Vector3(0, 1, 0);
    up.addScaledVector(back, -up.dot(back)).normalize();
    const dish = new THREE.Vector3().crossVectors(back, up).normalize().multiplyScalar(side);
    const pos = [], col = [], idx = [];
    // The painting's ear is a *skin* plate, not a separate dark fin: at the
    // taupe-to-near-black it used to run it read as a bear trap bolted to the
    // cheek. It is the cheek's own orange with darker rays across it and a
    // slightly deeper rim.
    // A frill is *orange with dark rays*, and both halves of that were the
    // wrong way round: the rays were painted lighter than the web (flankHi over
    // flank) and the whole sheet then faded toward the hide's taupe by the
    // margin. Under this key a taupe plate is pale beige, which is exactly what
    // the frill read as — a paper flap with pale ribs on it.
    const warm = C('#cd7238');     // the web, the cheek's own orange
    const edge = C('#8f3f1c');     // the deeper rim at the margin
    const ray = C('#7c4120');      // the stiffened rays: darker than the web
    for (let j = 0; j < RAYS; j++) {
      const u = j / (RAYS - 1);
      // 60 degrees wide. At 81 the fan splayed out sideways like a starfish
      // instead of lying along the cheek the way the painting's does.
      const th = -0.46 + 1.05 * u;
      const dir = back.clone().multiplyScalar(Math.cos(th))
        .addScaledVector(up, Math.sin(th)).normalize();
      // 5 main cartilaginous rays across the 17 angular stations (every 4th station)
      // with smooth parabolic scalloped web arches between them
      const bayPhase = (j % 4) / 4;
      const rayBlend = Math.pow(Math.cos(bayPhase * Math.PI), 6);
      const scallop = 1 - 0.14 * Math.sin(bayPhase * Math.PI);
      const R = 0.106 * scallop * (0.90 + 0.18 * Math.sin(Math.PI * u));
      for (let i = 0; i < STEPS; i++) {
        const t = i / (STEPS - 1);
        const p = root.clone().addScaledVector(dir, R * Math.pow(t, 0.86));
        // bow the sheet off its own plane + raised 3D strut along the rays
        const strutLift = 0.0042 * rayBlend * Math.sin(Math.PI * Math.pow(t, 0.75));
        p.addScaledVector(dish, 0.018 * Math.sin(Math.PI * t) * (0.55 + 0.45 * u) + strutLift);
        pos.push(p.x, p.y, p.z);
        // the rays stay dark to the tip; the web only darkens at the rim, which
        // is what gives the fan its striped read from above
        const baseCol = warm.clone().lerp(ray, rayBlend);
        const edgeMix = THREE.MathUtils.lerp(0.10 + 0.62 * t, 0.12 + 0.22 * t, rayBlend);
        const c = baseCol.lerp(edge, edgeMix);
        col.push(c.r, c.g, c.b);
      }
    }
    for (let j = 0; j < RAYS - 1; j++) {
      for (let i = 0; i < STEPS - 1; i++) {
        const a = j * STEPS + i, b = (j + 1) * STEPS + i;
        idx.push(a, a + 1, b + 1, a, b + 1, b);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    frillGeos.push(geo);
  }
  // Double-sided: a single-sided fan disappears when the head turns the other
  // way and shows its back faces as a hole.
  const frillMat = createCgFrillMaterial(_sunUniform);
  const frillMesh = new THREE.Mesh(mergeGeometries(frillGeos, false), frillMat);
  frillMesh.name = 'frill';
  frillMesh.frustumCulled = false;
  g.add(frillMesh);
  for (const q of frillGeos) q.dispose();

  // ---- nostrils: sunk into the top of the nose pad, angled back ---------
  const nostrilGeo = new THREE.SphereGeometry(1, 10, 8);
  const nostrilMat = new THREE.MeshStandardMaterial({ color: C(PAL.dragon.nostril), roughness: 0.95 });
  const holes = [];
  for (let side = -1; side <= 1; side += 2) {
    // Near the nose pad and close to the bridge, as a long slit: measured off
    // the painting the nostril sits at about 90% of the muzzle's length, a
    // comma three times longer than it is wide. At z=0.70, theta 0.95 it was a
    // round black hole punched into the middle of the cheek's upper slope.
    const s = skullSurf(0.862, 0.58);
    s.p.x *= side;
    const n = new THREE.Vector3(side * s.n.x, s.n.y, 0.35).normalize();
    const zA = n, xA = new THREE.Vector3(0, 1, 0).cross(zA).normalize();
    const yA = new THREE.Vector3().crossVectors(zA, xA).normalize();
    const m = new THREE.Matrix4().makeBasis(xA, yA, zA)
      .multiply(new THREE.Matrix4().makeScale(0.010, 0.034, 0.007))
      .setPosition(s.p.clone().addScaledVector(n, 0.001));
    holes.push(nostrilGeo.clone().applyMatrix4(m));
  }
  const nostrilMesh = new THREE.Mesh(mergeGeometries(holes, false), nostrilMat);
  nostrilMesh.name = 'nostrils';
  nostrilMesh.frustumCulled = false;
  g.add(nostrilMesh);
  for (const q of holes) q.dispose();
  nostrilGeo.dispose();

  // ---- eyes -------------------------------------------------------------
  // A shallow cornea sits inside the sculpted skull socket. The existing lid
  // is only the aperture margin, not a second mass laid on a smooth face.
  const iTex = irisTexture();
  const irisMat = createCgEyeMaterial(iTex);
  const glintMat = new THREE.MeshBasicMaterial({ color: C('#fffdf4') });

  // 0.080 of a 1.14-long head is a 15% eye, which is a cartoon — the painting's
  // is 10%, a small amber sliver in a dark socket under a heavy brow.
  const capGeo = new THREE.SphereGeometry(0.052, 30, 14, 0, Math.PI * 2, 0, 0.60);
  // squashed vertically: the painting's eye is a horizontal almond, and only
  // the middle third of its height shows any amber under the lids. A round
  // iris at this gauge reads as a cartoon googly eye however good the texture.
  capGeo.scale(1.16, 0.40, 0.80);
  capGeo.rotateX(Math.PI / 2);   // dome outward (+Z), not into the skull
  // Remap UVs from equirectangular (phi, theta) to planar corneal projection
  // so irisTexture()'s vertical slit pupil and radial fibres sit at the centre
  // of the dome and the dark limbus ring frames the outer perimeter.
  {
    const p = capGeo.attributes.position;
    const uv = capGeo.attributes.uv;
    const rx = 0.052 * Math.sin(0.60) * 1.16;
    const ry = 0.052 * Math.sin(0.60) * 0.80;
    for (let i = 0; i < p.count; i++) {
      const u = 0.5 + (p.getX(i) / rx) * 0.48;
      const v = 0.5 + (p.getY(i) / ry) * 0.48;
      uv.setXY(i, u, v);
    }
    uv.needsUpdate = true;
  }
  // upper + lower lids: a slender, contoured reptilian upper ciliary fold plus a
  // fine lower rim closing the socket floor so the eye sits inside a crisp
  // almond lid frame rather than heavy rubbery tubes.
  const makeLidForSide = (side) => {
    // A narrow lid margin sinks into the skull, without a projecting tray.
    const segments = 48, rows = 4, positions = [], colors = [], indices = [];
    for (let r = 0; r < rows; r++) {
      const t = r / (rows - 1);
      for (let k = 0; k <= segments; k++) {
        const a = k / segments * Math.PI * 2, sn = Math.sin(a), cs = Math.cos(a);
        const x = cs * THREE.MathUtils.lerp(0.0325, 0.038, t);
        const y = sn * Math.pow(Math.abs(sn), 0.32) * THREE.MathUtils.lerp(sn > 0 ? 0.0155 : 0.018, 0.022, t);
        positions.push(x, y - side * x * 0.05, THREE.MathUtils.lerp(0.0195, -0.006, t));
        const col = C('#4a281a').lerp(C(sn > 0 ? '#94715a' : '#b56b39'), smoothstep(0, 0.72, t));
        colors.push(col.r, col.g, col.b);
        if (r < rows - 1 && k < segments) {
          const i = r * (segments + 1) + k, j = i + segments + 1;
          indices.push(i, i + 1, j, i + 1, j + 1, j);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };
  const glintGeo = new THREE.SphereGeometry(0.0018, 8, 6);

  const caps = [], lids = [], glints = [];
  for (let side = -1; side <= 1; side += 2) {
    // z=0.26, not 0.05. Measured off the painting the socket sits a little
    // under halfway back from the nose — the muzzle in front of it is the
    // longer half of the head, and with the eye up at the brow the whole snout
    // read as a beak stuck on a cheek.
    // theta is measured from the spine, and the section's height runs from
    // `top` at 0 to `top - 2h` at PI. At 1.22 the socket sat at 8% of the
    // head's depth below the crown — inside the brow, not on the cheek. The
    // painting's eye is a little above mid-depth, which is ~1.6.
    const frame = eyeFrames[side < 0 ? 0 : 1];
    const dir = frame.normal;
    // Seat the flattened cornea at the surface; its lid edge stays below it.
    const pos = frame.origin.clone().addScaledVector(dir, -0.023);
    // orthonormal basis with +Z out of the socket, +Y up
    const zA = dir.clone();
    const xA = new THREE.Vector3(0, 1, 0).cross(zA).normalize();
    const yA = new THREE.Vector3().crossVectors(zA, xA).normalize();
    // the reference's eye is small — a whole head‑length of socket‑to‑nose
    // across an eye this size reads as a cartoon
    const m = new THREE.Matrix4().makeBasis(xA, yA, zA)
      .multiply(new THREE.Matrix4().makeScale(1.06, 1.06, 1.06))
      .setPosition(pos);

    caps.push(capGeo.clone().applyMatrix4(m));
    const sideLid = makeLidForSide(side);
    lids.push(sideLid.applyMatrix4(m));
    // catchlight: one small hard dot on the outer cornea surface, up and forward of the pupil
    const gl = glintGeo.clone();
    gl.applyMatrix4(m.clone().multiply(new THREE.Matrix4().makeTranslation(-0.014 * side, 0.008, 0.0195)));
    glints.push(gl);
  }

  const capMesh = new THREE.Mesh(mergeGeometries(caps, false), irisMat);
  capMesh.name = 'eyes';
  capMesh.frustumCulled = false;
  g.add(capMesh);
  const lidMesh = new THREE.Mesh(mergeGeometries(lids, false), MAT.lid());
  lidMesh.name = 'lids';
  lidMesh.frustumCulled = false;
  g.add(lidMesh);
  const glintMesh = new THREE.Mesh(mergeGeometries(glints, false), glintMat);
  glintMesh.name = 'glints';
  glintMesh.frustumCulled = false;
  g.add(glintMesh);
  for (const q of [...caps, ...lids, ...glints]) q.dispose();
  capGeo.dispose(); glintGeo.dispose();

  // the jaw is its own pivot, so it has to be attached: it was built, animated
  // and never added, which left the head with a permanent red gap where its
  // lower jaw should have been
  g.add(jawPivot);

  return { group: g, jawPivot, updateOralCavity, makeOralCavityUpdater,
    oralWriter,
    skull: skull.geometry, skullSides: skull.sides,
    neckRing: stations.findIndex(s => Math.abs(s[0] + 0.02) < 1e-6) };
}

export function createHeadAsset() {
  return buildHead(MAT.skinHead(), MAT.horn());
}

// ------------------------------------------------------------------ dragon
export class Dragon {
  constructor({ lod = 'near', behaviour = 'wander', seed = 1, scale = 1, start, heading = 0, circle, ground = null, collision = null, headGlb = null } = {}) {
    this.lod = lod;
    this.rig = new DragonRig({ lod });
    this.flight = new FlightController({
      seed, scale,
      start: start ?? new THREE.Vector3(0, 46, 0),
      heading,
      behaviour,
      circleRadius: circle?.radius ?? 260,
      circleCenter: circle?.center ?? new THREE.Vector3(),
      ground,
      collision,
    });

    const fine = lod === 'near';
    this.group = new THREE.Group();
    this.group.name = `dragon-${seed}`;
    const skinMat = MAT.skin();
    const boneMat = MAT.bone();
    const hornMat = MAT.horn();
    const clawMat = MAT.claw();
    this.mats = { skinMat, boneMat, hornMat, clawMat };

    // ---- body
    this.bodyRings = fine ? (this.rig.rings - 1) * 2 + 1 : this.rig.rings;
    this.bodyTube = new Tube({ rings: this.bodyRings, sides: fine ? 48 : 12, name: 'body' });
    this.bodyMesh = new THREE.Mesh(this.bodyTube.geometry, skinMat);
    this.bodyMesh.name = 'body';
    this.bodyMesh.frustumCulled = false;
    this.group.add(this.bodyMesh);
    this._bodyPath = Array.from({ length: this.bodyRings }, () => new THREE.Vector3());

    // ---- dorsal blades
    const spikeCount = fine ? 36 : this.rig.rings - 2;
    this.spikes = new SpikeStrip(spikeCount, 'spikes', { sides: fine ? 10 : 4, rings: fine ? 8 : 3 });
    this.spikeMesh = new THREE.Mesh(this.spikes.geometry, MAT.crest());
    this.spikeMesh.name = 'crest';
    this.spikeMesh.frustumCulled = false;
    this.group.add(this.spikeMesh);
    this._down = new THREE.Vector3();
    this._spikeBases = new Array(spikeCount).fill(0).map(() => new THREE.Vector3());
    this._spikeDirs = new Array(spikeCount).fill(0).map(() => new THREE.Vector3());
    this._spikeAcross = new Array(spikeCount).fill(0).map(() => new THREE.Vector3());
    this._spikeH = new Array(spikeCount).fill(0);
    this._spikeW = new Array(spikeCount).fill(0);

    // ---- head
    const head = buildHead(MAT.skinHead(), hornMat);
    this.headGroup = head.group;
    // scaled from its own origin (the neck tip), so the occiput stub reaches
    // proportionally deeper into the neck and the junction stays buried
    this.headGroup.scale.setScalar(HEAD_SCALE);
    this.jawPivot = head.jawPivot;
    this._updateOralCavity = head.updateOralCavity;
    this._makeOralCavityUpdater = head.makeOralCavityUpdater;
    this._oralWriter = head.oralWriter;
    this.headAssetStatus = 'procedural';
    this.headAssetUrl = null;
    this.headAssetError = null;
    this._headMats = new Map();
    this.headGroup.traverse((obj) => {
      if (obj.isMesh && obj.name && obj.material) {
        this._headMats.set(obj.name, obj.material);
      }
    });
    if (this._headMats.has('frills') && !this._headMats.has('frill')) {
      this._headMats.set('frill', this._headMats.get('frills'));
    }
    this._keptHeadMats = new Set([
      ...Object.values(this.mats),
      ...this._headMats.values(),
    ]);
    this.group.add(this.headGroup);
    // Match the animated neck's terminal section to the actual skull skin,
    // including its color and longitudinal normal, rather than intersecting
    // two unrelated radial tubes.
    this._neckPort = Array.from({ length: this.bodyTube.sides }, (_, s) => {
      const u = s / this.bodyTube.sides * head.skullSides, a = Math.floor(u), f = u - a;
      const read = name => new THREE.Vector3()
        .fromBufferAttribute(head.skull.attributes[name], head.neckRing * head.skullSides + a)
        .lerp(new THREE.Vector3().fromBufferAttribute(head.skull.attributes[name],
          head.neckRing * head.skullSides + (a + 1) % head.skullSides), f);
      return { p: read('position').multiplyScalar(HEAD_SCALE), n: read('normal').normalize(), c: read('color') };
    });
    this._neckPoint = new THREE.Vector3();
    this._neckNormal = new THREE.Vector3();

    // ---- wings
    this.wings = [];
    const leadRings = fine ? 24 : 9;
    const leadSides = fine ? 18 : 8;
    const fingerRings = fine ? 11 : 5;
    const fingerSides = fine ? 12 : 6;
    for (let s = 0; s < 2; s++) {
      const mem = new Membrane({
        ribs: BODY.MEM_RIBS, spans: this.rig.WING_SPANS, cols: BODY.MEM_COLS,
        name: `membrane${s}`,
      });
      attachMembraneUv(mem);
      const memMesh = new THREE.Mesh(mem.geometry, MAT.membrane(false, BODY.MEM_RIBS - 1));
      memMesh.name = `membrane${s}`;
      memMesh.frustumCulled = false;
      this.group.add(memMesh);

      // the plagiopatagium: the sheet between arm and flank, a separate patch
      const memArm = new Membrane({
        ribs: 2, spans: this.rig.WING_SPANS, cols: 12, name: `membraneArm${s}`,
      });
      attachMembraneUv(memArm);
      const memArmMesh = new THREE.Mesh(memArm.geometry, MAT.membrane(true, 1));
      memArmMesh.name = `membraneArm${s}`;
      memArmMesh.frustumCulled = false;
      this.group.add(memArmMesh);

      const lead = new Tube({ rings: leadRings, sides: leadSides, name: `leading${s}`, capStart: true, capEnd: true });
      const leadMesh = new THREE.Mesh(lead.geometry, boneMat);
      leadMesh.name = `leading${s}`;
      leadMesh.frustumCulled = false;
      this.group.add(leadMesh);

      // the tendon along the wrist -> hip line, i.e. the boundary the digit fan
      // and the plagiopatagium share. Those are two separate meshes, so their
      // normals cannot agree along the join and it shades as a crease whatever
      // their colours do; a dark rod down the seam turns that crease into
      // structure. The painting draws the same line.
      // near LOD only: two extra draws per dragon is not worth it on the five
      // background animals, where the seam is a couple of pixels wide
      let tendon = null;
      if (fine) {
        tendon = new Tube({ rings: 13, sides: 10, name: `tendon${s}`, capStart: true, capEnd: true });
        const tendonMesh = new THREE.Mesh(tendon.geometry, boneMat);
        tendonMesh.name = `tendon${s}`;
        tendonMesh.frustumCulled = false;
        this.group.add(tendonMesh);
      }

      const fingers = [];
      for (let f = 0; f < 4; f++) {
        const t = new Tube({ rings: fingerRings, sides: fingerSides, name: `finger${s}-${f}`, capStart: true, capEnd: true });
        const tMesh = new THREE.Mesh(t.geometry, boneMat);
        tMesh.name = `finger${s}-${f}`;
        tMesh.frustumCulled = false;
        this.group.add(tMesh);
        fingers.push(t);
      }
      const clawGeo = makeCone({ length: 0.15, radius: 0.032, sides: fine ? 12 : 6, rings: fine ? 10 : 5, curve: 0.5 });
      const claw = new THREE.Mesh(clawGeo, clawMat);
      claw.name = `wingclaw${s}`;
      claw.frustumCulled = false;
      this.group.add(claw);
      // every digit ends in a hooked claw standing proud of the sheet — the
      // painting shows four of them as dark points along the margin.
      const tipClawGeo = makeCone({ length: 0.20, radius: 0.030, sides: fine ? 12 : 6, rings: fine ? 10 : 5, curve: 0.55 });
      const tipClaws = [];
      for (let f = 0; f < 4; f++) {
        const tc = new THREE.Mesh(tipClawGeo, clawMat);
        tc.name = `fingerclaw${s}-${f}`;
        tc.frustumCulled = false;
        this.group.add(tc);
        tipClaws.push(tc);
      }
      this.wings.push({ mem, memArm, lead, tendon, fingers, claw, tipClaws });
    }

    // ---- legs
    this.legs = [];
    this.claws = [];
    const legRings = fine ? 18 : 8;
    const legSides = fine ? 20 : 7;
    for (let i = 0; i < 4; i++) {
      const t = new Tube({ rings: legRings, sides: legSides, name: `leg${i}`, capStart: true, capEnd: true });
      const mesh = new THREE.Mesh(t.geometry, skinMat);
      mesh.name = `leg${i}`;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      const clawGeo = makeCone({ length: 0.17, radius: 0.035, sides: fine ? 12 : 6, rings: fine ? 10 : 5, curve: 0.75 });
      const claws = [];
      const toes = [];
      for (let k = 0; k < 3; k++) {
        if (fine) {
          const toe = new Tube({ rings: 6, sides: 10, name: `toe${i}-${k}`, capStart: true, capEnd: true });
          const toeMesh = new THREE.Mesh(toe.geometry, skinMat);
          toeMesh.name = `toe${i}-${k}`;
          toeMesh.frustumCulled = false;
          this.group.add(toeMesh);
          toes.push(toe);
        }
        const cl = new THREE.Mesh(clawGeo, clawMat);
        cl.name = `footclaw${i}-${k}`;
        cl.frustumCulled = false;
        this.group.add(cl);
        claws.push(cl);
        this.claws.push(cl);
      }
      this.legs.push({ tube: t, mesh, toes, claws });
    }

    // The far-LOD flock is scenery. Its 22 claw cones disappear beyond 180 m;
    // the 9 facial micro meshes hold until 500 m, where they are subpixel in
    // the orbit views but still cost one draw each. Keep every mesh so a close
    // pass can restore it.
    this.microMeshes = [];
    this.headMicroMeshes = [];
    if (!fine) this.group.traverse((o) => {
      if (!o.isMesh) return;
      if (/claw/i.test(o.name)) this.microMeshes.push(o);
      else if (/eye|pupil|lid|glint|tooth|teeth|nostril|tongue|mouth|commissure/i.test(o.name))
        this.headMicroMeshes.push(o);
    });
    this.microVisible = true;
    this.headMicroVisible = true;

    this._memOpts = {
      scallop: 0.15, lagLambda: 42, sag: 0.46, ripple: 0.40,
      cNear: C(PAL.dragon.membrane), cFar: C(PAL.dragon.membraneDeep),
      cEdge: C(PAL.dragon.membraneEdge), cDeep: C(PAL.dragon.membraneRoot),
      cVein: C(PAL.dragon.membraneVein),
    };
    this._chestOffset = new THREE.Vector3(0, 0.10, 0.92);

    // radius profile resampled once for this rig's ring count (27 rings)
    const R = this.rig.rings;
    this._prof = { radii: [], radiiY: [], stripe: [], flatten: [], square: [] };
    for (let i = 0; i < R; i++) {
      const src = (i / (R - 1)) * (BODY_R.length - 1);
      const i0 = Math.floor(src), i1 = Math.min(BODY_R.length - 1, i0 + 1), fr = src - i0;
      this._prof.radii.push(lerpArr(BODY_R, i0, i1, fr));
      this._prof.radiiY.push(lerpArr(BODY_RY, i0, i1, fr));
      this._prof.stripe.push(lerpArr(BODY_ST, i0, i1, fr));
      this._prof.flatten.push(lerpArr(BODY_FL, i0, i1, fr));
      this._prof.square.push(lerpArr(BODY_SQ, i0, i1, fr));
    }
    // the rig needs the same silhouette table to attach the wing membrane to
    // the flank rather than to a point on the spine
    this.rig.prof = this._prof;

    // High-density anatomical profile for the rendered bodyTube (53 rings on near LOD)
    const B_R = this.bodyRings;
    this._tubeProf = {
      radii: [], radiiY: [], stripe: [], flatten: [], square: [],
      keel: [], pectoral: [], spineGroove: [], girdle: [],
    };
    for (let i = 0; i < B_R; i++) {
      const t = i / (B_R - 1);
      const src = t * (BODY_R.length - 1);
      const i0 = Math.floor(src), i1 = Math.min(BODY_R.length - 1, i0 + 1), fr = src - i0;
      const frSmooth = fr * fr * (3 - 2 * fr);
      this._tubeProf.radii.push(lerpArr(BODY_R, i0, i1, frSmooth));
      this._tubeProf.radiiY.push(lerpArr(BODY_RY, i0, i1, frSmooth));
      this._tubeProf.stripe.push(lerpArr(BODY_ST, i0, i1, fr));
      this._tubeProf.flatten.push(lerpArr(BODY_FL, i0, i1, frSmooth));
      this._tubeProf.square.push(lerpArr(BODY_SQ, i0, i1, frSmooth));
      const neckFade = 1 - smoothstep(0.80, 0.89, t);
      this._tubeProf.keel.push(
        (0.15 * Math.exp(-Math.pow((t - 0.55) / 0.11, 2))
          + 0.05 * Math.exp(-Math.pow((t - 0.22) / 0.14, 2))) * neckFade
      );
      this._tubeProf.pectoral.push(
        (0.17 * Math.exp(-Math.pow((t - 0.56) / 0.10, 2))
          + 0.12 * Math.exp(-Math.pow((t - 0.43) / 0.075, 2))) * neckFade
      );
      this._tubeProf.spineGroove.push(
        0.14 * smoothstep(0.14, 0.34, t) * neckFade
      );
      this._tubeProf.girdle.push(
        (0.16 * Math.exp(-Math.pow((t - 0.58) / 0.075, 2))
          + 0.15 * Math.exp(-Math.pow((t - 0.43) / 0.065, 2))) * neckFade
      );
    }

    this._spikeCol = C(PAL.dragon.spike);
    this._spikeTip = C(PAL.dragon.spikeTip);
    // Leading wing arm profile: starts inside the scapular/deltoid shoulder wall,
    // tapers out of the shoulder without a deltoid cap, runs through the humerus and
    // carpal wrist boss, then tapers along the outer leading digit to a fine tip.
    this._leadProfile9 = [0.170, 0.161, 0.156, 0.168, 0.140, 0.119, 0.101, 0.086, 0.072];
    this._leadProfile24 = [
      0.025, 0.100, 0.155, 0.169, 0.159, 0.142, 0.126, 0.128,
      0.160, 0.168, 0.156, 0.144, 0.134, 0.125, 0.118, 0.122,
      0.104, 0.088, 0.074, 0.062, 0.050, 0.038, 0.027, 0.017,
    ];
    this.headReady = headGlb
      ? this.loadHeadAsset(headGlb)
      : Promise.resolve({ status: 'procedural', url: null });
  }

  _disposeHeadGroup(group, keepGeometries = null) {
    if (!group) return;
    group.traverse((obj) => {
      if (!obj.isMesh) return;
      if (obj.geometry && (!keepGeometries || !keepGeometries.has(obj.geometry))) {
        obj.geometry.dispose();
      }
      const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
      for (const mat of mats) {
        if (mat && !this._keptHeadMats?.has(mat)) {
          if (mat.map) mat.map.dispose?.();
          if (mat.emissiveMap && mat.emissiveMap !== mat.map) mat.emissiveMap.dispose?.();
          mat.dispose?.();
        }
      }
    });
  }

  attachHeadGroup(root, url = null) {
    if(this._displayLocked)throw Error("Head replacement requires explicit presentation rebootstrap");
    const headGroup = (root?.name === 'head' ? root : root?.getObjectByName?.('head')) ?? root;
    const jawPivot = headGroup?.getObjectByName?.('jawPivot')
      ?? headGroup?.children?.find?.((c) => c.name === 'jawPivot' || (c.isGroup && c.children.length > 0));
    if (!headGroup || !jawPivot || headGroup === jawPivot) {
      if (root && root !== this.headGroup) this._disposeHeadGroup(root);
      throw new Error('Invalid glTF head asset: missing head group or jawPivot child');
    }

    const meshes = [];
    let jawMeshCount = 0;
    let upperMeshCount = 0;
    let invalidReason = null;
    const bounds = new THREE.Box3();
    const tmpBox = new THREE.Box3();
    const isDescendantOf = (node, ancestor) => {
      let cur = node?.parent;
      while (cur) {
        if (cur === ancestor) return true;
        cur = cur.parent;
      }
      return false;
    };

    headGroup.traverse((obj) => {
      if (invalidReason || !obj.isMesh) return;
      const geo = obj.geometry;
      const pos = geo?.isBufferGeometry ? geo.attributes?.position : null;
      if (!pos || pos.itemSize < 3 || pos.count < 3 || !pos.array) {
        invalidReason = `mesh "${obj.name || 'unnamed'}" has missing or degenerate position attribute`;
        return;
      }
      const limit = pos.count * pos.itemSize;
      for (let i = 0; i < limit; i++) {
        if (!Number.isFinite(pos.array[i])) {
          invalidReason = `mesh "${obj.name || 'unnamed'}" contains non-finite vertex coordinates`;
          return;
        }
      }
      geo.computeBoundingBox();
      if (!geo.boundingBox || geo.boundingBox.isEmpty()) {
        invalidReason = `mesh "${obj.name || 'unnamed'}" has empty bounding box`;
        return;
      }
      tmpBox.copy(geo.boundingBox);
      bounds.union(tmpBox);
      meshes.push(obj);
      if (isDescendantOf(obj, jawPivot)) jawMeshCount++;
      else upperMeshCount++;
    });

    if (invalidReason || meshes.length === 0 || jawMeshCount === 0 || upperMeshCount === 0) {
      if (root && root !== this.headGroup) this._disposeHeadGroup(root);
      throw new Error(
        `Invalid glTF head asset: ${invalidReason || `requires upper and jaw meshes (found ${upperMeshCount} upper, ${jawMeshCount} jaw)`}`
      );
    }
    const extent = bounds.max.distanceTo(bounds.min);
    if (!Number.isFinite(extent) || extent < 0.05) {
      if (root && root !== this.headGroup) this._disposeHeadGroup(root);
      throw new Error(`Invalid glTF head asset: degenerate bounding extent (${extent})`);
    }

    let mouthPosAttr = null, mouthGeometry = null;
    const newGeos = new Set();
    headGroup.traverse((obj) => {
      obj.frustumCulled = false;
    });
    for (const obj of meshes) {
      newGeos.add(obj.geometry);
      if (!obj.geometry.attributes.normal) {
        obj.geometry.computeVertexNormals();
      }
      const targetMat = this._headMats?.get(obj.name) ?? this._headMats?.get('skull');
      if (targetMat) {
        const prevMats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
        for (const pm of prevMats) {
          if (pm && pm !== targetMat && !this._keptHeadMats?.has(pm)) {
            if (pm.map) pm.map.dispose?.();
            if (pm.emissiveMap && pm.emissiveMap !== pm.map) pm.emissiveMap.dispose?.();
            pm.dispose?.();
          }
        }
        obj.material = targetMat;
      }
      if (obj.name === 'mouth') {
        mouthPosAttr = obj.geometry.attributes.position;
        mouthGeometry = obj.geometry;
      }
    }

    headGroup.name = 'head';
    jawPivot.name = 'jawPivot';
    if (jawPivot.position.lengthSq() < 1e-8) {
      jawPivot.position.set(0, JAW_PIVOT_Y, 0.140);
    }
    headGroup.position.set(0, 0, 0);
    headGroup.quaternion.identity();
    headGroup.scale.setScalar(HEAD_SCALE);

    const prevHead = this.headGroup;
    if (prevHead && prevHead.parent === this.group) {
      this.group.remove(prevHead);
    }
    if (prevHead && prevHead !== headGroup) {
      this._disposeHeadGroup(prevHead, newGeos);
    }
    this.headGroup = headGroup;
    this.jawPivot = jawPivot;
    const expectedOralVerts = 13 * 24;
    this._updateOralCavity = (mouthPosAttr && mouthPosAttr.count === expectedOralVerts && this._makeOralCavityUpdater)
      ? this._makeOralCavityUpdater(mouthPosAttr, mouthGeometry)
      : null;
    this.headAssetStatus = 'loaded';
    this.headAssetUrl = url;
    this.headAssetError = null;
    this.group.add(this.headGroup);
    this.repose(0);
    return { status: this.headAssetStatus, url, error: null };
  }

  async loadHeadAsset(url = '/dragon-head.glb', { timeoutMs = 3500 } = {}) {
    if(this._displayLocked)return {status:this.headAssetStatus,url:this.headAssetUrl,error:'Live head replacement requires rebootstrap'};
    const normalized = url === 'glb' || url === '1' || url === 'true' ? '/dragon-head.glb' : url;
    const candidates = normalized === '/dragon-head.glb'
      ? ['/dragon-head.glb', '/shots/dragon-head-export.glb']
      : [normalized];
    this.headAssetStatus = 'loading';
    this.headAssetUrl = normalized;
    const errors = [];
    try {
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      const loader = new GLTFLoader();
      for (const candidate of candidates) {
        const controller = new AbortController();
        const timer = setTimeout(() => {
          controller.abort(new Error(`Timed out after ${timeoutMs}ms`));
        }, timeoutMs);
        try {
          const res = await fetch(candidate, { signal: controller.signal });
          if (!res.ok) {
            errors.push(`${candidate}: HTTP ${res.status}`);
            continue;
          }
          const buf = await res.arrayBuffer();
          if (buf.byteLength < 12) {
            errors.push(`${candidate}: invalid byteLength (${buf.byteLength})`);
            continue;
          }
          const view = new DataView(buf);
          const magic = view.getUint32(0, true);
          const firstByte = view.getUint8(0);
          // 0x46546C67 === 'glTF' (binary .glb), 0x7B === '{' (JSON .gltf)
          if (magic !== 0x46546C67 && firstByte !== 0x7B) {
            errors.push(`${candidate}: invalid glTF/GLB header`);
            continue;
          }
          const gltf = await loader.parseAsync(buf, '');
          return this.attachHeadGroup(gltf.scene, candidate);
        } catch (candidateErr) {
          const msg = (controller.signal.aborted || candidateErr?.name === 'AbortError')
            ? `Timed out after ${timeoutMs}ms`
            : (candidateErr?.message || String(candidateErr));
          errors.push(`${candidate}: ${msg}`);
        } finally {
          clearTimeout(timer);
        }
      }
    } catch (err) {
      errors.push(err?.message || String(err));
    }
    this.headAssetStatus = 'fallback';
    this.headAssetError = errors.join('; ') || 'No valid glTF head candidate found';
    return { status: 'fallback', url: normalized, error: this.headAssetError, errors };
  }

  get controls() { return this.flight.controls; }

  /** Own current procedural oral geometry, inputs and cavity deadband history. */
  captureOralState() {
    if (this.headAssetStatus !== 'procedural' || !this._oralWriter)
      throw new TypeError('Oral state capture requires the procedural oral writer');
    return captureOralState(this._oralWriter);
  }
  /** re-run the rig + mesh writes at the current control values */
  repose(dt = 1 / 120) { this._applyPose(dt); }

  /** Toggle the subpixel far-LOD details without rebuilding the actor. */
  setMicroDetail(visible) {
    if (this.microVisible === visible) return;
    this.microVisible = visible;
    for (const mesh of this.microMeshes) mesh.visible = visible;
  }

  /** Facial LOD is a separate, more conservative distance tier. */
  setHeadMicroDetail(visible) {
    if (this.headMicroVisible === visible) return;
    this.headMicroVisible = visible;
    for (const mesh of this.headMicroMeshes) mesh.visible = visible;
  }

  update(dt, { captureEvaluation = false } = {}) {
    this._poseEvaluation = null;
    const probe = import.meta.env.DEV ? window.__displayStages : null;
    const flightStart = probe ? performance.now() : 0;
    const state = this.flight.update(dt);
    if (probe) probe.flight += performance.now() - flightStart;
    if (this.flight.collision?.usesAcceptedPoseTransaction?.(this.flight))
      this.flight.collision.beginPose(this);
    const poseStart = probe ? performance.now() : 0;
    this._applyPose(dt, captureEvaluation);
    if (probe) probe.pose += performance.now() - poseStart;
    return state;
  }

  /**
   * Opt-in NEW semantics: advance this live actor in at most six 1/120 s
   * controller/pose/contact steps. No fork, rollback, accumulator or interpolation.
   * Input changes belong on step boundaries. The receiver retains ALL flight,
   * membrane, oral and support history; collision history retains its identity.
   * A stopped result includes the committed unresolved endpoint, not a safety
   * certificate. Owned endpoint records do not certify motion between steps.
   * Commands replace flight.input with an owned copy; external input changes
   * take effect on the next call. Provider exceptions do not roll back state.
   */
  advanceFixed(dt, { input = this.flight.input } = {}) {
    const step = 1 / 120, f = this.flight, collision = f.collision;
    if (!Number.isFinite(dt) || dt < 0) throw new RangeError('Finite nonnegative duration required');
    const count = Math.round(dt / step);
    if (count > 6 || (dt > 0 && count === 0) ||
        Math.abs(dt - count * step) > 8 * Number.EPSILON * Math.max(dt, step))
      throw new RangeError('Duration must be zero or one to six complete 1/120 steps');
    if (this._advancingFixed || f.perched || f.landing || f.finiteSupportLanding ||
        collision?.usesAcceptedPoseTransaction?.(f))
      throw new Error('Fixed advancement requires an idle airborne endpoint actor');
    if (typeof collision?.beginStep !== 'function' || typeof collision?.protectObject !== 'function')
      throw new TypeError('Fixed advancement requires the actor collision provider');
    if (!input || typeof input !== 'object' || Array.isArray(input))
      throw new TypeError('Flight input required');
    const command = Object.freeze({ turn: input.turn, pitch: input.pitch,
      sprint: input.sprint, manual: input.manual, ...(input.held === undefined ? {} : { held: input.held }) });
    if (![command.turn, command.pitch].every(v => Number.isFinite(v) && Math.abs(v) <= 1) ||
        typeof command.sprint !== 'boolean' || typeof command.manual !== 'boolean' ||
        (command.held !== undefined && !(command.held >= 0 && (Number.isFinite(command.held) || command.held === Infinity))))
      throw new TypeError('Invalid fixed-step flight input');
    const endpoints = [];
    let stopped = false;
    if (count) this._advancingFixed = true;
    try {
      if (count) f.input = command;
      for (let i = 0; i < count; i++) {
        collision.beginStep(f);
        this.update(step, { captureEvaluation: true });
        const response = collision.protectObject(this.group, f);
        endpoints.push(Object.freeze({ time: f.t, position: Object.freeze(f.position.toArray()),
          quaternion: Object.freeze(f.quaternion.toArray()), input: command,
          response, pose: this.captureEvaluation() }));
        if (response.blocked || response.recovering || response.poseRejected ||
            response.accepted === false || response.solidSweepBlocked || response.narrowphase?.exhausted) {
          stopped = true; break;
        }
      }
    } finally { if (count) this._advancingFixed = false; }
    return Object.freeze({ step, advanced: endpoints.length * step,
      remaining: (count - endpoints.length) * step, stopped,
      endpoints: Object.freeze(endpoints), continuousCertified: false });
  }

  /**
   * After update(dt, { captureEvaluation: true }) and caller acceptance, capture
   * an owned endpoint evaluator. Crest, wing, limb and head writers are rerun;
   * parent frames are captured endpoints, NOT flight/support/intra-tick replay.
   */
  captureEvaluation() {
    const pose = this._poseEvaluation;
    if (!pose) throw new Error('Capture requires update(dt, { captureEvaluation: true })');
    const frames = new Map(), matrices = new Map(), records = [], meshes = [];
    const rootFrame = captureTransform(this.group, frames), chestOffset = this._chestOffset.clone();
    const matrixFor = node => evaluateTransform(captureTransform(node, frames), matrices);
    const headFrame = pose.headInputs ? { inputs: pose.headInputs,
      scale: this.headGroup.scale.clone(), parentFrame: captureTransform(this.headGroup.parent, frames),
      parentMatrix: matrixFor(this.headGroup.parent) } : null;
    let triangleCount = 0;
    this.group.traverseVisible(node => {
      if (!node.isMesh) return;
      const geometry = node.geometry, membrane = pose.membranes.get(geometry), evaluate = membrane?.evaluate;
      const tube = pose.tubes.get(geometry);
      const body = pose.body?.geometry === geometry ? pose.body.evaluate : null;
      const crest = pose.crest?.geometry === geometry ? pose.crest.evaluate : null;
      const claw = pose.claws.has(node) ? { ...pose.claws.get(node), name: node.name,
        geometry: geometry.clone(), parentFrame: captureTransform(node.parent, frames), parentMatrix: matrixFor(node.parent) } : null;
      const oral = pose.oral?.names.get(geometry);
      const head = headFrame && node.parent === this.headGroup ? {
        geometry: oral ? null : geometry.clone(),
        localMatrix: new THREE.Matrix4().compose(node.position, node.quaternion, node.scale) } : null;
      const jaw = this.headAssetStatus === 'procedural' && node.parent === this.jawPivot ? {
        name: node.name, geometry: geometry.clone(),
        localMatrix: new THREE.Matrix4().compose(node.position, node.quaternion, node.scale),
        pivotPosition: this.jawPivot.position.clone(), pivotRotation: this.jawPivot.rotation.clone(),
        pivotScale: this.jawPivot.scale.clone(), parentMatrix: matrixFor(this.jawPivot.parent) } : null;
      const position = evaluate || tube || claw || jaw || oral || head || body || crest ? null : geometry.attributes.position.clone();
      const index = geometry.index?.clone() ?? null, matrix = matrixFor(node);
      const count = (index?.count ?? geometry.attributes.position.count) / 3;
      records.push({ evaluate, membrane, tube, claw, jaw, oral, head, body, crest, position, index, matrix,
        frame: captureTransform(node, frames), name: node.name });
      meshes.push(Object.freeze({ name: node.name, firstTriangle: triangleCount,
        triangleCount: count, ownership: crest ? 'crest-recomputed' : body ? 'body-recomputed' : evaluate ? 'membrane-recomputed'
          : oral ? 'oral-recomputed' : jaw ? 'jaw-rigid-recomputed'
          : head ? 'upper-head-recomputed'
          : tube ? `${tube.kind}-recomputed` : claw ? (claw.kind === 'foot' ? 'foot-claw-recomputed' : 'wing-claw-recomputed') : 'accepted-snapshot',
        matrixWorld: Object.freeze(matrix.elements.slice()) }));
      triangleCount += count;
    });
    const metadata = Object.freeze({ time: pose.time, dt: pose.dt, controls: pose.controls,
      legSupportApplied: pose.legSupportApplied,
      rootTransform: Object.freeze({ chestOffset: Object.freeze(chestOffset.toArray()), parentFramesOwned: true,
        defaultStage: 'accepted endpoint', overrideStage: 'production root writer before support/acceptance', controllerEvolution: false }),
      rootPosition: Object.freeze(this.flight.position.toArray()),
      rootQuaternion: Object.freeze(this.flight.quaternion.toArray()),
      meshes: Object.freeze(meshes), triangleCount,
      scope: headFrame
        ? 'Spine/full body and dependent crest/wing/limb/head writers; owned root/chest/parent transform replay, no controller/flight/support evolution'
        : 'Spine/body/crest/wing/limb evaluation; nonprocedural head snapshots, no support/root replay' });
    // rootState reruns the original chest-pivot writer under owned parent frames.
    // Defaults retain accepted transforms; this does not advance controller/history.
    // First argument overrides named membrane options. Scoped wingControls uses
    // one pose for membranes, wing tubes and claws; fingerControls remains finger-only.
    // Body uses the original spine and full tube writer on every evaluation.
    // spineControls routes one derived pose through body, crest and all dependent families.
    // headControls changes only the head and exact terminal body neck stitching.
    // crestInputs supplies explicit spine positions/frames/profile to the crest ONLY,
    // not a general spine control: other families stay at their captured inputs.
    return Object.freeze({ metadata, evaluate(membraneOptions = {}, options = {}) {
      for (const key of Object.keys(membraneOptions)) {
        if (!records.some(r => r.evaluate && r.name === key))
          throw new TypeError(`Expected a captured membrane mesh name, not whole-actor control: ${key}`);
      }
      for (const key of Object.keys(options)) {
        if (!['fingerControls', 'wingControls', 'legControls', 'jawControls', 'headControls', 'crestInputs', 'spineControls', 'rootState'].includes(key))
          throw new TypeError(`Only scoped fingerControls, wingControls, legControls, jawControls, headControls, crestInputs, spineControls or rootState are supported: ${key}`);
      }
      const rootState = options.rootState === undefined ? null : copyRootState(options.rootState);
      if (rootState && pose.legSupportApplied)
        throw new TypeError('Root state replay requires inactive support fitting');
      options = { ...options }; delete options.rootState;
      const rootPose = rootState ? new THREE.Object3D() : null;
      if (rootPose) writeRootPose(rootPose, rootState, chestOffset);
      const transformMatrices = new Map();
      const worldFor = frame => evaluateTransform(frame, transformMatrices, rootFrame, rootPose);
      if (options.spineControls !== undefined) {
        if (!options.spineControls || typeof options.spineControls !== 'object' || Array.isArray(options.spineControls))
          throw new TypeError('spineControls must be a controls object');
        if (Object.keys(options).length !== 1 || Object.keys(membraneOptions).length)
          throw new TypeError('spineControls cannot be mixed with other scoped overrides');
        if (!headFrame) throw new TypeError('Spine controls require a procedural head family');
        if (pose.legSupportApplied) throw new TypeError('Spine controls require inactive support fitting');
        for (const key of Object.keys(options.spineControls))
          if (!['torsoArch', 'torsoYaw', 'neckPitch', 'neckArch', 'neckYaw', 'neckRoll', 'neckExtend',
            'tailPitch', 'tailYaw', 'tailCurve', 'tailRoll', 'tailLash'].includes(key))
            throw new TypeError(`Unsupported scoped spine control: ${key}`);
      }
      const spinePose = options.spineControls ? pose.rigEvaluation(options.spineControls) : null;
      if (options.crestInputs !== undefined &&
        (Object.keys(options).length !== 1 || Object.keys(membraneOptions).length))
        throw new TypeError('crestInputs cannot be mixed with other scoped overrides');
      const crestInputs = options.crestInputs === undefined ? undefined
        : copyCrestInputs(options.crestInputs, pose.crest.rings);
      if (options.headControls !== undefined) {
        if (!options.headControls || typeof options.headControls !== 'object' || Array.isArray(options.headControls))
          throw new TypeError('headControls must be a controls object');
        if (!headFrame) throw new TypeError('Head controls require the procedural head pose family');
        if (options.jawControls || options.legControls || options.wingControls || options.fingerControls || Object.keys(membraneOptions).length)
          throw new TypeError('headControls cannot be mixed with other scoped overrides');
        for (const key of Object.keys(options.headControls))
          if (!['headPitch', 'headYaw', 'headRoll'].includes(key))
            throw new TypeError(`Unsupported scoped head control: ${key}`);
      }
      if (options.jawControls !== undefined) {
        if (!options.jawControls || typeof options.jawControls !== 'object' || Array.isArray(options.jawControls))
          throw new TypeError('jawControls must be a controls object');
        if (!pose.oral) throw new TypeError('Jaw controls require the procedural oral articulation family');
        if (options.legControls || options.wingControls || options.fingerControls || Object.keys(membraneOptions).length)
          throw new TypeError('jawControls cannot be mixed with other scoped overrides');
        for (const key of Object.keys(options.jawControls))
          if (key !== 'jaw') throw new TypeError(`Unsupported scoped jaw control: ${key}`);
      }
      if (options.legControls !== undefined) {
        if (!options.legControls || typeof options.legControls !== 'object' || Array.isArray(options.legControls))
          throw new TypeError('legControls must be a controls object');
        if (options.wingControls || options.fingerControls || Object.keys(membraneOptions).length)
          throw new TypeError('legControls cannot be mixed with other scoped overrides');
        if (pose.legSupportApplied)
          throw new TypeError('Leg controls require inactive support fitting; captured fitted joints remain evaluable');
        for (const key of Object.keys(options.legControls))
          if (!['frontLegTuck', 'hindLegTuck', 'frontLegReach'].includes(key))
            throw new TypeError(`Unsupported scoped leg control: ${key}`);
      }
      const legPose = spinePose ?? (options.legControls ? pose.rigEvaluation(options.legControls) : null);
      if (options.wingControls !== undefined && (!options.wingControls ||
        typeof options.wingControls !== 'object' || Array.isArray(options.wingControls)))
        throw new TypeError('wingControls must be a controls object');
      if (options.wingControls && (options.fingerControls || Object.keys(membraneOptions).length))
        throw new TypeError('wingControls cannot be mixed with independent finger or membrane overrides');
      for (const key of Object.keys(options.wingControls ?? {})) {
        if (!['flapPhase', 'flapAmp', 'flapOffset', 'wingFold', 'wingSpread', 'wingAsym',
          'wingDihedral', 'wingLift', 'wingSweep', 'wingTwist'].includes(key))
          throw new TypeError(`Unsupported scoped wing control: ${key}`);
      }
      const controls = { ...pose.controls, ...options.wingControls, ...options.spineControls };
      const defaultPose = spinePose ?? pose.rigEvaluation();
      const rigPose = spinePose ?? pose.rigEvaluation(options.wingControls ?? options.fingerControls);
      const bodyPose = spinePose ?? defaultPose;
      const basePose = options.fingerControls ? defaultPose : rigPose;
      const targets = options.wingControls || spinePose ? rigPose.wings.map(wing => {
        const fan = {}, arm = {};
        const folded = writeFanOptions(fan, wing, controls, wingNormal(wing), new THREE.Vector3());
        writeArmOptions(arm, wing, fan, folded);
        return [Membrane.captureTarget(wing.ribPoints, fan), Membrane.captureTarget(wing.armRibs, arm)];
      }) : null;
      const jawValue = options.jawControls ? pose.rigEvaluation(options.jawControls).jaw : pose.controls.jaw;
      const neckHead = spinePose?.head ?? (options.headControls ? pose.rigEvaluation(options.headControls).head : headFrame?.inputs ?? bodyPose.head);
      const headMatrix = headFrame ? evaluateHeadMatrix({ ...headFrame, parentMatrix: worldFor(headFrame.parentFrame) }, neckHead) : null;
      const oralGeometries = pose.oral?.evaluate(jawAngle(jawValue));
      const worldTriangles = new Float64Array(triangleCount * 9), v = new THREE.Vector3();
      let at = 0;
      for (const record of records) {
        const claw = record.claw ? evaluateClaw(record.claw, record.claw.kind === 'foot'
          ? legPose?.legs[record.claw.leg] ?? record.claw.inputs : basePose.wings[record.claw.side], worldFor(record.claw.parentFrame)) : null;
        const jaw = record.jaw ? evaluateJaw(record.jaw, jawValue, headMatrix ?? record.jaw.parentMatrix) : null;
        const headGeometry = record.head?.geometry?.clone();
        if (headGeometry) headGeometry.name = record.name;
        const geometry = record.crest ? record.crest(spinePose ?? crestInputs) : record.body ? record.body(bodyPose.body, neckHead) : jaw?.geometry ?? (record.oral ? oralGeometries[record.oral] : null) ?? headGeometry ?? claw?.geometry ?? (record.tube
          ? record.tube.kind === 'leg'
            ? evaluateLegTube(record.tube, legPose?.legs[record.tube.leg].joints ?? record.tube.joints)
            : record.tube.kind === 'toe'
              ? evaluateToeTube(record.tube, legPose?.legs[record.tube.leg] ?? record.tube.inputs)
            : evaluateWingTube(record.tube,
            (record.tube.kind === 'finger' ? rigPose : basePose).wings[record.tube.side], controls)
          : record.evaluate?.(membraneOptions[record.name],
            targets?.[record.membrane.side][record.membrane.arm ? 1 : 0]));
        const position = geometry?.attributes.position ?? record.position;
        const index = geometry ? geometry.index : record.index;
        const matrix = jaw?.matrix ?? (record.head
          ? record.head.localMatrix.clone().premultiply(headMatrix) : claw?.matrix ?? worldFor(record.frame));
        for (let i = 0; i < (index?.count ?? position.count); i++) {
          v.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(matrix);
          worldTriangles[at++] = v.x; worldTriangles[at++] = v.y; worldTriangles[at++] = v.z;
        }
        geometry?.dispose();
      }
      return { worldTriangles, metadata };
    } });
  }

  /** Own support release history; evaluate on supplied rig joints, flight and root. */
  captureSupportEvaluation() {
    const history = { _supportBlend: this._supportBlend, _supportArrivalRevision: this._supportArrivalRevision };
    const write = Dragon.prototype._supportPose;
    return Object.freeze({ evaluate(j, dt, context, captured = null) {
      if (!Number.isFinite(dt) || dt < 0)
        throw new TypeError('Support evaluation requires a finite nonnegative dt');
      if (!context?.flight || !context?.group?.isObject3D || !Array.isArray(j?.legs))
        throw new TypeError('Support evaluation requires explicit rig joints, flight and root');
      const next = { ...history, flight: context.flight, group: context.group };
      write.call(next, j, dt, captured);
      return { _supportBlend: next._supportBlend, _supportArrivalRevision: next._supportArrivalRevision };
    } });
  }

  _supportPose(j, dt, captured = null) {
    const f = this.flight;
    const height = f.collision?.contactHeight ? (x, z) => f._groundAt(x, z) : null;
    // Arrival breaks pose continuity; ordinary takeoff keeps its smooth release.
    if (this._supportArrivalRevision !== f.arrivalRevision) {
      this._supportBlend = 0;
      this._supportArrivalRevision = f.arrivalRevision;
    }
    if (!height) return;
    this._supportBlend = (this._supportBlend ?? 0) +
      ((f.perched ? 1 : 0) - (this._supportBlend ?? 0)) * (1 - Math.exp(-8 * dt));
    if (this._supportBlend < 1e-5) return;
    if (captured) captured.legSupportApplied = true;
    // Load the forelimb sockets down the chest wall. In the airborne rig the
    // tucked shoulder sits high inside the torso; retaining that socket while
    // standing makes the short forelimb unable to clear the keel at full reach.
    for (const leg of j.legs.slice(0, 2)) {
      for (const joint of leg.joints) joint.y -= 0.12 * this._supportBlend;
    }
    this.group.updateMatrixWorld(true);
    const world = new THREE.Vector3(), inverse = this.group.matrixWorld.clone().invert();
    let settling = 0;
    if (f.perched) {
      // Forelimbs set the maximum standing height; hind knees flex to share
      // the load. Include the real chest pivot, not a guessed root offset.
      let support = Infinity;
      for (const leg of j.legs.slice(0, 2)) {
        const [hip, knee, ankle, paw] = leg.joints;
        world.copy(hip).applyMatrix4(this.group.matrixWorld);
        const ground = height(world.x, world.z);
        const reach = (hip.distanceTo(knee) + knee.distanceTo(ankle)) * 0.99 + ankle.distanceTo(paw);
        support = Math.min(support, ground + 0.03 + reach - (world.y - f.position.y));
      }
      if (Number.isFinite(support)) {
        const dy = (support - f.position.y) * (1 - Math.exp(-4.5 * dt));
        const before = f.position.clone();
        f.position.y += dy;
        // Loaded limbs own standing height. protectObject checks the resulting
        // rendered body instead of imposing the airborne root-sphere proxy.
        this.group.position.add(f.position.clone().sub(before));
        f.state.altitude = f.position.y;
        settling = Math.max(0, f.position.y - support);
        this.group.updateMatrixWorld(true);
        inverse.copy(this.group.matrixWorld).invert();
      }
    }
    for (const leg of j.legs) {
      const [hip, knee, ankle, paw] = leg.joints;
      const upper = hip.distanceTo(knee), lower = knee.distanceTo(ankle);
      const foot = ankle.distanceTo(paw);
      const target = hip.clone();
      world.copy(target).applyMatrix4(this.group.matrixWorld);
      const ground = height(world.x, world.z);
      if (!Number.isFinite(ground)) continue;
      // Fit the loaded stance before lowering the root into it. Otherwise a
      // fully extended hindlimb becomes a collider strut that prevents the
      // shorter forelimbs ever reaching the ground.
      world.y = ground + 0.03 + settling;
      target.copy(world).applyMatrix4(inverse);
      const end = target.clone().add(new THREE.Vector3(0, foot, 0));
      const axis = end.clone().sub(hip);
      const distance = clamp(axis.length(), Math.abs(upper - lower) + 1e-4, upper + lower - 1e-4);
      axis.normalize();
      end.copy(hip).addScaledVector(axis, distance);
      target.copy(end).add(new THREE.Vector3(0, -foot, 0));
      const along = (upper * upper - lower * lower + distance * distance) / (2 * distance);
      const bend = knee.clone().sub(hip);
      bend.addScaledVector(axis, -bend.dot(axis));
      if (bend.lengthSq() < 1e-8) bend.set(0, 0, 1);
      bend.normalize();
      const joint = hip.clone().addScaledVector(axis, along)
        .addScaledVector(bend, Math.sqrt(Math.max(0, upper * upper - along * along)));
      knee.lerp(joint, this._supportBlend);
      ankle.lerp(end, this._supportBlend);
      paw.lerp(target, this._supportBlend);
      for (const claw of leg.claws) {
        claw.pos.copy(paw);
        claw.quat.slerp(new THREE.Quaternion(), this._supportBlend);
      }
    }
  }

  _applyPose(dt, captureEvaluation = false) {
    this._poseEvaluation = null;
    const captured = captureEvaluation ? { membranes: new Map(), tubes: new Map(), claws: new Map(), legSupportApplied: false,
      rigEvaluation: this.rig.captureEvaluation(this.flight.controls, this.flight.t), time: this.flight.t, dt,
      controls: Object.freeze({ ...this.flight.controls }) } : null;
    const state = this.flight.state ?? { position: this.flight.position, quaternion: this.flight.quaternion, speed: this.flight.speed };
    const j = this.rig.pose(this.flight.controls, this.flight.t);

    // ---------------------------------------------------------- transform
    writeRootPose(this.group, state, this._chestOffset, _posePivot);
    this._supportPose(j, dt, captured);

    // ---------------------------------------------------------- body tube
    const R = this.rig.rings;
    const B_R = this.bodyRings;
    const fine = this.rig.fine;
    const tailRingsTube = fine ? this.rig.TAIL_N * 2 : this.rig.TAIL_N;
    const bodyTubeOpts = this._bodyTubeOpts ??= {
      ...this._tubeProf,
      ramp: (i) => (i <= tailRingsTube ? TAIL_RAMP : BODY_RAMP),
      top: C(PAL.dragon.top),
      side: C(PAL.dragon.back),
      belly: C(PAL.dragon.belly),
    };
    const neckBlendRings = fine ? 8 : 4;
    if (captured) captured.body = { geometry: this.bodyTube.geometry,
      evaluate: captureBodyEvaluation(this.bodyTube, bodyTubeOpts, fine, this._neckPort, neckBlendRings) };
    writeBodyTube(this.bodyTube, j.body, fine, this._bodyPath, bodyTubeOpts);
    writeNeckStitching(this.bodyTube.geometry, j.head, this._neckPort, B_R, this.bodyTube.sides, neckBlendRings,
      this._neckPoint, this._neckNormal);

    // ---------------------------------------------------------- dorsal blades
    if (captured) captured.crest = { geometry: this.spikes.geometry, rings: R,
      evaluate: captureCrestEvaluation(this.spikes, j, this._prof.radiiY, this._spikeCol, this._spikeTip) };
    writeCrest(this.spikes, j, this._prof.radiiY, this._spikeCol, this._spikeTip, {
      bases: this._spikeBases, dirs: this._spikeDirs, across: this._spikeAcross,
      heights: this._spikeH, widths: this._spikeW, tangent: _tmpTang });

    // ---------------------------------------------------------- head
    if (captured && this.headAssetStatus === 'procedural') captured.headInputs = {
      pos: j.head.pos.clone(), quat: j.head.quat.clone() };
    writeHeadPose(this.headGroup, j.head);
    if (captured && this.headAssetStatus === 'procedural') captured.oral = {
      evaluate: captureOralEvaluation(this._oralWriter),
      names: new Map([[this._oralWriter.mouth, 'mouth'], [this._oralWriter.commissures, 'commissures']]) };
    writeJawPose(this.jawPivot, j.jaw);
    this._updateOralCavity?.(this.jawPivot.rotation.x);

    // ---------------------------------------------------------- wings
    const c = this.flight.controls;
    const boneTop = this._boneTop ??= C(PAL.dragon.boneLit);
    const boneSide = this._boneSide ??= C(PAL.dragon.bone);
    const boneDark = this._boneDark ??= C(PAL.dragon.boneDark);
    for (let s = 0; s < 2; s++) {
      const w = this.wings[s];
      const jw = j.wings[s];
      const nrm = this._wingNormal(jw);
      if (fine) {
        const leadPts = leadingPath(jw, true, nrm, _leadCtrl7, _leadPts24);
        const leadR = this._leadProfile24;
        writeLeadingStripe(_leadStripe24, c.flapPhase, true);
        const leadOpts = this._leadOpts24 ??= {
          radii: leadR,
          radiiY: this._leadRY24 ??= leadR.map((r, k) => r * THREE.MathUtils.lerp(0.38, 0.82, smoothstep(2, 9, k))),
          top: boneTop, side: boneSide, belly: boneDark,
          ramp: k => this._leadRootRamp24[k],
          stripe: _leadStripe24,
        };
        this._leadRootRamp24 ??= leadR.map((_, k) => {
          const t = smoothstep(2, 9, k);
          return [[1, C(PAL.dragon.top).lerp(boneTop, t)],
            [0, C(PAL.dragon.flank).lerp(boneSide, t)],
            [-1, C(PAL.dragon.flank).lerp(boneDark, t)]];
        });
        w.lead.set(leadPts, leadOpts);
      } else {
        const leadPts = leadingPath(jw, false, nrm, _leadCtrl6, _leadPts9);
        const leadR = this._leadProfile9;
        writeLeadingStripe(_leadStripe9, c.flapPhase, false);
        const leadOpts = this._leadOpts9 ??= {
          radii: leadR,
          radiiY: this._leadRY9 ??= leadR.map((r) => r * 0.82),
          top: boneTop, side: boneSide, belly: boneDark,
          stripe: _leadStripe9,
        };
        w.lead.set(leadPts, leadOpts);
      }
      if (captured) captured.tubes.set(w.lead.geometry, captureTube(w.lead,
        fine ? this._leadOpts24 : this._leadOpts9, { side: s, kind: 'leading', fine }));

      const fingerOpts = fine
        ? (this._fingerOptsFine ??= {
            radii: _FINGER_RR_FINE, radiiY: _FINGER_RRY_FINE,
            top: boneTop, side: boneSide, belly: boneDark,
            stripe: _FINGER_STRIPE_FINE,
          })
        : (this._fingerOptsCoarse ??= {
            radii: _FINGER_RR_COARSE, radiiY: _FINGER_RRY_COARSE,
            top: boneTop, side: boneSide, belly: boneDark,
            stripe: _FINGER_STRIPE_COARSE,
          });
      for (let f = 0; f < 4; f++) {
        const pts = fingerPath(jw, f, fine, nrm, _fingerCtrl4, fine ? _fingerPts11 : _fingerPts5);
        w.fingers[f].set(pts, fingerOpts);
        if (captured) {
          const tube = w.fingers[f];
          captured.tubes.set(tube.geometry, captureTube(tube, fingerOpts,
            { side: s, kind: 'finger', finger: f, fine }));
        }
      }

      // membrane
      const o = this._memOpts;
      const folded = writeFanOptions(o, jw, c, nrm, this._down);
      if (captured) captured.membranes.set(w.mem.geometry, {
        evaluate: w.mem.captureEvaluation(jw.ribPoints, o, dt), side: s, arm: false });
      w.mem.update(jw.ribPoints, o, dt);

      const oa = this._memArmOpts ??= {
        scallop: 0, lagLambda: 42, sag: 0.22, ripple: 0.13, isArm: true,
        cNear: C(PAL.dragon.membrane), cFar: C(PAL.dragon.membraneDeep),
        cEdge: C(PAL.dragon.membraneEdge), cDeep: C(PAL.dragon.membraneRoot),
        cVein: C(PAL.dragon.membraneVein),
        lagFrac: null,
      };
      writeArmOptions(oa, jw, o, folded);
      if (captured) {
        const evaluate = w.memArm.captureEvaluation(jw.armRibs, oa, dt);
        const { totalCols, spans } = w.memArm;
        captured.membranes.set(w.memArm.geometry, { side: s, arm: true, evaluate: (overrides, target) => {
          const geometry = evaluate(overrides, target);
          retractArmRoot(geometry, totalCols, spans);
          return geometry;
        } });
      }
      // The root retraction below always recomputes normals on this geometry;
      // skip the update's copy so the arm pays one normal pass per pose, not two.
      w.memArm.update(jw.armRibs, oa, dt, false);
      // The innermost arm-sheet edge used to project beyond the torso as a
      // pale point below the humerus. Retract that existing edge into the
      // flank, leaving the distal arm and wrist/fan boundary untouched.
      retractArmRoot(w.memArm.geometry, w.memArm.totalCols, w.memArm.spans);

      // the seam tendon, riding in the sheet on the shared wrist -> hip edge
      if (w.tendon) {
        const seam = tendonPath(jw, nrm, _tendonPts13);
        const tendonOpts = this._tendonOpts ??= {
          radii: _TENDON_RR,
          radiiY: _TENDON_RRY,
          top: boneTop, side: boneSide, belly: boneDark,
          stripe: _TENDON_STRIPE,
        };
        w.tendon.set(seam, tendonOpts);
        if (captured) captured.tubes.set(w.tendon.geometry,
          captureTube(w.tendon, tendonOpts, { side: s, kind: 'tendon', fine }));
      }

      writeWingClaw(w.claw, jw, fine);
      if (captured) captured.claws.set(w.claw, { side: s, fine, finger: null });
      for (let f = 0; f < 4; f++) {
        const tc = w.tipClaws[f];
        writeWingClaw(tc, jw, fine, f);
        if (captured) captured.claws.set(tc, { side: s, fine, finger: f });
      }
    }

    // ---------------------------------------------------------- legs
    const legFlankHi = this._legFlankHi ??= C(PAL.dragon.flankHi);
    const legFlank = this._legFlank ??= C(PAL.dragon.flank);
    if (captured) captured.legInputs = j.legs.map(captureLegInputs);
    for (let i = 0; i < 4; i++) {
      const leg = this.legs[i];
      const jl = j.legs[i];
      if (fine) {
        const pts = legPath(jl.joints, i, true, _legCtrl6, _legPts18);
        const legOpts = i < 2
          ? (this._legOptsForeFine ??= {
              radii: _LEG_RR_FORE_FINE, radiiY: _LEG_RRY_FORE_FINE,
              flatten: _LEG_FLATTEN_FINE,
              top: legFlankHi, side: legFlank, belly: legFlank,
              stripe: _LEG_STRIPE_FINE,
            })
          : (this._legOptsHindFine ??= {
              radii: _LEG_RR_HIND_FINE, radiiY: _LEG_RRY_HIND_FINE,
              flatten: _LEG_FLATTEN_FINE,
              top: legFlankHi, side: legFlank, belly: legFlank,
              stripe: _LEG_STRIPE_FINE,
            });
        leg.tube.set(pts, legOpts);
        if (captured) captured.tubes.set(leg.tube.geometry, captureLegTube(leg.tube, legOpts, captured.legInputs[i], i, fine));
        const toeOpts = i < 2
          ? (this._toeOptsFore ??= {
              radii: _TOE_RR_FORE, radiiY: _TOE_RRY_FORE,
              top: legFlankHi, side: legFlank, belly: legFlank,
              stripe: _TOE_STRIPE,
            })
          : (this._toeOptsHind ??= {
              radii: _TOE_RR_HIND, radiiY: _TOE_RRY_HIND,
              top: legFlankHi, side: legFlank, belly: legFlank,
              stripe: _TOE_STRIPE,
            });
        for (let k = 0; k < 3; k++) {
          const pose = toePose(jl, i, k, _toeCtrl3);
          if (leg.toes[k]) {
            leg.toes[k].set(smoothPolyline(_toeCtrl3, 6, _toePts6), toeOpts);
            if (captured) captured.tubes.set(leg.toes[k].geometry, captureTube(leg.toes[k], toeOpts,
              { kind: 'toe', leg: i, toe: k, fine, inputs: captured.legInputs[i] }));
          }
          writeFootClaw(leg.claws[k], jl, i, k, fine, pose);
          if (captured) captured.claws.set(leg.claws[k],
            { kind: 'foot', leg: i, toe: k, fine, inputs: captured.legInputs[i] });
        }
      } else {
        const pts = legPath(jl.joints, i, false, _legCtrl6, _legPts8);
        const legOpts = i < 2
          ? (this._legOptsForeCoarse ??= {
              radii: _LEG_RR_FORE_COARSE, radiiY: _LEG_RRY_FORE_COARSE,
              top: legFlankHi, side: legFlank, belly: legFlank,
              stripe: _LEG_STRIPE_COARSE,
            })
          : (this._legOptsHindCoarse ??= {
              radii: _LEG_RR_HIND_COARSE, radiiY: _LEG_RRY_HIND_COARSE,
              top: legFlankHi, side: legFlank, belly: legFlank,
              stripe: _LEG_STRIPE_COARSE,
            });
        leg.tube.set(pts, legOpts);
        if (captured) captured.tubes.set(leg.tube.geometry, captureLegTube(leg.tube, legOpts, captured.legInputs[i], i, fine));
        for (let k = 0; k < 3; k++) {
          writeFootClaw(leg.claws[k], jl, i, k, fine);
          if (captured) captured.claws.set(leg.claws[k],
            { kind: 'foot', leg: i, toe: k, fine, inputs: captured.legInputs[i] });
        }
      }
    }
    this._poseEvaluation = captured;
  }

  /** mean up-normal of a wing, used to keep the bones on the top surface */
  _wingNormal(jw) {
    return wingNormal(jw);
  }

  get state() { return this.flight.state ?? { position: this.flight.position, quaternion: this.flight.quaternion, speed: this.flight.speed, roll: this.flight.roll, pitch: this.flight.pitch }; }
  flapBurst() { this.flight.flapBurst(); }
  newMood() { this.flight.reseed(this.flight.seed + 3.77); }
}

function wingNormal(jw) {
  const span = _wnSpan.subVectors(jw.wrist, jw.shoulder).normalize();
  const chord = _wnChord.subVectors(jw.fingers[1][3], jw.wrist).normalize();
  const n = _wnOut.crossVectors(span, chord);
  if (n.lengthSq() < 1e-8) n.set(0, 1, 0);
  n.normalize();
  if (n.y < 0) n.negate();
  return n;
}

function writeFanOptions(o, wing, c, normal, billow) {
  o.wrist = wing.wrist;
  o.hinge = wing;
  o.hingeSide = 1;
  o.billow = billow.copy(normal).multiplyScalar(-1);
  const folded = smoothstep(0.70, 0.96, c.wingFold);
  o.sag = (0.22 + 0.10 * c.flapAmp + 0.30 * c.flapAmp * Math.max(0, Math.sin(c.flapPhase + Math.PI))) * (1 - 0.97 * folded);
  o.scallop = 0.15 * (1 - 0.85 * folded);
  o.lagFrac = wing.lagFrac;
  return folded;
}

function writeArmOptions(o, wing, fan, folded) {
  o.wrist = wing.wrist;
  o.hinge = wing;
  o.hingeSide = -1;
  o.billow = fan.billow;
  o.sag = fan.sag * 0.90;
  o.ripple = 0.13 * (1 - 0.96 * folded);
  o.lagFrac = null;
}

function fingerPath(jw, finger, fine, normal, control, out) {
  control[0].copy(jw.wrist).addScaledVector(normal, 0.008);
  for (let k = 1; k < 4; k++)
    control[k].copy(jw.fingers[finger + 1][k]).addScaledVector(normal, 0.008);
  return fine ? sampleSegments(control, _FINGER_SEG_STEPS, 0.28, out)
    : resample(control, 5, out);
}

function leadingPath(wing, fine, normal, control, out) {
  const lift = (p, i) => control[i].copy(p).addScaledVector(normal, 0.008);
  if (fine) {
    const sh = lift(wing.shoulder, 1), el = lift(wing.elbow, 2);
    lift(wing.wrist, 3);
    // Start the tapered humerus inside the torso, not at a capped boss.
    const humDir = _humDir.subVectors(el, sh).normalize();
    control[0].copy(sh).addScaledVector(humDir, -0.245);
    for (let k = 1; k < 4; k++) lift(wing.fingers[0][k], k + 3);
    return sampleSegments(control, _LEAD_SEG_STEPS, 0.08, out);
  }
  lift(wing.shoulder, 0); lift(wing.elbow, 1); lift(wing.wrist, 2);
  for (let k = 1; k < 4; k++) lift(wing.fingers[0][k], k + 2);
  return resample(control, 9, out);
}

function writeLeadingStripe(stripe, phase, fine) {
  stripe.fill(0.25 + 0.3 * Math.max(0, 1 - Math.abs(phase - Math.PI)));
  if (fine) for (let k = 0; k < 7; k++) stripe[k] *= smoothstep(1, 7, k);
}

function tendonPath(wing, normal, out) {
  const seam = smoothPolyline(wing.ribPoints[BODY.MEM_RIBS - 1], 13, out);
  for (let ti = 0; ti < 13; ti++) seam[ti].addScaledVector(normal, 0.004);
  return seam;
}

function captureTube(tube, options, family) {
  // Materialize the live instance's ramp now; never retain its closure.
  const ramp = options.ramp ? Array.from({ length: tube.rings },
    (_, k) => options.ramp(k).map(([at, color]) => [at, color.clone()])) : null;
  return { ...family,
    layout: { rings: tube.rings, sides: tube.sides, name: tube.name,
      capStart: tube.capStart, capEnd: tube.capEnd },
    options: { radii: options.radii.slice(), radiiY: options.radiiY.slice(),
      top: options.top.clone(), side: options.side.clone(), belly: options.belly.clone(),
      stripe: options.stripe.slice(), flatten: options.flatten?.slice(), ramp: ramp ? k => ramp[k] : undefined },
    uv: tube.geometry.attributes.uv.clone(), index: tube.geometry.index.clone() };
}

function evaluateWingTube(captured, wing, controls) {
  const tube = new Tube(captured.layout);
  tube.geometry.setAttribute('uv', captured.uv.clone());
  tube.geometry.setIndex(captured.index.clone());
  const control = Array.from({ length: captured.kind === 'leading' ? (captured.fine ? 7 : 6) : 4 },
    () => new THREE.Vector3());
  const normal = wingNormal(wing);
  const points = captured.kind === 'finger'
    ? fingerPath(wing, captured.finger, captured.fine, normal, control, [])
    : captured.kind === 'leading' ? leadingPath(wing, captured.fine, normal, control, [])
      : tendonPath(wing, normal, []);
  const options = { ...captured.options, stripe: captured.options.stripe.slice() };
  if (captured.kind === 'leading') writeLeadingStripe(options.stripe, controls.flapPhase, captured.fine);
  tube.set(points, options);
  return tube.geometry;
}

function legPath(joints, leg, fine, control, out) {
  if (!fine) return resample(joints, 8, out);
  const [hip, knee, ankle, paw] = joints;
  // Bury the upper root inside the pectoral/pelvic wall, preserving its dome.
  if (leg < 2) {
    control[0].set(hip.x * 0.45, hip.y + 0.14, hip.z - 0.01);
    control[1].set(hip.x * 0.68, hip.y + 0.08, hip.z - 0.01);
  } else {
    control[0].set(hip.x * 0.36, hip.y + 0.24, hip.z - 0.02);
    control[1].set(hip.x * 0.76, hip.y + 0.11, hip.z - 0.01);
  }
  control[2].copy(hip); control[3].copy(knee);
  control[4].copy(ankle); control[5].copy(paw);
  return sampleSegments(control, _LEG_SEG_STEPS, 0.24, out);
}

function cavityFrame(inputs, jawAngle) {
  const { cavZ, cavRoofLift, cavFloorDrop, cavFrontPinch } = inputs;
  const ca = Math.cos(jawAngle), sa = Math.sin(jawAngle);
  const pts = [], ry = [];
  for (let idx = 0; idx < cavZ.length; idx++) {
    const z = cavZ[idx];
    const zLoc = Math.max(0, z - 0.140);
    const yTop = biteAt(z) + cavRoofLift[idx];
    const yJawTopLocal = sampleTable(JAW, zLoc, 1) - cavFloorDrop[idx];
    const yFloorWorld = JAW_PIVOT_Y + yJawTopLocal * ca - zLoc * sa;
    const yBotRaw = THREE.MathUtils.lerp(yFloorWorld, biteAt(z) + 0.004, cavFrontPinch[idx]);
    const yBot = Math.min(yBotRaw, yTop - 0.014);
    pts.push(new THREE.Vector3(0, 0.5 * (yTop + yBot), z));
    ry.push(0.5 * (yTop - yBot));
  }
  return { pts, ry };
}

function makeCavityUpdater(posAttr, inputs, state = { lastCavAngle: 0.200 }, geometry = null) {
  const { cavZ, cavRadiiX } = inputs;
  if (!posAttr || posAttr.count !== inputs.positionCount) return null;
  return (jawAngle) => {
    if (Math.abs(jawAngle - state.lastCavAngle) < 1e-4) return;
    state.lastCavAngle = jawAngle;
    const { pts, ry } = cavityFrame(inputs, jawAngle);
    const sides = inputs.sides;
    for (let i = 0; i < cavZ.length; i++) {
      const z = cavZ[i], cy = pts[i].y, rY = ry[i], rX = cavRadiiX[i];
      for (let j = 0; j < sides; j++) {
        const th = (j / sides) * Math.PI * 2;
        const idx = i * sides + j;
        posAttr.setXYZ(idx, Math.sin(th) * rX, cy + Math.cos(th) * rY, z);
      }
    }
    if (inputs.capStartAt >= 0) posAttr.setXYZ(inputs.capStartAt, 0, pts[0].y, cavZ[0]);
    if (inputs.capEndAt >= 0) posAttr.setXYZ(inputs.capEndAt, 0, pts.at(-1).y, cavZ.at(-1));
    posAttr.needsUpdate = true;
    // The display copies these bounds instead of re-walking the vertices, so
    // the writer owns keeping them current after it moves the mouth.
    if (geometry) {
      geometry.computeBoundingSphere();
      if (geometry.boundingBox) geometry.computeBoundingBox();
    }
  };
}

function writeCommissures(cheekGeo, cheekAnchors, cheekCols, angle) {
  const cheekPos = cheekGeo.attributes.position;
  const jawPoint = new THREE.Vector3(), tissuePoint = new THREE.Vector3(), tissueNormal = new THREE.Vector3();
  const ca = Math.cos(angle), sa = Math.sin(angle);
  cheekAnchors.forEach(({ upper, lower, side, u }, r) => {
    jawPoint.set(lower.x, JAW_PIVOT_Y + lower.y * ca - lower.z * sa,
      0.14 + lower.y * sa + lower.z * ca);
    for (let c = 0; c < cheekCols; c++) {
      const v = c / (cheekCols - 1);
      tissuePoint.copy(upper).lerp(jawPoint, v);
      tissuePoint.x += side * 0.002 * Math.sin(v * Math.PI) * Math.sin(u * Math.PI);
      // Round the free mouth corner back toward the hinge, without
      // extending its attachment across the cheek or covering the jaw.
      const corner = smoothstep(0.55, 1, u) * Math.sin(v * Math.PI);
      tissuePoint.z -= 0.022 * corner;
      tissuePoint.x -= side * 0.006 * corner;
      cheekPos.setXYZ(r * cheekCols + c, tissuePoint.x, tissuePoint.y, tissuePoint.z);
    }
  });
  cheekPos.needsUpdate = true;
  cheekGeo.computeVertexNormals();
  cheekAnchors.forEach(({ upperNormal, lowerNormal }, r) => {
    cheekGeo.attributes.normal.setXYZ(r * cheekCols, upperNormal.x, upperNormal.y, upperNormal.z);
    tissueNormal.set(lowerNormal.x, lowerNormal.y * ca - lowerNormal.z * sa, lowerNormal.y * sa + lowerNormal.z * ca);
    cheekGeo.attributes.normal.setXYZ(r * cheekCols + cheekCols - 1, tissueNormal.x, tissueNormal.y, tissueNormal.z);
  });
  // Same contract as the cavity: the display copies these bounds, so they
  // must be refreshed by the writer that moved the vertices.
  cheekGeo.computeBoundingSphere();
  if (cheekGeo.boundingBox) cheekGeo.computeBoundingBox();
}

function makeOralWriter(mouth, commissures, inputs, state) {
  const updateCavity = makeCavityUpdater(mouth.attributes.position, inputs.cavity, state, mouth);
  return { mouth, commissures, inputs, state, update: angle => {
    updateCavity(angle);
    writeCommissures(commissures, inputs.anchors, inputs.cheekCols, angle);
  } };
}

function copyOralInputs(source) {
  return { cavity: Object.fromEntries(Object.entries(source.cavity)
    .map(([key, value]) => [key, Array.isArray(value) ? value.slice() : value])),
    anchors: source.anchors.map(anchor => Object.fromEntries(Object.entries(anchor)
      .map(([key, value]) => [key, value.clone ? value.clone() : value]))),
    cheekCols: source.cheekCols };
}

function captureOralState(writer) {
  const inputs = copyOralInputs(writer.inputs);
  const state = { ...writer.state };
  const templates = { mouth: writer.mouth.clone(), commissures: writer.commissures.clone() };
  return () => {
    const geometries = Object.fromEntries(Object.entries(templates).map(([name, template]) => {
      const geometry = template.clone(); geometry.name = name;
      return [name, geometry];
    }));
    return makeOralWriter(geometries.mouth, geometries.commissures,
      copyOralInputs(inputs), { ...state });
  };
}

function captureOralEvaluation(writer) {
  const create = captureOralState(writer);
  return angle => {
    const next = create();
    next.update(angle);
    return { mouth: next.mouth, commissures: next.commissures };
  };
}

function jawAngle(jaw) {
  return 0.200 + Math.max(0, jaw - 0.25) * 0.72;
}

function writeJawPose(pivot, jaw) {
  pivot.rotation.x = jawAngle(jaw);
}

function writeCrest(spikes, j, radiiY, color, colorTip, work) {
  const R = j.body.length;
  const count = spikes.count;
  for (let i = 0; i < count; i++) {
    const u = 1 + (i / Math.max(1, count - 1)) * (R - 3);
    const k0 = Math.floor(u), k1 = Math.min(R - 1, k0 + 1), fr = u - k0;
    const p0 = j.body[Math.max(0, k0 - 1)], p1 = j.body[k0], p2 = j.body[k1], p3 = j.body[Math.min(R - 1, k1 + 1)];
    const b = work.bases[i];
    catmullVec3(p0, p1, p2, p3, fr, b);
    const up = work.dirs[i].copy(j.bodyUp[k0]).lerp(j.bodyUp[k1], fr).normalize();
    work.across[i].copy(j.bodySide[k0]).lerp(j.bodySide[k1], fr).normalize();
    const tang = work.tangent.copy(j.bodyTangent[k0]).lerp(j.bodyTangent[k1], fr).normalize();
    const t = u / (R - 1);
    const ry = lerpArr(radiiY, k0, k1, fr);
    b.addScaledVector(up, ry * 0.93);
    const lean = 0.62;
    up.multiplyScalar(1 - lean * 0.4).addScaledVector(tang, -lean).normalize();
    const crest = Math.exp(-Math.pow((t - 0.78) / 0.30, 2))
      + 0.62 * Math.exp(-Math.pow((t - 0.22) / 0.26, 2))
      + 0.46 * Math.exp(-Math.pow((t - 0.50) / 0.22, 2));
    const jitter = 1 + 0.14 * Math.sin(i * 2.399) + 0.07 * Math.sin(i * 5.13);
    const want = (0.026 + 0.070 * crest) * (1 - 0.30 * Math.max(0, t - 0.45)) * jitter;
    work.heights[i] = Math.min(want, ry * 1.15);
    work.widths[i] = Math.min(work.heights[i] * 1.45, 0.175);
  }
  spikes.set(work.bases, work.dirs, work.across,
    work.heights, work.widths, color, colorTip);
}

function copyCrestInputs(input, rings) {
  const vectors = ['body', 'bodyUp', 'bodySide', 'bodyTangent'];
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
    Object.keys(input).some(key => ![...vectors, 'radiiY'].includes(key)))
    throw new TypeError('crestInputs requires explicit spine positions, frames and radiiY');
  const owned = {};
  for (const key of vectors) {
    if (!Array.isArray(input[key]) || input[key].length !== rings)
      throw new TypeError('crestInputs spine topology must match the captured rig');
    owned[key] = Array.from(input[key], point => {
      if (!point || !['x', 'y', 'z'].every(axis => Number.isFinite(point[axis])))
        throw new TypeError('crestInputs requires finite spine vectors');
      return new THREE.Vector3(point.x, point.y, point.z);
    });
  }
  if (!Array.isArray(input.radiiY) || input.radiiY.length !== rings ||
    !Array.from(input.radiiY).every(Number.isFinite))
    throw new TypeError('crestInputs requires finite radiiY matching the captured rig');
  owned.radiiY = input.radiiY.slice();
  return owned;
}

function captureCrestEvaluation(spikes, j, radiiY, color, colorTip) {
  const owned = copyCrestInputs({ body: j.body, bodyUp: j.bodyUp, bodySide: j.bodySide,
    bodyTangent: j.bodyTangent, radiiY }, j.body.length);
  const template = spikes.geometry.clone(), local = spikes.local.slice();
  const count = spikes.count, sides = spikes.sidesN, rings = spikes.ringsN;
  const ownedColor = color.clone(), ownedTip = colorTip.clone();
  return inputs => {
    const source = inputs ? { ...inputs, radiiY: inputs.radiiY ?? owned.radiiY } : owned;
    const replay = new SpikeStrip(count, 'crest', { sides, rings });
    replay.geometry.dispose();
    replay.geo = replay.geometry = template.clone();
    replay.geometry.name = 'crest';
    replay.local = local.slice();
    const vectors = () => Array.from({ length: count }, () => new THREE.Vector3());
    const work = { bases: vectors(), dirs: vectors(), across: vectors(),
      heights: new Array(count), widths: new Array(count), tangent: new THREE.Vector3() };
    writeCrest(replay, source, source.radiiY, ownedColor, ownedTip, work);
    return replay.geometry;
  };
}
function writeNeckStitching(geometry, head, ports, rings, sides, blendRings,
  point = new THREE.Vector3(), normal = new THREE.Vector3()) {
  const neck = geometry.attributes;
  for (let i = rings - blendRings; i < rings; i++) {
    const blend = smoothstep(rings - blendRings - 1, rings - 1, i);
    for (let s = 0; s < sides; s++) {
      const at = i * sides + s, port = ports[s];
      const target = point.copy(port.p).applyQuaternion(head.quat).add(head.pos);
      const old = normal.fromBufferAttribute(neck.position, at).lerp(target, blend);
      neck.position.setXYZ(at, old.x, old.y, old.z);
      target.copy(port.n).applyQuaternion(head.quat);
      old.fromBufferAttribute(neck.normal, at).lerp(target, blend).normalize();
      neck.normal.setXYZ(at, old.x, old.y, old.z);
      old.fromBufferAttribute(neck.color, at).lerp(port.c, blend);
      neck.color.setXYZ(at, old.x, old.y, old.z);
    }
  }
  // The display copies a clone slot only when source versions advance, and the
  // renderer uses the same marks; every other posed writer already sets these.
  neck.position.needsUpdate = true;
  neck.normal.needsUpdate = true;
  neck.color.needsUpdate = true;
  geometry.computeBoundingSphere();
}

function writeRootPose(group, state, chestOffset, pivot = new THREE.Vector3()) {
  pivot.copy(chestOffset).applyQuaternion(state.quaternion);
  group.position.copy(state.position).sub(pivot);
  group.quaternion.copy(state.quaternion);
}

function copyRootState(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
    Object.keys(input).some(key => !['position', 'quaternion'].includes(key)) ||
    !input.position || !input.quaternion ||
    !['x', 'y', 'z'].every(key => Number.isFinite(input.position[key])) ||
    !['x', 'y', 'z', 'w'].every(key => Number.isFinite(input.quaternion[key])))
    throw new TypeError('rootState requires finite position and quaternion');
  const position = new THREE.Vector3(input.position.x, input.position.y, input.position.z);
  const quaternion = new THREE.Quaternion(input.quaternion.x, input.quaternion.y, input.quaternion.z, input.quaternion.w);
  if (Math.abs(quaternion.lengthSq() - 1) > 1e-9)
    throw new TypeError('rootState requires a unit quaternion');
  return { position, quaternion };
}

function captureTransform(node, frames) {
  if (!node) return null;
  if (frames.has(node)) return frames.get(node);
  const frame = { position: node.position.clone(), quaternion: node.quaternion.clone(), scale: node.scale.clone(),
    auto: node.matrixAutoUpdate, worldAuto: node.matrixWorldAutoUpdate,
    matrix: node.matrix.clone(), world: node.matrixWorld.clone(), parent: captureTransform(node.parent, frames) };
  frames.set(node, frame);
  return frame;
}

function evaluateTransform(frame, matrices, rootFrame = null, rootPose = null) {
  if (matrices.has(frame)) return matrices.get(frame);
  const local = frame === rootFrame && rootPose ? rootPose : frame;
  const matrix = !frame.worldAuto ? frame.world.clone()
    : frame.auto ? new THREE.Matrix4().compose(local.position, local.quaternion, frame.scale) : frame.matrix.clone();
  if (frame.worldAuto && frame.parent)
    matrix.premultiply(evaluateTransform(frame.parent, matrices, rootFrame, rootPose));
  matrices.set(frame, matrix);
  return matrix;
}
function writeBodyTube(tube, body, fine, dense, options) {
  const R = body.length, B_R = tube.rings;
  if (dense.length !== B_R) for (let i = 0; i < B_R; i++) dense[i] = new THREE.Vector3();
  let bodyPath = body;
  if (fine && B_R === (R - 1) * 2 + 1) {
    for (let k = 0; k < R; k++) {
      dense[2 * k].copy(body[k]);
      if (k < R - 1) {
        const p0 = body[Math.max(0, k - 1)];
        const p1 = body[k];
        const p2 = body[k + 1];
        const p3 = body[Math.min(R - 1, k + 2)];
        const dst = dense[2 * k + 1];
        dst.x = -0.0625 * p0.x + 0.5625 * p1.x + 0.5625 * p2.x - 0.0625 * p3.x;
        dst.y = -0.0625 * p0.y + 0.5625 * p1.y + 0.5625 * p2.y - 0.0625 * p3.y;
        dst.z = -0.0625 * p0.z + 0.5625 * p1.z + 0.5625 * p2.z - 0.0625 * p3.z;
      }
    }
    bodyPath = dense;
  }
  tube.set(bodyPath, options);
}

function captureBodyEvaluation(tube, options, fine, ports, blendRings) {
  const captured = captureTube(tube, options, { fine });
  for (const key of ['square', 'offsetY', 'keel', 'pectoral', 'spineGroove', 'girdle', 'flute'])
    if (options[key]) captured.options[key] = options[key].slice();
  const skin = tube.geometry.attributes.aSkin.clone();
  const ownedPorts = ports.map(port => ({ p: port.p.clone(), n: port.n.clone(), c: port.c.clone() }));
  return (body, head) => {
    const replay = new Tube(captured.layout);
    replay.geometry.name = 'body';
    replay.geometry.setAttribute('uv', captured.uv.clone());
    replay.geometry.setAttribute('aSkin', skin.clone());
    replay.geometry.setIndex(captured.index.clone());
    writeBodyTube(replay, body, fine, [], captured.options);
    writeNeckStitching(replay.geometry, head, ownedPorts, replay.rings, replay.sides, blendRings);
    return replay.geometry;
  };
}
function writeHeadPose(group, head) {
  group.position.copy(head.pos);
  group.quaternion.copy(head.quat);
}

function evaluateHeadMatrix(captured, head) {
  const group = new THREE.Object3D();
  group.scale.copy(captured.scale);
  writeHeadPose(group, head);
  return new THREE.Matrix4().compose(group.position, group.quaternion, group.scale)
    .premultiply(captured.parentMatrix);
}

function evaluateJaw(captured, jaw, parentMatrix = captured.parentMatrix) {
  const pivot = new THREE.Object3D();
  pivot.position.copy(captured.pivotPosition);
  pivot.rotation.copy(captured.pivotRotation);
  pivot.scale.copy(captured.pivotScale);
  writeJawPose(pivot, jaw);
  const pivotMatrix = new THREE.Matrix4().compose(pivot.position, pivot.quaternion, pivot.scale)
    .premultiply(parentMatrix);
  const matrix = captured.localMatrix.clone().premultiply(pivotMatrix);
  const geometry = captured.geometry.clone(); geometry.name = captured.name;
  return { geometry, matrix };
}
function captureLegInputs(leg) {
  return { joints: leg.joints.map(point => point.clone()),
    claws: leg.claws.map(claw => ({ pos: claw.pos.clone(), quat: claw.quat.clone() })) };
}

function captureLegTube(tube, options, inputs, index, fine) {
  return captureTube(tube, options, { kind: 'leg', leg: index, fine,
    joints: inputs.joints });
}

function evaluateLegTube(captured, joints) {
  const tube = new Tube(captured.layout);
  tube.geometry.setAttribute('uv', captured.uv.clone());
  tube.geometry.setIndex(captured.index.clone());
  const control = Array.from({ length: 6 }, () => new THREE.Vector3());
  tube.set(legPath(joints, captured.leg, captured.fine, control, []), captured.options);
  return tube.geometry;
}

function toePose(leg, index, toe, control) {
  const paw = leg.joints[3], cj = leg.claws[toe], toeScale = index < 2 ? 0.78 : 1.08;
  const splay = (toe - 1) * 0.22;
  const q = _toeQ.copy(cj.quat).multiply(frameQuat(-0.35, splay, 0, _toeSplayQ));
  const toeDir = _toeDir.set(0, 0, 1).applyQuaternion(q).normalize();
  const toeRoot = control[0].copy(paw).add(_toeOff.set((toe - 1) * 0.026 * toeScale, -0.012, -0.025));
  control[1].copy(toeRoot).lerp(cj.pos, 0.52);
  control[1].y += 0.018 * toeScale;
  const tip = control[2].copy(cj.pos).addScaledVector(toeDir, 0.022 * toeScale);
  return { tip, q };
}

function writeFootClaw(claw, leg, index, toe, fine, pose = null) {
  if (fine) {
    pose ??= toePose(leg, index, toe, _toeCtrl3);
    claw.position.copy(pose.tip);
    claw.quaternion.copy(pose.q);
  } else {
    const cj = leg.claws[toe], splay = (toe - 1) * 0.22;
    claw.position.copy(cj.pos);
    claw.quaternion.copy(cj.quat).multiply(frameQuat(-0.35, splay, 0, _toeSplayQ));
  }
  claw.scale.setScalar(index < 2 ? 0.75 : 1.1);
}

function evaluateToeTube(captured, leg) {
  const tube = new Tube(captured.layout);
  tube.geometry.setAttribute('uv', captured.uv.clone());
  tube.geometry.setIndex(captured.index.clone());
  const control = Array.from({ length: 3 }, () => new THREE.Vector3());
  toePose(leg, captured.leg, captured.toe, control);
  tube.set(smoothPolyline(control, 6, []), captured.options);
  return tube.geometry;
}

function writeWingClaw(claw, wing, fine, finger = null) {
  if (finger === null) {
    const dir = _wristDir.subVectors(wing.wrist, wing.elbow).normalize();
    const fwd = _wristFwd.subVectors(wing.fingers[0][1], wing.wrist).normalize();
    const clawDir = _wristClawDir.copy(fwd).addScaledVector(dir, 0.3).normalize();
    claw.position.copy(wing.wrist).addScaledVector(fwd, 0.05);
    claw.quaternion.copy(lookQuat(clawDir, _lookQ));
    claw.scale.setScalar(1);
  } else {
    const a = wing.fingers[finger + 1][2], b = wing.fingers[finger + 1][3];
    _clawDir.subVectors(b, a).normalize();
    _clawTang.subVectors(wing.fingers[finger][3], b);
    if (_clawTang.lengthSq() < 1e-8) _clawTang.subVectors(wing.wrist, b);
    claw.position.copy(b).addScaledVector(_clawDir, -0.018);
    claw.quaternion.copy(basisQuat(_clawDir, _clawTang, _clawQ));
    claw.scale.setScalar(fine ? 0.85 : 0.55);
  }
}

function evaluateClaw(captured, input, parentMatrix = captured.parentMatrix) {
  const transform = { position: new THREE.Vector3(), quaternion: new THREE.Quaternion(),
    scale: new THREE.Vector3() };
  if (captured.kind === 'foot') writeFootClaw(transform, input, captured.leg, captured.toe, captured.fine);
  else writeWingClaw(transform, input, captured.fine, captured.finger);
  const matrix = new THREE.Matrix4().compose(transform.position, transform.quaternion, transform.scale)
    .premultiply(parentMatrix);
  // Keep local attributes unbaked: Float32 transform baking would lose endpoint parity.
  const geometry = captured.geometry.clone();
  geometry.name = captured.name;
  return { geometry, matrix };
}

function retractArmRoot(geometry, totalCols, spans) {
  const armPos = geometry.attributes.position;
  for (let col = 0; col < totalCols; col++) {
    for (let row = 0; row < 3; row++) {
      const at = col * spans + row;
      const root = 1 - smoothstep(0, 0.14, row / (spans - 1));
      armPos.setX(at, armPos.getX(at) * (1 - 0.28 * root));
    }
  }
  armPos.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
}

/** orientation whose +Z is `z` and whose +Y is `y` projected off it */
const _bqX = new THREE.Vector3(), _bqY = new THREE.Vector3(), _bqZ = new THREE.Vector3();
const _bqM = new THREE.Matrix4();
function basisQuat(z, y, out = new THREE.Quaternion()) {
  _bqZ.copy(z).normalize();
  _bqY.copy(y).addScaledVector(_bqZ, -y.dot(_bqZ));
  if (_bqY.lengthSq() < 1e-10) _bqY.set(0, 1, 0).addScaledVector(_bqZ, -_bqZ.y);
  _bqY.normalize();
  _bqX.crossVectors(_bqY, _bqZ).normalize();
  _bqM.makeBasis(_bqX, _bqY, _bqZ);
  return out.setFromRotationMatrix(_bqM);
}

const _lqM = new THREE.Matrix4();
const _lqZero = new THREE.Vector3();
const _lqTarget = new THREE.Vector3();
const _lqUpX = new THREE.Vector3(1, 0, 0);
const _lqUpY = new THREE.Vector3(0, 1, 0);
const _lookQ = new THREE.Quaternion();
function lookQuat(dir, out = new THREE.Quaternion()) {
  const up = Math.abs(dir.y) > 0.9 ? _lqUpX : _lqUpY;
  _lqTarget.copy(dir).multiplyScalar(-1);
  _lqM.lookAt(_lqZero, _lqTarget, up);
  return out.setFromRotationMatrix(_lqM);
}

function lerpArr(a, i0, i1, t) { return a[i0] + (a[i1] - a[i0]) * t; }

const _tmpTang = new THREE.Vector3();
const _posePivot = new THREE.Vector3();
const _humDir = new THREE.Vector3();
const _wristDir = new THREE.Vector3();
const _wristFwd = new THREE.Vector3();
const _wristClawDir = new THREE.Vector3();
const _wnSpan = new THREE.Vector3();
const _wnChord = new THREE.Vector3();
const _wnOut = new THREE.Vector3();
const _toeQ = new THREE.Quaternion();
const _toeSplayQ = new THREE.Quaternion();
const _toeDir = new THREE.Vector3();
const _toeOff = new THREE.Vector3();

const _leadCtrl7 = Array.from({ length: 7 }, () => new THREE.Vector3());
const _leadCtrl6 = Array.from({ length: 6 }, () => new THREE.Vector3());
const _LEAD_SEG_STEPS = [2, 7, 6, 3, 3, 2];
const _leadPts24 = Array.from({ length: 24 }, () => new THREE.Vector3());
const _leadPts9 = Array.from({ length: 9 }, () => new THREE.Vector3());
const _leadStripe24 = new Array(24).fill(0.25);
const _leadStripe9 = new Array(9).fill(0.25);

const _FINGER_RR_FINE = [0.040, 0.044, 0.042, 0.040, 0.044, 0.038, 0.034, 0.032, 0.034, 0.024, 0.015];
const _FINGER_RRY_FINE = _FINGER_RR_FINE.map((r) => r * 0.85);
const _FINGER_STRIPE_FINE = new Array(_FINGER_RR_FINE.length).fill(0.2);
const _FINGER_RR_COARSE = [0.038, 0.045, 0.036, 0.028, 0.019];
const _FINGER_RRY_COARSE = _FINGER_RR_COARSE.map((r) => r * 0.85);
const _FINGER_STRIPE_COARSE = new Array(_FINGER_RR_COARSE.length).fill(0.2);
const _fingerCtrl4 = Array.from({ length: 4 }, () => new THREE.Vector3());
const _FINGER_SEG_STEPS = [4, 4, 2];
const _fingerPts11 = Array.from({ length: 11 }, () => new THREE.Vector3());
const _fingerPts5 = Array.from({ length: 5 }, () => new THREE.Vector3());

const _tendonPts13 = Array.from({ length: 13 }, () => new THREE.Vector3());
const _TENDON_RR = [0.032, 0.029, 0.026, 0.024, 0.021, 0.019, 0.017, 0.015, 0.013, 0.011, 0.010, 0.008, 0.007];
const _TENDON_RRY = [0.025, 0.023, 0.021, 0.019, 0.017, 0.015, 0.014, 0.012, 0.010, 0.009, 0.008, 0.007, 0.006];
const _TENDON_STRIPE = new Array(13).fill(0.25);

const _legCtrl6 = Array.from({ length: 6 }, () => new THREE.Vector3());
const _LEG_SEG_STEPS = [1, 2, 5, 5, 4];
const _legPts18 = Array.from({ length: 18 }, () => new THREE.Vector3());
const _legPts8 = Array.from({ length: 8 }, () => new THREE.Vector3());
const _LEG_RR_FORE_FINE = [0.045, 0.095, 0.140, 0.168, 0.162, 0.148, 0.132, 0.118, 0.112, 0.104, 0.094, 0.084, 0.074, 0.068, 0.064, 0.068, 0.064, 0.052];
const _LEG_RRY_FORE_FINE = _LEG_RR_FORE_FINE.map((r, k) => r * (k < 6 ? 1.08 : (k > 14 ? 0.74 : 1.0)));
const _LEG_RR_HIND_FINE = [0.095, 0.210, 0.272, 0.298, 0.286, 0.258, 0.222, 0.188, 0.168, 0.156, 0.140, 0.122, 0.106, 0.094, 0.090, 0.098, 0.092, 0.070];
const _LEG_RRY_HIND_FINE = _LEG_RR_HIND_FINE.map((r, k) => r * (k < 6 ? 1.08 : (k > 14 ? 0.74 : 1.0)));
const _LEG_FLATTEN_FINE = _LEG_RR_FORE_FINE.map((_, k) => (k > 13 ? 0.35 : 0.0));
const _LEG_STRIPE_FINE = [0.04, 0.08, 0.12, 0.16, 0.15, 0.13, 0.11, 0.09, 0.08, 0.06, 0.05, 0.04, 0.03, 0.02, 0.02, 0.01, 0.0, 0.0];

const _LEG_RR_FORE_COARSE = [0.168, 0.150, 0.118, 0.090, 0.074, 0.066, 0.060, 0.052];
const _LEG_RRY_FORE_COARSE = _LEG_RR_FORE_COARSE.map((r, k) => r * (k < 2 ? 1.06 : 1));
const _LEG_RR_HIND_COARSE = [0.300, 0.268, 0.176, 0.116, 0.094, 0.088, 0.080, 0.070];
const _LEG_RRY_HIND_COARSE = _LEG_RR_HIND_COARSE.map((r, k) => r * (k < 2 ? 1.06 : 1));
const _LEG_STRIPE_COARSE = [0.10, 0.16, 0.14, 0.10, 0.06, 0.03, 0.0, 0.0];

const _TOE_BASE_RR = [0.038, 0.035, 0.032, 0.030, 0.026, 0.019];
const _TOE_RR_FORE = _TOE_BASE_RR.map((r) => r * 0.78);
const _TOE_RRY_FORE = _TOE_RR_FORE.map((r) => r * 0.82);
const _TOE_RR_HIND = _TOE_BASE_RR.map((r) => r * 1.08);
const _TOE_RRY_HIND = _TOE_RR_HIND.map((r) => r * 0.82);
const _TOE_STRIPE = [0.04, 0.06, 0.05, 0.04, 0.02, 0.0];
const _toeCtrl3 = Array.from({ length: 3 }, () => new THREE.Vector3());
const _toePts6 = Array.from({ length: 6 }, () => new THREE.Vector3());

function catmullVec3(p0, p1, p2, p3, t, out = new THREE.Vector3()) {
  const t2 = t * t, t3 = t2 * t;
  const b0 = 0.5 * (-t3 + 2 * t2 - t);
  const b1 = 0.5 * (3 * t3 - 5 * t2 + 2);
  const b2 = 0.5 * (-3 * t3 + 4 * t2 + t);
  const b3 = 0.5 * (t3 - t2);
  return out.set(
    b0 * p0.x + b1 * p1.x + b2 * p2.x + b3 * p3.x,
    b0 * p0.y + b1 * p1.y + b2 * p2.y + b3 * p3.y,
    b0 * p0.z + b1 * p1.z + b2 * p2.z + b3 * p3.z,
  );
}

function smoothPolyline(pts, count, out = null) {
  const n = pts.length;
  if (n < 2) return pts.map((p) => p.clone());
  const dst = out ?? new Array(count);
  for (let i = 0; i < count; i++) {
    const u = (i / Math.max(1, count - 1)) * (n - 1);
    const k = Math.min(n - 2, Math.floor(u));
    const t = u - k;
    const p0 = pts[Math.max(0, k - 1)];
    const p1 = pts[k];
    const p2 = pts[k + 1];
    const p3 = pts[Math.min(n - 1, k + 2)];
    catmullVec3(p0, p1, p2, p3, t, out ? (dst[i] ??= new THREE.Vector3()) : (dst[i] = new THREE.Vector3()));
  }
  if (out) dst.length = count;
  return dst;
}

const _ssDirs = [];
const _ssTangs = [];

/**
 * Chord-scaled Hermite spline sampler across explicit per-segment step counts.
 * Scaling each endpoint tangent by the local chord length guarantees zero
 * Catmull-Rom overshoot even when a short root-fairing segment meets a long bone.
 */
function sampleSegments(pts, segSteps, tension = 0.28, out = null) {
  const n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    (_ssDirs[i] ??= new THREE.Vector3()).subVectors(pts[i + 1], pts[i]).normalize();
  }
  for (let i = 0; i < n; i++) {
    const tang = (_ssTangs[i] ??= new THREE.Vector3());
    if (i === 0) tang.copy(_ssDirs[0]);
    else if (i === n - 1) tang.copy(_ssDirs[n - 2]);
    else tang.addVectors(_ssDirs[i - 1], _ssDirs[i]).normalize();
  }
  const dst = out ?? [];
  let idx = 0;
  if (out) {
    (dst[idx++] ??= new THREE.Vector3()).copy(pts[0]);
  } else {
    dst[idx++] = pts[0].clone();
  }
  for (let s = 0; s < n - 1; s++) {
    const p0 = pts[s], p1 = pts[s + 1];
    const len = p0.distanceTo(p1) * tension;
    const m0x = _ssTangs[s].x * len, m0y = _ssTangs[s].y * len, m0z = _ssTangs[s].z * len;
    const m1x = _ssTangs[s + 1].x * len, m1y = _ssTangs[s + 1].y * len, m1z = _ssTangs[s + 1].z * len;
    const steps = segSteps[s] ?? 1;
    for (let k = 1; k <= steps; k++) {
      const t = k / steps;
      const t2 = t * t, t3 = t2 * t;
      const h00 = 2 * t3 - 3 * t2 + 1;
      const h10 = t3 - 2 * t2 + t;
      const h01 = -2 * t3 + 3 * t2;
      const h11 = t3 - t2;
      const vx = h00 * p0.x + h10 * m0x + h01 * p1.x + h11 * m1x;
      const vy = h00 * p0.y + h10 * m0y + h01 * p1.y + h11 * m1y;
      const vz = h00 * p0.z + h10 * m0z + h01 * p1.z + h11 * m1z;
      if (out) {
        (dst[idx++] ??= new THREE.Vector3()).set(vx, vy, vz);
      } else {
        dst[idx++] = new THREE.Vector3(vx, vy, vz);
      }
    }
  }
  if (out) dst.length = idx;
  return dst;
}

/*
 * Half-width profile down the spine, tail tip -> head base. A denser spec than
 * the rig's ring count on purpose: it is resampled onto whatever the rig uses,
 * so near and far LODs share one silhouette. Reading it as fractions: the first
 * ~43% is tail, the next ~21% torso, the rest neck. The two things that make the
 * silhouette read as the reference are the deep barrel chest at the shoulders
 * and the hard pinch at the neck waist right behind it.
 */
const BODY_R = [
  // a whip, not a cone: the painting's tail leaves the rump at about half the
  // body's depth and thins almost to nothing. At 0.30 at the root it read as a
  // fifth limb.
  // A whip that keeps its mass: the old taper was linear, so the middle of the
  // tail was a third of the rump and the animal's longest part read as a
  // frayed cord. The painting holds most of the thickness for the first half
  // and only then runs out to a point.
  // Thicker through the middle: measured against the torso's depth, the
  // painting's tail holds about 55% of it for the first half-length and only
  // then runs out. This table topped out at 40% a third of the way back, so
  // the animal's longest part read as a wire with a fin on the end.
  0.030, 0.072, 0.112, 0.146, 0.176, 0.203, 0.226, 0.246, 0.262, 0.276, 0.290, 0.302,
  0.345, 0.392, 0.418, 0.414, 0.376, 0.310,
  // the neck holds its mass. A 0.17 tube on a 0.30 head read as a stalk: the
  // painting's neck is nearly as deep as the cheek and only pinches right at
  // the skull.
  0.268, 0.242, 0.226, 0.216, 0.210, 0.206, 0.188, 0.160, 0.132,
];
const BODY_RY = BODY_R.map((r, i) => {
  const t = i / (BODY_R.length - 1);
  // A deep keel through the chest and a slim waist behind it — but not *too*
  // deep: at 1.36 the chest was 1.22 across against a 1.47 torso, a 1.2:1
  // barrel, where the painting measures 1.64:1 long-to-deep. The animal read
  // as a fat sausage rather than as a lean flying one.
  // A deep barrel through the chest. At 0.28 the torso was a tube with a
  // slight bulge: against the painting's animal — which is *compact*, a chest
  // as deep as its head is long, with the wings dwarfing it — the model read as
  // long-bodied even with matching head and wing measurements.
  // 0.46: measured vertically — the one direction a yawed view doesn't lie
  // about — the painting's chest is 1.96 head-depths deep and the model's was
  // 1.75. Chest depth is the whole reason the reference's animal reads as
  // compact and heavy next to its own wings.
  const keel = 1.0 + 0.46 * Math.exp(-Math.pow((t - 0.545) / 0.135, 2));
  const tuck = 1.0 - 0.20 * Math.exp(-Math.pow((t - 0.30) / 0.16, 2));
  // the neck is taller than it is wide, like a bird's
  const tall = 1.0 + 0.14 * smoothstep(0.60, 0.78, t);
  return r * keel * tuck * tall;
});
const BODY_FL = BODY_R.map((r, i) => {
  const t = i / (BODY_R.length - 1);
  return (0.30 + 0.55 * Math.exp(-Math.pow((t - 0.56) / 0.20, 2))) *
    (1 - smoothstep(0.88, 1, t));
});
// A round tube from above is a sausage. The painting's back is a broad, almost
// slab-sided shell over the ribs, so the torso's section goes slightly
// superelliptical and fades out at the tail and the neck.
const BODY_SQ = BODY_R.map((r, i) => {
  const t = i / (BODY_R.length - 1);
  // ...and the neck is squarer again. The painting's neck is not a tube: it is
  // a tall blade with a broad flat roof down the nape and a visible edge where
  // that roof breaks onto the sides. A round section cannot show that edge
  // whatever the shading does.
  return 0.30 * Math.exp(-Math.pow((t - 0.55) / 0.17, 2))
    + 0.26 * smoothstep(0.70, 0.93, t);
});
// dark banding across the back — strongest over the torso and rump
const BODY_ST = BODY_R.map((r, i) => {
  const t = i / (BODY_R.length - 1);
  const band = Math.pow(Math.max(0, Math.sin(t * Math.PI * 2 * 5.0 + 0.6)), 2.4);
  return band * (0.16 + 0.84 * smoothstep(0.06, 0.42, t)) * (1 - 0.45 * smoothstep(0.72, 0.95, t));
});

/**
 * Colour around the body's section, as [cos(theta), colour] stops descending
 * from the spine to the belly. The painting's hide is not a two-tone: taupe
 * over the back and the upper flank, orange starting at the widest point and
 * peaking on the lower flank, cream only on the belly itself.
 */
const BODY_RAMP = [
  [1.00, C(PAL.dragon.top)],
  // The taupe runs to 52 degrees down the flank (c 0.62). At 0.30 it was a cap
  // on the top fifth and anything looking slightly down at the animal saw
  // orange all the way over the spine — the painting's top *third* is grey
  // brown, and that third is the single strongest read of the hide's design.
  [0.62, C(PAL.dragon.back)],
  // the orange starts just above the widest point, so it is a band on the
  // lower flank and not the animal's base colour
  [0.16, C(PAL.dragon.flank)],
  // the orange is a *band*, and a narrow one: in the painting it runs from just
  // under the widest point to about a fifth of the way down the flank, and the
  // pale belly is the bottom two fifths of the section. Held out to −0.30 the
  // orange covered the whole lower flank and the strongest value break on the
  // animal only showed from almost underneath.
  [-0.24, C(PAL.dragon.flankHi)],
  // reach the pale before the very bottom: at -0.62 the mix only completed at
  // -1.0, so the middle of the underside was still two thirds orange
  // -0.55: the orange is a *narrow band* in the painting, running from just
  // under the widest point to about a third of the way down the flank, and the
  // chest between the forelegs is already sand. Holding the orange out to -0.5
  // and only reaching the pale at -0.75 put the whole throat, chest and belly
  // in the orange half of the ramp from every camera below the animal.
  [-0.46, C(PAL.dragon.belly)],
  // The cream runs from the widest point down. It used to start at -0.62, which
  // on a flattened, keeled section is a narrow strip along the very bottom: the
  // whole underside read orange from every angle a player actually gets, and
  // the painting's pale belly — the strongest value break on the animal — was
  // never visible at all.
  [-1.00, C(PAL.dragon.belly)],
];

/**
 * The tail's own circumferential ramp.
 *
 * The torso's pale belly is broad on purpose — it is the strongest value break
 * on the animal — but the tail is a slim tube, so the same band covers most of
 * its visible surface. Seen from dead astern, which is where the chase camera
 * lives, the raised tail showed its concave underside and read as one big cream
 * crescent with a dark line along the outside of it. The orange is carried much
 * further round here (it still owns the whole flank at -0.30) and the pale is
 * confined to the last third of the section.
 */
const TAIL_RAMP = [
  [1.00, C(PAL.dragon.top)],
  [0.60, C(PAL.dragon.back)],
  [0.10, C(PAL.dragon.flank)],
  [-0.30, C(PAL.dragon.flankHi)],
  [-0.58, C(PAL.dragon.tailBelly)],
  [-1.00, C(PAL.dragon.tailBelly)],
];

// ------------------------------------------------------------------ entry
const _lodFrustum = new THREE.Frustum();
const _lodViewProjection = new THREE.Matrix4();
const _lodSphere = new THREE.Sphere();

export function createDragon({ scene, sunDir, quality = 'high', count = quality === 'low' ? 2 : 5, ground = null, collision = null, start = null, heading = 0.35, headGlb = null } = {}) {
  setMembraneSun(sunDir);
  const flock = [];

  const main = new Dragon({
    lod: 'near',
    behaviour: 'wander',
    seed: 2.1,
    start: start ?? new THREE.Vector3(-40, 52, -120),
    heading,
    ground,
    collision,
    headGlb,
  });
  scene.add(main.group);
  flock.push({ d: main, main: true });

  const coast = count;
  for (let i = 0; i < coast; i++) {
    const a = (i / coast) * Math.PI * 2 + 0.7;
    const r = 880 + (i % 3) * 220;
    const d = new Dragon({
      lod: 'far',
      behaviour: 'circle',
      seed: 10 + i * 3.3,
      scale: 0.85 + (i % 4) * 0.12,
      start: new THREE.Vector3(Math.cos(a) * r, 165 + i * 18, Math.sin(a) * r),
      heading: a + 1.2,
      circle: {
        radius: r,
        center: new THREE.Vector3(0, 165 + i * 16, 0),
      },
      ground,
      collision,
    });
    d.group.scale.setScalar(0.55 + (i % 3) * 0.12);
    // One conservative local sphere per background animal. The wing stroke
    // changes the exact silhouette, so 25% padding keeps the whole animal
    // visible whenever any of it could enter the frustum. The near hero is
    // never culled: it is the subject and owns the display/collision path.
    d.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(d.group, true);
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const boundCenter = d.group.worldToLocal(sphere.center.clone());
    const boundRadius = sphere.radius / d.group.scale.x * 1.25 + 0.5;
    scene.add(d.group);
    flock.push({ d, main: false, boundCenter, boundRadius });
  }

  let t = 0, pending = 0, pendingInput = null, fixedBusy = false;
  return {
    get group() { return main._displayGroup ?? main.group; },
    instance: main,
    get state() { return main._displayState ?? main.state; },
    flapBurst: () => main.flapBurst(),
    newMood: () => main.newMood(),
    update(dt) {
      if (fixedBusy || pending || main._advancingFixed) throw new Error('Finish isolated fixed advancement before ordinary update');
      t += dt;
      for (const f of flock) f.d.update(dt);
    },
    /** Cull whole off-screen background animals, then hide their subpixel claws up close. */
    updateDetail(camera) {
      if (!camera) return;
      camera.updateMatrixWorld();
      _lodViewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      _lodFrustum.setFromProjectionMatrix(_lodViewProjection);
      const cp = camera.position;
      for (const f of flock) {
        if (f.main) continue;
        const g = f.d.group, p = g.position, s = g.scale.x;
        _lodSphere.center.copy(f.boundCenter).applyQuaternion(g.quaternion).multiplyScalar(s).add(p);
        _lodSphere.radius = f.boundRadius * s;
        g.visible = _lodFrustum.intersectsSphere(_lodSphere);
        const dx = p.x - cp.x, dy = p.y - cp.y, dz = p.z - cp.z;
        const d2 = dx * dx + dy * dy + dz * dz;
        const limit = f.detailClose ? 220 : 180;
        const close = d2 < limit * limit;
        if (close !== f.detailClose) {
          f.detailClose = close;
          f.d.setMicroDetail(close);
        }
        const headLimit = f.headDetailClose ? 560 : 500;
        const headClose = d2 < headLimit * headLimit;
        if (headClose !== f.headDetailClose) {
          f.headDetailClose = headClose;
          f.d.setHeadMicroDetail(headClose);
        }
      }
    },
    /**
     * Explicit isolated caller, not the gameplay clock: count must be zero.
     * Input is latched at each 1/120 step START, including a retained fraction.
     * Supply current intent every call; never reuse flight.input as a live alias.
     * pending is retained here; unadvanced is returned only on a committed stop
     * and is NOT queued. Exceptions do not roll back or permit blind retries.
     * No world/flock clock, held timer, render or continuous-safety guarantee.
     */
    advanceFixed(elapsed, options = {}) {
      if (fixedBusy || main._advancingFixed) throw new Error('Finish isolated fixed advancement before reentry');
      fixedBusy = true;
      try {
        const { input } = options, step = 1 / 120;
        if (flock.length !== 1) throw new Error('Fixed caller requires count: 0');
        if (!Number.isFinite(elapsed) || elapsed < 0 || elapsed > 1 / 20)
          throw new RangeError('Elapsed duration must be between zero and 1/20');
        if (!input || typeof input !== 'object' || Array.isArray(input))
          throw new TypeError('Explicit current flight input required');
        const command = Object.freeze({ turn: input.turn, pitch: input.pitch,
          sprint: input.sprint, manual: input.manual, ...(input.held === undefined ? {} : { held: input.held }) });
        main.advanceFixed(0, { input: command }); // Validate before changing retained time.
        const total = pending + elapsed, endpoints = [];
        const count = Math.floor((total + step * 1e-12) / step);
        let stopped = false;
        if (count) {
          const previous = pending ? pendingInput : command;
          pending = 0; pendingInput = null;
          for (let i = 0; i < count; i++) {
            const result = main.advanceFixed(step, { input: i === 0 ? previous : command });
            endpoints.push(...result.endpoints);
            if (result.stopped) { stopped = true; break; }
          }
        }
        const advanced = endpoints.length * step;
        const remainder = Math.max(0, total - advanced);
        if (!stopped) {
          if (!pending) pendingInput = command;
          pending = remainder < step * 1e-12 ? 0 : remainder;
          if (!pending) pendingInput = null;
        }
        return Object.freeze({ step, advanced, pending, unadvanced: stopped ? remainder : 0,
          stopped, endpoints: Object.freeze(endpoints), continuousCertified: false });
      } finally {
        fixedBusy = false;
      }
    },
    setSunDir(v) {},
  };
}
