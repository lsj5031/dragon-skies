import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL } from '../palette.js';
import { BODY, HEAD_SCALE, DragonRig } from './anatomy.js';
import { FlightController } from './flight.js';
import { Tube, Membrane, SpikeStrip, makeCone } from './parts.js';
import { resample, clamp, smoothstep, frameQuat, mulberry } from './util.js';

const C = (h) => new THREE.Color(h);

/** world-space direction *toward* the sun, shared by every membrane material */
const _sunUniform = { value: new THREE.Vector3(0.3, 0.8, 0.4).normalize() };

// Screen-space height gradient projected onto the actual surface tangent plane.
// Unlike adding vec3(dFdx(h),dFdy(h),0), this is stable on either side of a limb.
const HIDE_NORMAL = `
  vec3 dpdx = dFdx(-vViewPosition), dpdy = dFdy(-vViewPosition);
  vec3 r1 = cross(dpdy, normal), r2 = cross(normal, dpdx);
  float det = dot(dpdx, r1);
  normal = normalize(abs(det) * normal - sign(det) *
    (dFdx(hideHeight) * r1 + dFdy(hideHeight) * r2));
`;

/** keeps the membrane's transmitted-light term pointing at the real sun */
export function setMembraneSun(dir) {
  if (dir) _sunUniform.value.copy(dir).normalize();
}

const MAT = {
  /**
   * Hide. Vertex colours carry the big tonal design (dark back, pale belly,
   * banding); a small injected shader adds the surface — a staggered diamond
   * scale lattice over the whole animal and segmented scutes down the belly.
   */
  skin: () => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, metalness: 0.0 });
    m.customProgramCacheKey = () => 'dragon-skin-v3';
    m.onBeforeCompile = (shader) => {
      shader.vertexShader = 'attribute vec3 aSkin;\nvarying vec2 vBodyUv;\nvarying vec3 vSkin;\nvarying vec3 vSkinPos;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n  vBodyUv = uv;\n  vSkin = aSkin;\n  vSkinPos = position;'
      );
      shader.fragmentShader = 'float hideHeight = 0.0;\nvarying vec2 vBodyUv;\nvarying vec3 vSkin;\nvarying vec3 vSkinPos;\n' + shader.fragmentShader.replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        {
          // Hide detail is driven off object-space position, not uv: uv is
          // stretched by every frame's skin write (and differs per limb), so
          // uv-space scales crawl and moire as the animal moves.
          vec3 sp = vSkinPos;
          // exact surface coordinates: metres along the tube, turns around it
          float arc = vSkin.x;
          float turn = vSkin.y * 6.2831853;
          // the section's own half-width, so a plate keeps roughly one aspect
          // from the ribs down to the tail tip instead of turning into strips
          // 7 per radian around, and rows spaced so a plate stays roughly
          // square on the section. Measured off the painting a hide plate is
          // about 1/14 of the torso's thickness — roughly 0.06 units — which on
          // a 0.22 section is 44 around and 16 rows per unit.
          float rowLen = clamp(7.0 / max(vSkin.z, 0.030), 5.0, 60.0);

          // ---- osteoderms: a staggered brick lattice wrapped round the body.
          // The painting's hide is *plates in rows* with a dark seam between
          // every one, and at chase distance that is most of what says "scaled"
          // — the old version drew soft circumferential bands at 7.5% contrast,
          // which vanished into the lighting completely.
          float rowAngle = turn;
          // 12.5 rows per unit rather than 8.4: measured on the painting there
          // are about twenty rows of plates down a torso, and at 8.4 the model
          // carried twelve — big square tiles laid over the ribs, which is what
          // gave the close-up that quilted look.
          // ...and the cells are *elongated along the body*: the painting's
          // hide is long rectangular scutes in rows, with the seams running
          // lengthwise, so the cross-density has to be the low one. At 12.5
          // along against 4 around it was the other way about and the hide read
          // as a grid of small squares.
          // Twice the density it had. Measured off the painting, a hide plate
          // is about 0.04 of the animal's nose-to-tail length; at 6.6 per unit
          // each cell was 0.15 units on a 6-unit animal and the belly read as a
          // quilted cushion of pillows rather than as scutes.
          // Only a slight wobble: at 0.35 of a cell the rows wandered so far
          // that a one-pixel seam smeared away and the hide read as vertical
          // corrugation instead of as horizontal rows.
          float along = arc * rowLen + sin(rowAngle * 3.4) * 0.12;
          float around = rowAngle * 7.0 + mod(floor(along), 2.0) * 0.5;
          vec2 sc = floor(vec2(along, around));
          vec2 sf = vec2(fract(along), fract(around)) - 0.5;
          // Plates, not pebbles: a cell measured with a plain radius reads as a
          // dome, and a whole hide of them as cobblestones. Half way between a
          // circle and a square gives straight-ish seams and a flat top.
          vec2 q = abs(sf) * vec2(1.0, 0.92);
          float sd = mix(length(q), max(q.x, q.y), 0.62);
          // fade the lattice out once a plate is thinner than a pixel: at
          // cinematic distance a 7-per-metre pattern otherwise shimmers
          // max(), not sum: the two derivatives peak on different parts of the
          // section (the belly stretches one, the limb tips the other) and
          // adding them faded the whole lattice out at the new density.
          float rowAA = smoothstep(0.42, 0.92, max(fwidth(along), fwidth(around)));
          // A seam is an *engraved line*, not a pooled shadow: the old profile
          // ramped over 8% of the cell and lifted the middle, so every plate
          // got a groove and a dome. The painting's seams are a hard dark line
          // two pixels wide with the plate flat either side of it.
          // The two seams are not equal. The painting's hide is *rows* of plates
          // running round the body, and the division between two plates in the
          // same row is barely drawn — the ring seams are what you read. Equal
          // strength both ways gives a woven mesh instead.
          // |sf| runs 0 at the middle of a plate to 0.5 at its edge, so the
          // seam has to be the *outer* few percent of that range. The previous
          // thresholds (0.34..0.48 of |sf|*2) were already saturated by a third
          // of the way out: every plate was half dark, and the hide read as a
          // corrugated tube rather than as plates with engraved seams.
          float seamRow = smoothstep(0.435, 0.50, abs(sf.x)) * (1.0 - rowAA);
          float seamCol = smoothstep(0.455, 0.50, abs(sf.y)) * (1.0 - rowAA);
          // a shallow crown filling the plate, so a row has some body to it
          float crown = (1.0 - smoothstep(0.06, 0.46, sd)) * (1.0 - rowAA);
          float joinFade = 1.0 - smoothstep(0.94, 0.995, vBodyUv.x);
          seamRow *= joinFade; seamCol *= joinFade; crown *= joinFade;
          hideHeight = crown * 0.0012;
          diffuseColor.rgb *= 1.0 - clamp(seamRow * 0.34 + seamCol * 0.15, 0.0, 0.42);
          diffuseColor.rgb *= 1.0 + crown * 0.030;
          // every plate a slightly different tone: a regular lattice without
          // this reads as woven cloth however good its falloff is
          float sh = fract(sin(dot(sc, vec2(127.1, 311.7))) * 43758.5453);
          diffuseColor.rgb *= mix(1.0, 0.975 + sh * 0.05, 1.0 - rowAA);

          // ---- scutes: bigger plates down the pale underside
          float belly = 1.0 - smoothstep(0.10, 0.26, abs(vBodyUv.y - 0.5));
          float plate = smoothstep(0.60, 0.40, abs(fract(arc * 17.0 + turn * 0.5) - 0.5));
          plate = mix(0.5, plate, 1.0 - rowAA * 0.7);
          diffuseColor.rgb *= mix(1.0, 0.90 + 0.10 * plate, belly * 0.70);

          // ---- dark dorsolateral banding. The reference's hide is striped
          // across the back and clean over the belly, so the bands are masked
          // by how dorsal the surface is rather than applied all the way round.
          float dorsal = smoothstep(0.15, 0.44, abs(vBodyUv.y - 0.5));
          // The neck keeps its bands. They used to be faded out over the whole
          // neck (the far end matched the smooth skull), but the painting's
          // neck is the *most* strongly ringed part of the animal — dark
          // collars right up to the jaw. Only the last few centimetres under
          // the occiput are clean.
          float neckEnd = smoothstep(0.94, 0.995, vBodyUv.x);
          dorsal *= 1.0 - neckEnd;
          // on the neck the collars wrap further down the sides than the back
          // stripes do, which is what makes them read as rings
          float neckNow = smoothstep(0.56, 0.80, vBodyUv.x) * (1.0 - neckEnd);
          float wrap = mix(dorsal, 0.86, neckNow);
          float band = pow(max(0.0, sin(arc * 15.5 + 1.6)), 1.5);
          diffuseColor.rgb *= 1.0 - band * wrap * (0.20 + 0.10 * neckNow);
          // a slower band rides under the fine ones; this is the stripe that
          // survives at chase-camera distance, where the 15.5 band is sub-pixel
          float broad = pow(max(0.0, sin(arc * 4.7 + 1.1)), 1.35);
          diffuseColor.rgb *= 1.0 - broad * wrap * (0.08 + 0.05 * neckNow);

          // ---- broad toning so the hide is never mechanically even
          float blotch = sin(arc * 19.0 + turn * 2.0) * sin(sp.y * 17.0 - arc * 7.0);
          diffuseColor.rgb *= 1.0 + blotch * 0.045;
        }`
      ).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + HIDE_NORMAL);
    };
    return m;
  },
  /**
   * Head hide. Same light response as the body, different surface: the body's
   * broad dorsal bands look like a pumpkin wrapped round a skull, so the head
   * gets its own fine lattice of rounded plates instead, faded by distance.
   */
  skinHead: () => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.70, metalness: 0.0 });
    m.customProgramCacheKey = () => 'dragon-head-skin-v1';
    m.onBeforeCompile = (shader) => {
      shader.vertexShader = 'varying vec3 vHeadPos;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n  vHeadPos = position;'
      );
      shader.fragmentShader = 'float hideHeight = 0.0;\nvarying vec3 vHeadPos;\n' + shader.fragmentShader.replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
        {
          vec3 hp = vHeadPos;
          // staggered brick lattice: one rounded plate per cell, dark seam
          // Warped, staggered rows of rounded plates. A straight grid reads as
          // woven cloth no matter how fine it is; the warp, the per-plate tint
          // and the rounded falloff are what make it read as hide.
          // fade the lattice out at the back of the skull: the neck behind it
          // is smooth, and a hard texture change there draws a line at the join
          float back = 1.0 - smoothstep(-0.13, 0.02, hp.z);
          float wob = sin(hp.z * 17.0 + hp.y * 8.0) * 0.30 + sin(hp.y * 27.0) * 0.18;
          float sx = hp.z * 54.0 + wob;
          float sy = (hp.y * 0.95 + hp.x * 0.5) * 62.0 + mod(floor(sx), 2.0) * 0.5 + wob * 0.8;
          vec2 cell = floor(vec2(sx, sy));
          vec2 f = vec2(fract(sx), fract(sy)) - 0.5;
          float d = length(f * vec2(1.0, 1.12));
          float aa = fwidth(sx) + fwidth(sy);
          float fade = clamp(aa * 1.4 - 0.15, 0.0, 1.0);
          float seam = smoothstep(0.36, 0.50, d);
          seam = mix(seam, 0.0, fade) * (1.0 - back);
          diffuseColor.rgb *= 1.0 - seam * 0.14;
          float dome = (1.0 - smoothstep(0.0, 0.46, d)) * 0.045;
          hideHeight = dome * (1.0 - fade) * (1.0 - back) * 0.018;
          diffuseColor.rgb *= 1.0 + dome * (1.0 - fade) * (1.0 - back);
          // every plate a slightly different tone — the single biggest tell
          // between a scale pattern and wallpaper
          float h = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
          diffuseColor.rgb *= mix(1.0, 0.93 + h * 0.14, 1.0 - back);

          // mottling so the plates never read as wallpaper
          float bl = sin(hp.z * 9.0 + hp.y * 13.0) * sin(hp.x * 17.0 - hp.z * 6.0);
          diffuseColor.rgb *= 1.0 + bl * 0.05;
        }`
      ).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + HIDE_NORMAL);
    };
    return m;
  },
  membrane: () => {
    const m = new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.74, metalness: 0.0,
      side: THREE.DoubleSide,
      // thin hide: light bleeds through. The sheet is the palest thing on the
      // animal in the painting (#f2efd9 in its own light) but under this scene's
      // warm key it rendered as tan leather, so it needs the lift.
      emissive: C('#fff1dc'), emissiveIntensity: 0.18,
    });
    // The *underside* is a back face, and it faces away from the sun, so from
    // below the whole wing read as a grey tarp. A real membrane glows with
    // transmitted light — and the glow is *directional*: the sheet lights up
    // when the sun is on the far side of it from the eye, and goes flat when
    // the eye and the sun are on the same side. A flat lift on the back face
    // can't do that; it's the difference between a sail and a wing.
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uSunDir = _sunUniform;
      sh.fragmentShader = 'uniform vec3 uSunDir;\n' + sh.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `#include <emissivemap_fragment>
  // Transmitted light. uSunDir points toward the sun; a negative dot with
  // the direction to the eye means the sun is behind the sheet, which is when
  // thin hide goes luminous and warm.
  {
    vec3 sunView = mat3(viewMatrix) * uSunDir;
    float trans = max(0.0, -dot(sunView, normalize(vViewPosition)));
    totalEmissiveRadiance += vec3(1.00, 0.52, 0.22) * trans * 0.22;
  }
  // a floor, so a wing rolled away from the light never reads as a black tarp.
  // 0.115 rather than 0.075: with the transmitted term carrying the direction,
  // the flat floor had gone dark enough that the underside read as tan leather,
  // and the painting's sheet is pale from both sides.
  // The front face needs a floor too, not just the back: sampled side by side
  // the rendered sheet came out at #c5a18a against the painting's #f8cda8 where
  // the sheet faces away from the key, so the largest surface on the animal was
  // a full step darker than the reference's.
  totalEmissiveRadiance += gl_FrontFacing ? vec3(0.085, 0.062, 0.040) : vec3(0.130, 0.094, 0.058);
  // Thin-hide rim. A membrane is two skins thick: where the view slides along
  // it the light has almost nothing to cross, so the sheet goes luminous at
  // grazing angles — which is where the silhouette is. A flat lit plane cannot
  // do that, and it is most of why the wing read as card.
  {
    vec3 Vv = normalize(vViewPosition);
    float fres = pow(1.0 - abs(dot(normal, Vv)), 2.5);
    totalEmissiveRadiance += vec3(0.95, 0.60, 0.33) * fres * 0.17;
  }`
      );
    };
    // without a cache key three reuses the first compiled program for every
    // material of this type, so the patch silently does nothing
    m.customProgramCacheKey = () => 'membrane-backglow';
    return m;
  },
  bone: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.05 }),
  // horns / spurs: warm keratin, not the pale plastic white it reads as under
  // this warm key light
  horn: () => new THREE.MeshStandardMaterial({ color: C(PAL.dragon.horn), roughness: 0.44, metalness: 0.02 }),
  /**
   * Dorsal blades. Almost matte on purpose: a blade is a small, highly curved
   * cone, so sharing the wing bones' semi-gloss material lit the whole surface
   * with one specular lobe and turned a dark-brown spine pure cream. Bone and
   * blade want different surfaces even though both are keratin.
   */
  crest: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0.0 }),
  // head horns carry a root-to-tip gradient in their vertex colours
  // 0.42 turned a horn with a normal on it into a bright specular shell; the
  // painting's horns are matte keratin with the light only along the ridge
  keratin: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.64, metalness: 0.02 }),
  // Eyelid plates. Painted in the hide's taupe they were a *pale* ring around a
  // bright iris, which is the opposite of a socket: the eye sat in a light
  // halo. Dark enough to be the rim of a hole, warm enough to stay skin.
  lid: () => new THREE.MeshStandardMaterial({ color: C('#4a281a'), roughness: 0.60, metalness: 0.0 }),

  // foot claws are lighter than the head horn, as in the reference
  claw: () => new THREE.MeshStandardMaterial({ color: C(PAL.dragon.claw), roughness: 0.38, metalness: 0.0 }),
  eye: () => new THREE.MeshStandardMaterial({ color: C(PAL.dragon.eye), roughness: 0.25, emissive: C('#7a5a10'), emissiveIntensity: 0.35 }),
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
let _irisTex = null;
const _clawDir = new THREE.Vector3();
const _clawTang = new THREE.Vector3();
const _clawQ = new THREE.Quaternion();
function irisTexture() {
  if (_irisTex) return _irisTex;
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
  const pw = R * 0.135, ph = R * 0.72;
  x.save();
  for (let i = 0; i < 4; i++) {
    x.fillStyle = `rgba(10,4,2,${0.22 + i * 0.24})`;
    x.beginPath();
    x.ellipse(0, 0, pw * (1 + i * 0.35), ph * (1 + i * 0.06), 0, 0, Math.PI * 2);
    x.fill();
  }
  x.restore();

  // a warm rim glow inside the pupil edge, as light comes through the iris
  x.strokeStyle = 'rgba(255,196,60,0.35)';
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
  [-0.12, 0.292, 0.176, 0.125, 0.10],   // occiput, tucked into the neck
  [-0.02, 0.340, 0.212, 0.187, 0.30],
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
  [ 0.25, 0.372, 0.250, 0.230, 0.50],   // brow shelf, the high point
  [ 0.31, 0.370, 0.242, 0.218, 0.54],   // brow ends
  // Keep a short brow/muzzle stop, but spread its drop across both sections
  // so the forehead does not end in a lifted hard plate.
  [ 0.328, 0.355, 0.217, 0.208, 0.40],
  [ 0.348, 0.338, 0.201, 0.184, 0.38],
  // Descend the roof toward the nose without lifting the bite line:
  // each top reduction is twice the half-height reduction. Jaw, tongue and
  // teeth remain registered while the side silhouette stops reading as a slab.
  // Keep the original widths, rounded box sections and blunt nose pad.
  [ 0.46, 0.322, 0.178, 0.152, 0.62],   // nasal bridge
  [ 0.53, 0.309, 0.172, 0.146, 0.60],
  [ 0.60, 0.295, 0.165, 0.141, 0.58],
  [ 0.67, 0.281, 0.158, 0.136, 0.56],
  [ 0.74, 0.268, 0.152, 0.131, 0.54],
  [ 0.80, 0.257, 0.146, 0.126, 0.52],
  // Carry the descending roof to the pad's shoulder, then turn down over a
  // short steep face with the nostril on the plate above it, not a long dome.
  [0.862, 0.247, 0.141, 0.121, 0.55],
  [0.890, 0.232, 0.118, 0.100, 0.44],   // the pad's own shoulder
  // Three shrinking rings rather than one: a single big drop to a flat end
  // section is what put a cut face on the front of the snout. The muzzle now
  // runs 0.43 of the head past the brow; read off the painting's section it is
  // 0.31, but the nose is the nearest point in that view and foreshortening is
  // exactly what made the first attempt at this a bulldog.
  // ...but the round-off still rounds. Taken all the way to a square pad the
  // front of the snout became a flat plate with a ledge under it, which read as
  // a duck's bill from the front: blunt in profile comes from the *depth*
  // holding out to 0.85, not from squaring the tip.
  [0.912, 0.198, 0.084, 0.072, 0.30],   // the pad's front face
  [0.928, 0.144, 0.036, 0.036, 0.16],   // sculpted rostral tip
].map(([z, top, h, w, boxy]) => [z, top, h, w, boxy * 0.65]);
/** the mouth line: the underside of the skull's section at z */
function biteAt(z) {
  return sampleTable(SKULL, z, 1) - sampleTable(SKULL, z, 2) * 2;
}

const JAW_PIVOT_Y = -0.115;

/**
 * Lower jaw. The top of every section is *derived from the bite line* rather
 * than tuned by hand: a hand-set column drifts out of register every time the
 * skull's height changes, and a jaw even 20 mm low shows the red mouth cavity
 * through the closed lip for the whole length of the head.
 */
const JAW = [
  // z_local  halfH  halfW  boxy
  // Deep, heavy and wide at the hinge (that mass is the cheek), then pinching
  // to a narrow chin. Width is ~0.62 of the skull's at the same station: the
  // lower jaw is tucked inside the upper lip, not a second shovel the size of
  // the head — but at 0.45 it was a blade, and an open mouth showed a red slab
  // with a knife under it instead of a mandible.
  [-0.09, 0.104, 0.126, 0.10],  // buried under the cheek
  [0.00, 0.110, 0.148, 0.18],
  [0.10, 0.106, 0.156, 0.24],
  [0.20, 0.098, 0.151, 0.26],
  [0.30, 0.088, 0.138, 0.26],
  [0.40, 0.078, 0.121, 0.24],
  [0.48, 0.068, 0.104, 0.22],
  [0.56, 0.056, 0.084, 0.20],
  [0.64, 0.042, 0.060, 0.18],
  [0.70, 0.026, 0.032, 0.14],  // stops short of the upper lip, as it should
].map(([z, h, w, sq]) => [z, biteAt(z + 0.14) + 0.018 - JAW_PIVOT_Y, h, w, sq]);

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

function buildHead(skinMat, hornMat) {
  const g = new THREE.Group();
  g.name = 'head';

  // ---- upper skull ------------------------------------------------------
  const stations = Array.from({ length: (SKULL.length - 1) * 4 + 1 }, (_, i) => {
    const a = Math.min(SKULL.length - 2, Math.floor(i / 4)), t = (i - a * 4) / 4;
    return SKULL[a].map((v, j) => THREE.MathUtils.lerp(v, SKULL[a + 1][j], t));
  });
  const rings = stations.length;
  const skull = new Tube({ rings, sides: 64, name: 'skull', capStart: true, capEnd: true });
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
      const p = skullSurf(z, j / skull.sides * Math.PI * 2).p;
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
      [0.40, 1.78], [0.33, 1.86], [0.25, 1.96], [0.17, 2.06], [0.135, 2.10],
    ], [0.012, 0.024, 0.030, 0.030, 0.024],
       [0.008, 0.014, 0.018, 0.018, 0.014],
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

  skull.geometry.computeVertexNormals();
  if (sculpt.length) {
    const sculptGeo = mergeGeometries(sculpt, false);
    for (const gg of sculpt) gg.dispose();
    const sculptMesh = new THREE.Mesh(sculptGeo, skinMat);
    sculptMesh.frustumCulled = false;
    g.add(sculptMesh);
  }

  // ---- lower jaw, hinged where the mouth line meets the skull ----------
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, JAW_PIVOT_Y, 0.140);
  const jr = JAW.length;
  const jaw = new Tube({ rings: jr, sides: 14, name: 'jaw', capStart: true, capEnd: true });
  const jpath = [], jr1 = [], jr2 = [], jsq = [];
  for (const [z, top, h, w, sq] of JAW) {
    jpath.push(new THREE.Vector3(0, top - h, z));
    jr1.push(w);
    jr2.push(h);
    jsq.push(sq);
  }
  // Only the *underside* of the jaw is pale. Painting the whole jaw in the
  // throat colour made it read as a separate object bolted to the skull; the
  // side has to carry the same rust as the cheek.
  jaw.set(jpath, {
    radii: jr1, radiiY: jr2, square: jsq,
    // The top of this tube *is* the floor of the mouth: with the jaw open it
    // was the widest, brightest surface in the head, so the open mouth read as
    // a pale slab with red only at the corners. Dark maroon here, rust on the
    // side, pale under the chin — the ramp lands the change at the lip line.
    // The mandible sits *under* the head and in its shadow, so it has to be a
    // shade darker than the cheek. Painted in the cheek's own orange it became
    // the brightest, largest thing in the face — a duck's bill.
    top: C(PAL.dragon.mouthDeep), side: C('#ac592c'), belly: C('#a97c52'),
    stripe: JAW.map((s, i) => (i < 2 ? 0.22 : 0.06)),
  });
  const jawMesh = new THREE.Mesh(jaw.geometry, skinMat);
  jawMesh.frustumCulled = false;
  jawPivot.add(jawMesh);

  // ---- chin --------------------------------------------------------------
  // Rides the *underside* of the jaw, derived from the jaw table the same way
  // the jaw's own top is derived from the bite. Hand-placed heights put it
  // 0.05 below the jaw's floor, which from the front was a pale nub floating
  // in the middle of the open mouth.
  const chin = new Tube({ rings: 3, sides: 6, name: 'chin', capStart: true, capEnd: true });
  const chinZ = [0.46, 0.57, 0.66];
  chin.set(
    chinZ.map((z) => new THREE.Vector3(
      0, sampleTable(JAW, z, 1) - 2 * sampleTable(JAW, z, 2) + 0.008, z,
    )),
    {
      radii: [0.050, 0.030, 0.010], radiiY: [0.020, 0.015, 0.006],
      top: C(PAL.dragon.back), side: C(PAL.dragon.jaw), belly: C(PAL.dragon.jaw),
      stripe: [0.1, 0.05, 0],
    }
  );
  const chinMesh = new THREE.Mesh(chin.geometry, skinMat);
  chinMesh.frustumCulled = false;
  jawPivot.add(chinMesh);

  // ---- mouth: a narrow dark palatal vault *inside* the upper skull
  // Seated at biteAt(z) + radiiY[idx] + 0.004 so its bottom floor sits strictly
  // above the upper lip margin and never hangs down into the open mouth gap.
  const cav = new Tube({ rings: 6, sides: 10, name: 'mouth', capStart: true, capEnd: true });
  const cavRadiiY = [0.036, 0.036, 0.032, 0.026, 0.018, 0.010];
  cav.set(
    [0.14, 0.25, 0.38, 0.52, 0.65, 0.77].map((z, idx) => new THREE.Vector3(0, biteAt(z) + cavRadiiY[idx] + 0.004, z)),
    {
      radii: [0.106, 0.110, 0.102, 0.088, 0.068, 0.034],
      radiiY: cavRadiiY,
      top: C(PAL.dragon.mouth), side: C('#5f2320'), belly: C('#4a1a18'),
      stripe: new Array(6).fill(0.10),
    }
  );
  const mouthMesh = new THREE.Mesh(cav.geometry, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.92,
    // BackSide, because a mouth is a *cavity*: the wedge is a closed tube and
    // rendered from outside it read as a red loaf lying between the jaws. With
    // the near wall culled you look into the far wall, which is what a mouth
    // is — and the tongue inside it becomes visible.
    side: THREE.BackSide,
    // the inside of a mouth never sees the key light; a little self-lift keeps
    // it reading as flesh in shadow instead of a hole cut out of the model.
    // A warm, strong emissive washed it to salmon — this is a dark red lift.
    emissive: C('#4a1512'), emissiveIntensity: 0.5,
  }));
  mouthMesh.frustumCulled = false;
  g.add(mouthMesh);

  // ---- tongue, riding in the lower jaw
  const tongue = new Tube({ rings: 5, sides: 8, name: 'tongue', capStart: true, capEnd: true });
  tongue.set(
    // Stations are given in skull space and mapped into the jaw's: z by the
    // pivot's 0.14, y by the 0.115 the pivot sits below the skull's origin.
    // Two omissions made this a red pipe hanging out past the chin — the z
    // was never shifted, so the tip sat at the nose, and the y shift was
    // described in the comment but missing from the code.
    // +0.025 rides on the jaw's top surface: with the mouth open the tongue
    // lies in the trough of the lower jaw, and closed it is swallowed by the
    // skull's own solid instead of hanging below the chin.
    [0.30, 0.43, 0.55, 0.66, 0.74].map((z) => new THREE.Vector3(
      0, biteAt(z) + 0.025 - JAW_PIVOT_Y, z - 0.14,
    )),
    {
      radii: [0.066, 0.064, 0.053, 0.040, 0.018],
      radiiY: [0.018, 0.020, 0.018, 0.013, 0.007],
      top: C(PAL.dragon.tongue), side: C('#a04430'), belly: C('#7c2f22'),
      stripe: new Array(5).fill(0.15),
    }
  );
  const tongueMesh = new THREE.Mesh(tongue.geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }));
  tongueMesh.frustumCulled = false;
  jawPivot.add(tongueMesh);

  // ---- teeth ------------------------------------------------------------
  // Merged into one mesh per jaw: with six dragons in the scene the old
  // one-mesh-per-tooth version was a couple of hundred draw calls on its own.
  // Fewer, bigger, and measured along the bite: a row of 13 identical needles
  // reads as a comb. Two long canines up front, then a run that shortens.
  // 0.34, not 0.30: measured off the painting a tooth is about a twelfth of
  // the mouth's length, and at 0.046 long they were a dotted line along the
  // lip — the tooth row is half of what makes the open jaw read as a mouth.
  const toothGeo = makeCone({ length: 1, radius: 0.30, sides: 6, curve: 0.10 });
  const toothMat = new THREE.MeshStandardMaterial({ color: C(PAL.dragon.tooth), roughness: 0.28 });
  const uppers = [], lowers = [];
  // Twelve and eleven, at 0.056 rather than ten and nine at 0.068: measured
  // against the painting a tooth is about a twenty-fifth of the head, and the
  // row is nearly continuous. The old count left six fat triangles a side,
  // which read as a zip.
  const N_UP = 12, N_LO = 11;
  // The profile runs nose→hinge, but tooth stations below run hinge→nose.
  // Reverse its input, not the roots: otherwise the rear corner gets the fangs.
  const fang = (t, front) => front * (0.46 + 0.54 * Math.exp(-Math.pow((t - 0.055) / 0.115, 2))) * (1 - 0.24 * t);
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < N_UP; i++) {
      const t = i / (N_UP - 1);
      // uneven spacing as well as uneven length: a metronome row of teeth is
      // what makes a jaw look like a zipper
      const z = 0.235 + t * 0.605 + Math.sin(i * 1.9) * 0.010;
      const w = sampleTable(SKULL, z, 3);
      const bite = sampleTable(SKULL, z, 1) - sampleTable(SKULL, z, 2) * 2;
      const jw = sampleTable(JAW, Math.max(0, z - 0.14), 3);
      const s = fang(1 - t, 0.064) * (0.82 + 0.18 * Math.sin(i * 2.7 + 1.1));
      const dir = new THREE.Vector3(side * -0.08, -1, 0.19);
      const archW = Math.min(w * 0.62, jw * 0.74, 0.044 + 0.062 * Math.pow(1 - t, 0.85));
      uppers.push({
        m: coneXform(new THREE.Vector3(side * archW, bite + 0.012, z), dir,
          new THREE.Vector3(0, 0, 1), s),
      });
    }
    for (let i = 0; i < N_LO; i++) {
      const t = i / (N_LO - 1);
      const z = 0.135 + t * 0.555 + Math.sin(i * 2.2 + 0.8) * 0.009;
      const w = sampleTable(JAW, z, 3);
      const bite = sampleTable(JAW, z, 1);
      const s = fang(1 - t, 0.054) * (0.80 + 0.20 * Math.sin(i * 3.1 + 0.4));
      const dir = new THREE.Vector3(side * -0.07, 1, 0.16);
      lowers.push({
        m: coneXform(new THREE.Vector3(side * w * 0.78, bite - 0.012, z), dir,
          new THREE.Vector3(0, 0, 1), s),
      });
    }
  }
  const upperMesh = new THREE.Mesh(mergeParts(toothGeo, uppers), toothMat);
  upperMesh.frustumCulled = false;
  g.add(upperMesh);
  const lowerMesh = new THREE.Mesh(mergeParts(toothGeo, lowers), toothMat);
  lowerMesh.frustumCulled = false;
  jawPivot.add(lowerMesh);

  // ---- horns ------------------------------------------------------------
  // Swept tubes, not cones. A cone is straight and dead; a horn should leave
  // the skull thick, bow backwards and thin to a needle, with growth rings
  // printed across it. Colour fades dark-at-the-root to hot at the tip via the
  // per-ring stripe value, so all of that still lands in one draw call.
  const hornParts = [];
  const sweepHorn = ({ from, to, ctrl, r0 = 0.05, rTip = 0.003, ribs = 9, ribAmp = 0.075, flare = 1.55, flat = 1, pale = false, cols = null }) => {
    const rings = 13;
    const path = [], radii = [], stripe = [];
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
    }
    const tube = new Tube({ rings, sides: 9, name: 'horn', capStart: true, capEnd: true });
    tube.set(path, {
      radii: radii.map((r) => r * flat), radiiY: radii,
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
      from: V(side * 0.152, 0.340, -0.060), to: V(side * 0.150, 0.452, -0.660),
      ctrl: V(side * 0.258, 0.500, -0.280), r0: 0.062, ribs: 11, flare: 1.70, flat: 0.84,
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
      // Out at the *outer* brow corner, not near the midline: at x 0.15 the
      // two hooks met over the crown and from above the skull carried a deep
      // dark slot down the middle of it.
      // ...and it has to stay *on* the skull. Moved out for the midline slot it
      // also ran its tip past the skull's own half-width (0.152 at z 0.42), so
      // the forward end hung in the air as a thin dark needle lying across the
      // cheek. The hook now ends inside the brow's outline.
      from: V(side * 0.208, 0.332, 0.120), to: V(side * 0.166, 0.310, 0.396),
      ctrl: V(side * 0.242, 0.366, 0.282), r0: 0.025, ribs: 8,
      flare: 1.30, flat: 0.52,
    });
  }
  // a short crest of nubs down the midline from the occiput to the brow: from
  // the chase camera (which looks straight down the back) this is most of what
  // shows of the skull, and without it the head reads as a smooth lump
  for (let i = 0; i < 3; i++) {
    const z = 0.150 - i * 0.080;
    const y = 0.408 - i * 0.014;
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
    const RAYS = 9, STEPS = 5;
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
      // even indices are the rays (full length), odd ones the web between them
      const isRay = j % 2 === 0;
      // 0.86 for the web, not 0.90: a tenth of a radius is a ripple, not a
      // scallop — but at 0.80 the notches were so deep that the fan read as a
      // gear, since each ray occupies a ninth of its width.
      const R = 0.105 * (isRay ? 1 : 0.86) * (0.90 + 0.18 * Math.sin(Math.PI * u));
      for (let i = 0; i < STEPS; i++) {
        const t = i / (STEPS - 1);
        const p = root.clone().addScaledVector(dir, R * Math.pow(t, 0.86));
        // bow the sheet off its own plane a little so it catches light like a
        // fin instead of reading as two flat triangles
        p.addScaledVector(dish, 0.018 * Math.sin(Math.PI * t) * (0.55 + 0.45 * u));
        pos.push(p.x, p.y, p.z);
        // the rays stay dark to the tip; the web only darkens at the rim, which
        // is what gives the fan its striped read from above
        const c = (isRay ? ray : warm).clone().lerp(edge, isRay ? 0.12 + 0.22 * t : 0.10 + 0.62 * t);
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
  const frillMat = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.68, metalness: 0.0, side: THREE.DoubleSide,
  });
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
  nostrilMesh.frustumCulled = false;
  g.add(nostrilMesh);
  for (const q of holes) q.dispose();
  nostrilGeo.dispose();

  // ---- eyes -------------------------------------------------------------
  // The eye is a shallow domed almond of iris (a sphere cap, not a disc, so it
  // has a highlight to catch) sitting inside a torus rim. The rim does the
  // work: a heavier upper arc hoods the top of the iris, a lighter lower one
  // closes the bottom, and between them the dark limbus in the texture reads
  // as a socket. All of the anatomy that was missing from the sticker eye.
  const iTex = irisTexture();
  // The painting's eye is a dark amber sliver deep in its socket, not a lamp:
  // at 0.35 the emissive term lifted the iris above the hide behind it and the
  // eye read as a bright yellow sticker from every angle.
  // Roughness 0.38, not 0.24: at 0.24 the sun's reflection on the cap was a
  // hard white ball a third of the iris across, sitting on the cheek like a
  // marble. The painting has a small soft catchlight.
  const irisMat = new THREE.MeshStandardMaterial({
    map: iTex, roughness: 0.38, metalness: 0.0,
    emissive: C('#3a1c05'), emissiveMap: iTex, emissiveIntensity: 0.12,
  });
  const glintMat = new THREE.MeshBasicMaterial({ color: C('#fffdf4') });

  // 0.080 of a 1.14-long head is a 15% eye, which is a cartoon — the painting's
  // is 10%, a small amber sliver in a dark socket under a heavy brow.
  const capGeo = new THREE.SphereGeometry(0.052, 30, 14, 0, Math.PI * 2, 0, 0.60);
  // squashed vertically: the painting's eye is a horizontal almond, and only
  // the middle third of its height shows any amber under the lids. A round
  // iris at this gauge reads as a cartoon googly eye however good the texture.
  capGeo.scale(1.16, 0.66, 0.80);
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
  // upper + lower lids: a heavy upper arc that reaches *over* the iris plus a
  // slender lower rim closing the socket floor so the eye sits inside a clean
  // reptilian lid frame. Built per side so the anterior tilt toward the snout
  // is symmetrical without negative-determinant scaling.
  const makeLidForSide = (side) => {
    const antTilt = -side * 0.05;
    const upper = new THREE.TorusGeometry(0.0305, 0.0096, 9, 24, Math.PI * 1.18);
    upper.rotateZ(-Math.PI * 0.09 + antTilt);
    upper.scale(1.16, 0.74, 1.15);
    upper.translate(0, 0.001, 0.027);
    const lower = new THREE.TorusGeometry(0.0298, 0.0070, 8, 20, Math.PI * 1.12);
    lower.rotateZ(-Math.PI * 1.06 + antTilt);
    lower.scale(1.15, 0.70, 1.05);
    lower.translate(0, -0.001, 0.026);
    const merged = mergeGeometries([upper, lower], false);
    upper.dispose();
    lower.dispose();
    return merged;
  };
  const glintGeo = new THREE.SphereGeometry(0.0032, 8, 6);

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
    const surf = skullSurf(0.330, 1.62);
    surf.p.x *= side;
    const dir = new THREE.Vector3(side * 0.88, 0.34, 0.30).normalize();
    // sunk a little deeper than the rim so the brow actually shades it
    const pos = surf.p.clone().addScaledVector(dir, -0.021);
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
    gl.applyMatrix4(m.clone().multiply(new THREE.Matrix4().makeTranslation(-0.007 * side, 0.006, 0.0355)));
    glints.push(gl);
  }

  const capMesh = new THREE.Mesh(mergeGeometries(caps, false), irisMat);
  capMesh.frustumCulled = false;
  g.add(capMesh);
  const lidMesh = new THREE.Mesh(mergeGeometries(lids, false), MAT.lid());
  lidMesh.frustumCulled = false;
  g.add(lidMesh);
  const glintMesh = new THREE.Mesh(mergeGeometries(glints, false), glintMat);
  glintMesh.frustumCulled = false;
  g.add(glintMesh);
  for (const q of [...caps, ...lids, ...glints]) q.dispose();
  capGeo.dispose(); glintGeo.dispose();

  // the jaw is its own pivot, so it has to be attached: it was built, animated
  // and never added, which left the head with a permanent red gap where its
  // lower jaw should have been
  g.add(jawPivot);

  return { group: g, jawPivot, skull: skull.geometry, skullSides: skull.sides,
    neckRing: stations.findIndex(s => Math.abs(s[0] + 0.02) < 1e-6) };
}

// ------------------------------------------------------------------ dragon
export class Dragon {
  constructor({ lod = 'near', behaviour = 'wander', seed = 1, scale = 1, start, heading = 0, circle, ground = null } = {}) {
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
    this.bodyTube = new Tube({ rings: this.rig.rings, sides: fine ? BODY.SIDES : 10, name: 'body' });
    this.bodyMesh = new THREE.Mesh(this.bodyTube.geometry, skinMat);
    this.bodyMesh.name = 'body';
    this.bodyMesh.frustumCulled = false;
    this.group.add(this.bodyMesh);

    // ---- dorsal blades
    const spikeCount = this.rig.rings - 2;
    this.spikes = new SpikeStrip(spikeCount, 'spikes', { sides: fine ? 6 : 4, rings: fine ? 5 : 3 });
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
    for (let s = 0; s < 2; s++) {
      const mem = new Membrane({
        ribs: BODY.MEM_RIBS, spans: this.rig.WING_SPANS, cols: BODY.MEM_COLS,
        name: `membrane${s}`,
      });
      const memMesh = new THREE.Mesh(mem.geometry, MAT.membrane());
      memMesh.name = `membrane${s}`;
      memMesh.frustumCulled = false;
      this.group.add(memMesh);

      // the plagiopatagium: the sheet between arm and flank, a separate patch
      const memArm = new Membrane({
        ribs: 2, spans: this.rig.WING_SPANS, cols: 12, name: `membraneArm${s}`,
      });
      const memArmMesh = new THREE.Mesh(memArm.geometry, MAT.membrane());
      memArmMesh.name = `membraneArm${s}`;
      memArmMesh.frustumCulled = false;
      this.group.add(memArmMesh);

      const lead = new Tube({ rings: 9, sides: 8, name: `leading${s}`, capStart: true, capEnd: true });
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
        tendon = new Tube({ rings: 7, sides: 6, name: `tendon${s}`, capStart: true, capEnd: true });
        const tendonMesh = new THREE.Mesh(tendon.geometry, boneMat);
        tendonMesh.name = `tendon${s}`;
        tendonMesh.frustumCulled = false;
        this.group.add(tendonMesh);
      }

      const fingers = [];
      for (let f = 0; f < 4; f++) {
        const t = new Tube({ rings: 5, sides: 6, name: `finger${s}-${f}`, capStart: true, capEnd: true });
        const tMesh = new THREE.Mesh(t.geometry, boneMat);
        tMesh.name = `finger${s}-${f}`;
        tMesh.frustumCulled = false;
        this.group.add(tMesh);
        fingers.push(t);
      }
      const clawGeo = makeCone({ length: 0.15, radius: 0.032, sides: 6, curve: 0.5 });
      const claw = new THREE.Mesh(clawGeo, clawMat);
      claw.name = `wingclaw${s}`;
      claw.frustumCulled = false;
      this.group.add(claw);
      // every digit ends in a hooked claw standing proud of the sheet — the
      // painting shows four of them as dark points along the margin. Smaller
      // than the wrist hook (0.095 against 0.15): measured off the painting a
      // tip claw is about a sixteenth of the wing's chord, and at the wrist
      // cone's gauge they read as four black needles fringing the margin.
      // The painting's digit tips end in dark talons that stand clear of the
      // margin — about a tenth of the hand's own length. At 0.095 (scaled 0.85)
      // they were 2.5% and vanished into the sheet at any camera distance.
      const tipClawGeo = makeCone({ length: 0.20, radius: 0.030, sides: 6, curve: 0.55 });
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
    for (let i = 0; i < 4; i++) {
      // 8 sides reads as a faceted block on a haunch this big
      const t = new Tube({ rings: 8, sides: fine ? 11 : 7, name: `leg${i}`, capStart: true, capEnd: true });
      const mesh = new THREE.Mesh(t.geometry, skinMat);
      mesh.name = `leg${i}`;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      const clawGeo = makeCone({ length: 0.17, radius: 0.035, sides: 6, curve: 0.75 });
      const claws = [];
      for (let k = 0; k < 3; k++) {
        const cl = new THREE.Mesh(clawGeo, clawMat);
        cl.name = `footclaw${i}-${k}`;
        cl.frustumCulled = false;
        this.group.add(cl);
        claws.push(cl);
      }
      this.legs.push({ tube: t, mesh, claws });
    }

    this._memOpts = {
      // 0.30, not 0.68: the scallop pulls toward the wrist, so on the margin it
      // *shortens* each digit ray. At 0.68 it ate a quarter of the ray and the
      // web between two claws read as a shark's tooth.
      // A membrane under tension leaves a tip almost tangentially and bows in
      // between, so the margin is a shallow arc, not a bite. At 0.30 the arcs
      // were nearly semicircles and the hand read as a tulip petal.
      // 0.26, not 0.13: the scallop is an *absolute* bite toward the wrist, not
      // a fraction of the panel, so 0.13 was 2% of a 6-unit half span — the
      // margin was four straight lines and the fan read as a kite. The
      // painting's webs bow in by about a tenth of the tip spacing.
      // Measured off the painting's margin: the web between two tips bows in
      // by about a seventh of the gap between them, and the digit rays stay
      // nearly straight. 0.26 was nearly a third, which turned each web into a
      // semicircular bite and the hand into a tulip petal.
      // Measured off the painting's margin the web dips in about 0.25 of the
      // gap between two tips, and the tips stand out as sharp corners. Below
      // ~0.10 the margin straightens into a chord and the fan loses the
      // scalloped silhouette that says "bat wing" before anything else does.
      scallop: 0.15, lagLambda: 42, sag: 0.46,
      cNear: C(PAL.dragon.membrane), cFar: C(PAL.dragon.membraneDeep),
      cEdge: C(PAL.dragon.membraneEdge), cDeep: C(PAL.dragon.membraneRoot),
      cVein: C(PAL.dragon.membraneVein),
    };
    this._chestOffset = new THREE.Vector3(0, 0.10, 0.92);

    // radius profile resampled once for this rig's ring count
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
    this._spikeCol = C(PAL.dragon.spike);
    this._spikeTip = C(PAL.dragon.spikeTip);
    // The arm is a tapered limb, not a beam: at 0.150 it was a 30 cm bar
    // floating over a 1.47 m torso and it read as a separate object.
    // Thicker than 0.112: at that gauge the arm vanished against a 6-unit half
    // span and the wing read as a sail hung on a wire. The painting's humerus
    // is nearly a third of the torso's depth where it leaves the shoulder.
    // A rod, not a spike. Measured off the painting the arm is about 9% of its
    // own length across at the shoulder and still 6% at the wrist; this table
    // ran 9.6% down to 1.6%, so the leading edge — the strongest line on the
    // whole wing — faded out two thirds of the way along and the outer wing
    // read as bare membrane, where the painting's is a heavy dark rod all the
    // way to the bend.
    // The wrist is a joint, not a taper: bumping the ring that lands on it puts
    // a visible boss where the four digits and the thumb meet, which is the
    // strongest landmark on the painting's wing after the arm itself.
    this._leadProfile = [0.170, 0.161, 0.156, 0.168, 0.140, 0.119, 0.101, 0.086, 0.072];
  }

  get controls() { return this.flight.controls; }

  /** re-run the rig + mesh writes at the current control values */
  repose(dt = 1 / 120) { this._applyPose(dt); }

  update(dt) {
    const state = this.flight.update(dt);
    this._applyPose(dt);
    return state;
  }

  _applyPose(dt) {
    const state = this.flight.state ?? { position: this.flight.position, quaternion: this.flight.quaternion, speed: this.flight.speed };
    const j = this.rig.pose(this.flight.controls, this.flight.t);

    // ---------------------------------------------------------- transform
    const pivot = this._chestOffset.clone().applyQuaternion(state.quaternion);
    this.group.position.copy(state.position).sub(pivot);
    this.group.quaternion.copy(state.quaternion);

    // ---------------------------------------------------------- body tube
    const R = this.rig.rings;
    // the tail gets its own ramp: see TAIL_RAMP
    const tailRings = this.rig.TAIL_N;
    this.bodyTube.set(j.body, {
      ...this._prof,
      ramp: (i) => (i <= tailRings ? TAIL_RAMP : BODY_RAMP),
      top: C(PAL.dragon.top), side: C(PAL.dragon.back), belly: C(PAL.dragon.belly),
    });
    const neck = this.bodyTube.geometry.attributes;
    for (let i = R - 4; i < R; i++) {
      const blend = smoothstep(R - 5, R - 1, i);
      for (let s = 0; s < this.bodyTube.sides; s++) {
        const at = i * this.bodyTube.sides + s, port = this._neckPort[s];
        const target = this._neckPoint.copy(port.p).applyQuaternion(j.head.quat).add(j.head.pos);
        const old = this._neckNormal.fromBufferAttribute(neck.position, at).lerp(target, blend);
        neck.position.setXYZ(at, old.x, old.y, old.z);
        target.copy(port.n).applyQuaternion(j.head.quat);
        old.fromBufferAttribute(neck.normal, at).lerp(target, blend).normalize();
        neck.normal.setXYZ(at, old.x, old.y, old.z);
        old.fromBufferAttribute(neck.color, at).lerp(port.c, blend);
        neck.color.setXYZ(at, old.x, old.y, old.z);
      }
    }
    this.bodyTube.geometry.computeBoundingSphere();

    // ---------------------------------------------------------- dorsal blades
    const count = this.spikes.count;
    for (let i = 0; i < count; i++) {
      const b = j.body[i + 1];
      const up = j.bodyUp[i + 1];
      const t = (i + 1) / (R - 1);
      const ry = this._prof.radiiY[i + 1];
      // the blades sit on the skin, not on the spine: deep enough that the base
      // is buried, shallow enough that the whole blade shows
      this._spikeBases[i].copy(b).addScaledVector(up, ry * 0.94);
      this._spikeAcross[i].copy(j.bodySide[i + 1]);
      // blades lean back along the spine, tallest over the shoulders and neck
      const lean = 0.62;
      const dir = this._spikeDirs[i].copy(up).multiplyScalar(1 - lean * 0.4);
      dir.addScaledVector(j.bodyTangent[i + 1], -lean).normalize();
      // a sawtooth: tallest over the neck and shoulders, shrinking down the tail
      // — but the painting's tail is serrated from the rump to the tip, and
      // with the ridge dying out behind the hips the tail read as a bare spike.
      // Two Gaussians left the whole *back* bare between the shoulders and the
      // rump — the widest, most sunlit part of the animal, and the one place a
      // continuous ridge is most visible. The painting's sawtooth runs unbroken
      // from the nape to the tail tip.
      const crest = Math.exp(-Math.pow((t - 0.78) / 0.30, 2))
        + 0.62 * Math.exp(-Math.pow((t - 0.22) / 0.26, 2))
        + 0.46 * Math.exp(-Math.pow((t - 0.50) / 0.22, 2));
      // a little irregularity, so the ridge is not a row of identical needles
      const jitter = 1 + 0.14 * Math.sin(i * 2.399) + 0.07 * Math.sin(i * 5.13);
      // The reference's spines are a fine sawtooth, not sails: roughly a
      // quarter of the body's own half-height. They were reading as the most
      // prominent thing on the animal, which is exactly backwards.
      // Halved again from 0.055/0.140: measured off the painting, the tail's
      // ridge teeth stand about 0.19 of the tail's own width, and 0.140 of
      // silhouette on a 0.19-radius tail was nearly 0.4 — a stegosaurus plate
      // where the reference has a serrated keel.
      const want = (0.026 + 0.070 * crest) * (1 - 0.30 * Math.max(0, t - 0.45)) * jitter;
      // never let a blade outgrow the limb it sits on — unchecked, the taper
      // down the tail turns into a row of needles on a pencil
      // 1.15 rather than 0.85: the cap is there to stop a row of needles on a
      // pencil, but it was also clipping the tail's ridge to two thirds of the
      // height the crest profile asks for — and on the painting the serrated
      // tail is one of the strongest silhouette cues.
      this._spikeH[i] = Math.min(want, ry * 1.15);
      // Flattened into a blade: thin across the ridge, broad along it. Capped
      // near the ring spacing, but wider than tall — at 0.80 of the height the
      // 25 blades sat 0.25 apart as isolated needles, where the painting's
      // ridge is a sawtooth with the teeth nearly touching.
      this._spikeW[i] = Math.min(this._spikeH[i] * 1.5, 0.19);
    }
    this.spikes.set(this._spikeBases, this._spikeDirs, this._spikeAcross,
      this._spikeH, this._spikeW, this._spikeCol, this._spikeTip);

    // ---------------------------------------------------------- head
    this.headGroup.position.copy(j.head.pos);
    this.headGroup.quaternion.copy(j.head.quat);
    // the reference holds the jaws just parted most of the time; a 30-degree
    // gape turns the whole head into a letterbox
    // The rig idles its jaw control around 0.58, so any linear map leaves the
    // mouth ajar the whole time — and a 4-degree gape is 40 mm of red mouth at
    // mid-snout. Deadband the idle away; only a roar opens the jaw.
    // the reference flies with the mouth open and the red interior showing, so
    // the idle pose gets ~10 degrees and a roar takes it past 20
    // 0.30 rad is 17 degrees at rest. The painting flies with the jaws wide
    // open — the red interior and the tooth rows are a third of what the head
    // reads as — and a 7-degree idle put the whole mouth on one dark line.
    // 0.48 rad is 27.5 degrees, which is what the painting actually holds: its
    // gape is 0.23 of the head's own length at mid-mouth. At 7 or 17 degrees
    // the whole mouth collapsed into one dark line along the lip.
    // 0.48 rad was a 28-degree gape that turned the head into a letterbox;
    // the painting holds about 20.
    // 0.20 at the idle control, opening to ~24 degrees at a full roar: the
    // painting's flying gape, measured between the lip lines, is about 25.
    this.jawPivot.rotation.x = 0.200 + Math.max(0, j.jaw - 0.25) * 0.72;

    // ---------------------------------------------------------- wings
    const c = this.flight.controls;
    for (let s = 0; s < 2; s++) {
      const w = this.wings[s];
      const jw = j.wings[s];
      // The bones ride *in* the sheet, not on top of it: a tube centred on the
      // rib line reads as a bone from above and as a dark ridge from below,
      // which is how the reference shows the structure from either side.
      const nrm = this._wingNormal(jw);
      const lift = (p) => p.clone().addScaledVector(nrm, 0.008);
      const leadPts = resample([
        lift(jw.shoulder), lift(jw.elbow), lift(jw.wrist),
        lift(jw.fingers[0][1]), lift(jw.fingers[0][2]), lift(jw.fingers[0][3]),
      ], 9);
      const leadR = this._leadProfile;
      // A bone is a round rod: lit along its ridge, dark underneath. Painting
      // all three stops the same flat rust left the whole leading edge a
      // silhouette cut-out with no volume at all.
      const boneTop = this._boneTop ??= C(PAL.dragon.boneLit);
      const boneSide = this._boneSide ??= C(PAL.dragon.bone);
      const boneDark = this._boneDark ??= C(PAL.dragon.boneDark);
      w.lead.set(leadPts, {
        radii: leadR, radiiY: this._leadR ??= leadR.map((r) => r * 0.82),
        top: boneTop, side: boneSide, belly: boneDark,
        stripe: new Array(9).fill(0.25 + 0.3 * Math.max(0, 1 - Math.abs(c.flapPhase - Math.PI))),
      });

      for (let f = 0; f < 4; f++) {
        const pts = resample([
          lift(jw.wrist), lift(jw.fingers[f + 1][1]),
          lift(jw.fingers[f + 1][2]), lift(jw.fingers[f + 1][3]),
        ], 5);
        // The arm is the heavy dark bar; the digits are *fine* rods across a
        // pale sheet. Measured on the painting a finger is about 1.3% of the
        // half span at the wrist and under 1% at the tip, where the arm is
        // 3.6% at the shoulder — a 3:1 contrast in weight. These ran 0.110 to
        // 0.040 against a 0.170 arm, i.e. two thirds of the arm's gauge, so
        // every wing read as a fan of four fat bones rather than as a sail
        // stretched on a frame.
        const rr = [0.038, 0.045, 0.036, 0.028, 0.019];
        w.fingers[f].set(pts, {
          radii: rr, radiiY: rr.map((r) => r * 0.85),
          top: this._boneTop ??= C(PAL.dragon.boneLit),
          side: this._boneSide ??= C(PAL.dragon.bone),
          belly: this._boneDark ??= C(PAL.dragon.boneDark),
          stripe: new Array(5).fill(0.2),
        });
      }

      // membrane
      const o = this._memOpts;
      o.wrist = jw.wrist;
      o.hinge = jw;
      o.hingeSide = 1;
      // a permanent bow in the sheet, deepened as the wing drives down. It acts
      // along the wing's own down-normal so the bow travels with the sheet.
      o.billow = this._down.copy(nrm).multiplyScalar(-1);
      // a light camber. At 0.34 the sheet bowed a fifth of its own chord and
      // the panel boundaries read as hard creases — folded paper, not hide.
      const folded = smoothstep(0.70, 0.96, c.wingFold);
      // Folded web widths are centimeters, not the airborne meters: keep
      // camber below that spacing so neighboring panels cannot corrugate.
      o.sag = (0.22 + 0.10 * c.flapAmp + 0.30 * c.flapAmp * Math.max(0, Math.sin(c.flapPhase + Math.PI))) * (1 - 0.97 * folded);
      o.scallop = 0.15 * (1 - 0.85 * folded);
      o.lagFrac = this.rig.j.wings[s].lagFrac;
      w.mem.update(jw.ribPoints, o, dt);

      // the arm sheet is one big panel: no scallop at all, and a paler wash
      // running back from the leading edge to the flank
      // The arm sheet and the digit fan share the wrist -> hip edge, so their
      // rim colours have to match there or the seam shows up as a tonal step
      // (one patch greyer than the other) instead of a fold.
      const oa = this._memArmOpts ??= {
        // 0.22 of bow, not 0.10: the plagiopatagium is the biggest pale panel on
        // the animal and at a tenth of a unit of sag it lit as a single flat
        // plane with one hard crease across it, which is what read as paper.
        scallop: 0, lagLambda: 42, sag: 0.22, ripple: 0.13, isArm: true,
        cNear: C(PAL.dragon.membrane), cFar: C(PAL.dragon.membraneDeep),
        cEdge: C(PAL.dragon.membraneEdge), cDeep: C(PAL.dragon.membraneRoot),
        cVein: C(PAL.dragon.membraneVein),
        lagFrac: null,
      };
      oa.wrist = jw.wrist;
      oa.hinge = jw;
      oa.hingeSide = -1;
      oa.billow = o.billow;
      oa.sag = o.sag * 0.90;
      oa.ripple = 0.13 * (1 - 0.96 * folded);
      oa.lagFrac = null;
      w.memArm.update(jw.armRibs, oa, dt);

      // the seam tendon, riding in the sheet on the shared wrist -> hip edge
      if (w.tendon) {
        const seam = resample(jw.ribPoints[BODY.MEM_RIBS - 1], 7);
        for (const p of seam) p.addScaledVector(nrm, 0.004);
        w.tendon.set(seam, {
          radii: [0.030, 0.026, 0.022, 0.018, 0.014, 0.011, 0.008],
          radiiY: [0.024, 0.021, 0.018, 0.015, 0.012, 0.009, 0.007],
          top: this._boneTop ??= C(PAL.dragon.boneLit),
          side: this._boneSide ??= C(PAL.dragon.bone),
          belly: this._boneDark ??= C(PAL.dragon.boneDark),
          stripe: new Array(7).fill(0.25),
        });
      }

      // wrist claw
      // thumb claw: points forward off the wrist, as a hook
      const dir = new THREE.Vector3().subVectors(jw.wrist, jw.elbow).normalize();
      const fwd = new THREE.Vector3().subVectors(jw.fingers[0][1], jw.wrist).normalize();
      const clawDir = fwd.clone().addScaledVector(dir, 0.3).normalize();
      w.claw.position.copy(jw.wrist).addScaledVector(fwd, 0.05);
      w.claw.quaternion.copy(lookQuat(clawDir));
      w.claw.scale.setScalar(1);

      // A small claw at the end of each free digit. It must *hook*, not spike:
      // a cone sent straight down the ray and curled about the world vertical
      // sticks out of the sheet as a black needle, while the painting's tips
      // are dark talons lying on the margin and curling toward the leading
      // edge. So the cone's own +Z runs down the ray and its curl axis (+Y) is
      // the margin tangent, which bends the tip across the web.
      for (let f = 0; f < 4; f++) {
        const a = jw.fingers[f + 1][2];
        const b = jw.fingers[f + 1][3];
        const tc = w.tipClaws[f];
        _clawDir.subVectors(b, a).normalize();
        // toward the digit ahead of this one, i.e. along the margin
        _clawTang.subVectors(jw.fingers[f][3], b);
        if (_clawTang.lengthSq() < 1e-8) _clawTang.subVectors(jw.wrist, b);
        tc.position.copy(b).addScaledVector(_clawDir, -0.018);
        tc.quaternion.copy(basisQuat(_clawDir, _clawTang, _clawQ));
        tc.scale.setScalar(this.rig.fine ? 0.85 : 0.55);
      }
    }

    // ---------------------------------------------------------- legs
    for (let i = 0; i < 4; i++) {
      const leg = this.legs[i];
      const LOD_SCALE = this.rig.fine ? 1 : 1.35;
      const jl = j.legs[i];
      const pts = resample(jl.joints, 8);
      // A limb is not a tapered stick. The reference's hind leg is a heavy
      // haunch at the hip, a sharp step in to a slim shin, then a foot with
      // some bulk of its own — so the profile bulges, necks down and swells
      // again. The front pair is the same shape at about half the mass.
      const rr = i < 2
        ? [0.168, 0.150, 0.118, 0.090, 0.074, 0.066, 0.060, 0.052]
        : [0.300, 0.268, 0.176, 0.116, 0.094, 0.088, 0.080, 0.070];
      const rrY = rr.map((r, k) => r * (k < 2 ? 1.06 : 1));
      leg.tube.set(pts, {
        radii: rr, radiiY: rrY,
        // Flat, and deliberately so. A limb that hangs down has its frames
        // rotated 90 degrees out of the body's: framesAlong falls back to +X
        // as the reference axis, so the tube's "spine" colour lands on the
        // *outer face of one leg and the inner face of the other* — one side
        // taupe, one side orange, on the same animal. A near-uniform rust with
        // the shader's scales on top is what the reference shows anyway.
        top: C(PAL.dragon.flankHi), side: C(PAL.dragon.flank), belly: C(PAL.dragon.flank),
        stripe: [0.10, 0.16, 0.14, 0.10, 0.06, 0.03, 0.0, 0.0],
      });
      for (let k = 0; k < 3; k++) {
        const cj = jl.claws[k];
        const splay = (k - 1) * 0.22;
        leg.claws[k].position.copy(cj.pos);
        leg.claws[k].quaternion.copy(cj.quat).multiply(frameQuat(-0.35, splay, 0));
        leg.claws[k].scale.setScalar(i < 2 ? 0.75 : 1.1);
      }
    }
  }

  /** mean up-normal of a wing, used to keep the bones on the top surface */
  _wingNormal(jw) {
    const span = new THREE.Vector3().subVectors(jw.wrist, jw.shoulder).normalize();
    const chord = new THREE.Vector3().subVectors(jw.fingers[1][3], jw.wrist).normalize();
    const n = new THREE.Vector3().crossVectors(span, chord);
    if (n.lengthSq() < 1e-8) n.set(0, 1, 0);
    n.normalize();
    if (n.y < 0) n.negate();
    return n;
  }

  get state() { return this.flight.state ?? { position: this.flight.position, quaternion: this.flight.quaternion, speed: this.flight.speed, roll: this.flight.roll, pitch: this.flight.pitch }; }
  flapBurst() { this.flight.flapBurst(); }
  newMood() { this.flight.reseed(this.flight.seed + 3.77); }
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

function lookQuat(dir) {
  const q = new THREE.Quaternion();
  const m = new THREE.Matrix4();
  const up = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  m.lookAt(new THREE.Vector3(), dir.clone().multiplyScalar(-1), up);
  return q.setFromRotationMatrix(m);
}

function lerpArr(a, i0, i1, t) { return a[i0] + (a[i1] - a[i0]) * t; }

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
export function createDragon({ scene, sunDir, quality = 'high', count = quality === 'low' ? 2 : 5, ground = null, start = null, heading = 0.35 } = {}) {
  setMembraneSun(sunDir);
  const flock = [];

  const main = new Dragon({
    lod: 'near',
    behaviour: 'wander',
    seed: 2.1,
    start: start ?? new THREE.Vector3(-40, 52, -120),
    heading,
    ground,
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
    });
    d.group.scale.setScalar(0.55 + (i % 3) * 0.12);
    scene.add(d.group);
    flock.push({ d, main: false });
  }

  let t = 0;
  return {
    group: main.group,
    instance: main,
    get state() { return main.state; },
    flapBurst: () => main.flapBurst(),
    newMood: () => main.newMood(),
    update(dt) {
      t += dt;
      for (const f of flock) f.d.update(dt);
    },
    setSunDir(v) {},
  };
}
