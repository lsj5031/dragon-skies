import * as THREE from 'three';
import { DEG, clamp, lerp, smoothstep, frameQuat, walkChain, resample, framesAlong } from './util.js';

/**
 * Dragon anatomy.
 *
 * Everything is a forward-kinematic chain evaluated from a handful of smooth
 * control values. Nothing about the shape is baked: the same code produces a
 * soaring glide, a deep power stroke and a swept-back dive.
 *
 * Local space: +Z forward (nose), +Y up, wings along +/-X.
 */

/**
 * The head is modelled at its own scale and then blown up on the neck.
 *
 * Measured off the painting, the skull (occiput to nose) is very nearly the
 * torso's own length; the model's head was 0.77 of it and the neck 1.40, so the
 * animal read as a snake carrying a small head out on a pole. The two numbers
 * move together: growing the head alone leaves it perched on a stalk.
 */
export const HEAD_SCALE = 1.36;

export const BODY = {
  TAIL_N: 12,
  // The painting's tail is the longest thing on the animal: it leaves the rump
  // as thick as the neck and whips up over the back for about two and a half
  // torsos. At 0.245 a link it was barely two, and every view read as a stubby
  // lizard with a spike on the end.
  // Measured along the painting's arc, the tail is about 2.1 torsos, not 2.7:
  // at 2.7 a 145-degree curl carried the tip far enough forward to lie across
  // the near wing, where the painting's tail stays entirely behind the body.
  TAIL_LEN: 0.295,
  TORSO_N: 6,
  TORSO_LEN: 0.245,
  NECK_N: 8,
  // The head's occiput stub reaches 0.4 back into the neck, so a 1.16 neck
  // showed barely half of itself and the skull sat on the shoulders. 1.40 of
  // neck leaves a head's worth of visible column.
  NECK_LEN: 0.175,
  RINGS: 28,          // 12 tail + 6 torso + 8 neck + head base
  SIDES: 32,
  MEM_RIBS: 6,        // leading edge + 4 fingers + the rib back to the hip
  // More columns = a smooth concave margin. At 6 the outer edge was a coarse
  // zigzag between the digital tips, which read as saw teeth.
  MEM_COLS: 10,       // interpolated columns between neighbouring ribs
};

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _zeroV = new THREE.Vector3(0, 0, 0);
const _armRoot = new THREE.Vector3();
const _hipAttach = new THREE.Vector3();
const _hipPt = new THREE.Vector3();
const _spanDir = new THREE.Vector3();
const _chordDir = new THREE.Vector3();
const _foldTargetDir = new THREE.Vector3();
const _bow = new THREE.Vector3();
const _tip = new THREE.Vector3();
const _legRoot = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const IDENT_Q = new THREE.Quaternion();
const TAIL_ROOT_Q = frameQuat(0, Math.PI, 0, new THREE.Quaternion());
const _spineQ = new THREE.Quaternion();
const _neckBaseQ = new THREE.Quaternion();
const _headLocalQ = new THREE.Quaternion();
const _wingBaseQ = new THREE.Quaternion();
const _wingRotQ = new THREE.Quaternion();
const _restArc = [12, 8, 1, -8, -16, -20, -17, -7];
const _straightArc = [9, 6, 2, -3, -8, -10, -9, -5];
const _tailRest = [-4.5, -1.0, 3.0, 7.0, 11.0, 14.5, 17.0, 18.5, 18.5, 16.5, 12.5, 7.0];
const _TIPS = [
  [0.98, 0.15],   // leading digit: kinked back at the wrist
  [0.80, 0.38],
  [0.56, 0.60],
  [0.34, 0.79],
  [0.14, 0.95],
];

// front pair sits under the chest, rear pair under the hips
const LEG_ANCHORS = [
  { pos: new THREE.Vector3(0.30, -0.20, 0.98), front: true, side: 1 },
  { pos: new THREE.Vector3(-0.30, -0.20, 0.98), front: true, side: -1 },
  { pos: new THREE.Vector3(0.34, -0.22, -0.16), front: false, side: 1 },
  { pos: new THREE.Vector3(-0.34, -0.22, -0.16), front: false, side: -1 },
];

function makeWing() {
  const finger = () => [0, 1, 2, 3].map(() => new THREE.Vector3());
  return {
    shoulder: new THREE.Vector3(),
    elbow: new THREE.Vector3(),
    wrist: new THREE.Vector3(),
    hingeAxis: new THREE.Vector3(),
    hingeNormal: new THREE.Vector3(),
    hingeTangent: new THREE.Vector3(),
    // finger[i] = [wrist, p1, p2, tip]  (only as many as the finger has joints)
    fingers: [finger(), finger(), finger(), finger(), finger()],
    ribPoints: [0, 1, 2, 3, 4, 5].map(() => new Array(22).fill(0).map(() => new THREE.Vector3())),
    // The plagiopatagium — the sheet between the arm and the flank — is a
    // separate patch. The digit fan's inner edge collapses to the wrist (which
    // is correct: every finger meets there) and without this the whole arm
    // section of the wing was a 0.3-wide strip with a sail hanging off its tip.
    armRibs: [0, 1].map(() => new Array(22).fill(0).map(() => new THREE.Vector3())),
    claw: { pos: new THREE.Vector3(), quat: new THREE.Quaternion() },
  };
}

function makeLeg() {
  return {
    joints: [0, 1, 2, 3].map(() => new THREE.Vector3()),
    claws: [0, 1, 2].map(() => ({ pos: new THREE.Vector3(), quat: new THREE.Quaternion() })),
  };
}

export class DragonRig {
  constructor({ lod = 'near' } = {}) {
    this.lod = lod;
    this.fine = lod === 'near';
    this.WING_SPANS = this.fine ? 22 : 12;
    this.TAIL_N = this.fine ? BODY.TAIL_N : 7;
    this.TORSO_N = this.fine ? BODY.TORSO_N : 4;
    this.NECK_N = this.fine ? BODY.NECK_N : 5;
    this.rings = this.TAIL_N + this.TORSO_N + this.NECK_N + 1;

    this.j = {
      body: new Array(this.rings).fill(0).map(() => new THREE.Vector3()),
      head: { pos: new THREE.Vector3(), quat: new THREE.Quaternion() },
      jaw: 0,
      wings: [makeWing(), makeWing()],
      legs: [makeLeg(), makeLeg(), makeLeg(), makeLeg()],
      bodyUp: new Array(this.rings).fill(0).map(() => new THREE.Vector3(0, 1, 0)),
      bodySide: new Array(this.rings).fill(0).map(() => new THREE.Vector3(1, 0, 0)),
      bodyTangent: new Array(this.rings).fill(0).map(() => new THREE.Vector3(0, 0, 1)),
      wingUp: [new THREE.Vector3(), new THREE.Vector3()],
    };
    this._linkBuf = { pos: [], quat: [] };
    this._torsoBuf = { pos: [], quat: [] };
    this._neckBuf = { pos: [], quat: [] };
    this._tailBuf = { pos: [], quat: [] };
    this._legBuf = { pos: [], quat: [] };
    this._torsoLinks = Array.from({ length: this.TORSO_N }, () => ({ len: 0, x: 0, y: 0, z: 0 }));
    this._neckLinks = Array.from({ length: this.NECK_N }, () => ({ len: 0, x: 0, y: 0, z: 0 }));
    this._tailLinks = Array.from({ length: this.TAIL_N }, () => ({ len: 0, x: 0, y: 0, z: 0 }));
    this._wingLinks = [{ len: 0, x: 0, y: 0, z: 0 }, { len: 0, x: 0, y: 0, z: 0 }];
    this._legLinks = [{ len: 0, x: 0, y: 0, z: 0 }, { len: 0, x: 0, y: 0, z: 0 }, { len: 0, x: 0, y: 0, z: 0 }];
    this._bodyFrames = [];
    this._flankPath = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    this._bodyRibIn = [new THREE.Vector3(), new THREE.Vector3()];
    this._armLeadIn = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    this._tmpQ = new THREE.Quaternion();
    this._tmpQ2 = new THREE.Quaternion();
    this.neckPitchSum = 0;
  }

  /** Detached kinematics only: no flight integration or loaded support fitting. */
  captureEvaluation(c, t) {
    const lod = this.lod, controls = { ...c };
    const profile = this.prof ? { radii: this.prof.radii.slice(), radiiY: this.prof.radiiY.slice() } : null;
    return (overrides = {}) => {
      for (const [key, value] of Object.entries(overrides)) {
        if (!Object.hasOwn(controls, key) || !Number.isFinite(value))
          throw new TypeError(`Unsupported rig control: ${key}`);
      }
      const rig = new DragonRig({ lod });
      if (profile) rig.prof = { radii: profile.radii.slice(), radiiY: profile.radiiY.slice() };
      return rig.pose({ ...controls, ...overrides }, t);
    };
  }

  /**
   * @param {object} c controls (see flight.js) — all values already smoothed
   * @param {number} t simulation time, used for the idle micro-motion
   */
  pose(c, t) {
    const j = this.j;
    const { torso, neck, neckPitch, neckBaseQ } = this._poseSpine(c, t);

    // ---------------------------------------------------------------- head
    const neckEndQ = neck.quat[neck.quat.length - 1];
    const headPos = neck.pos[neck.pos.length - 1];
    const stab = neckPitch * 0.88;
    const headLocal = frameQuat(
      stab + c.headPitch,
      c.headYaw + Math.sin(t * 0.62) * 0.05 * (1 - c.alertness),
      c.headRoll + Math.sin(t * 0.9) * 0.03,
      _headLocalQ
    );
    j.head.quat.copy(neckEndQ).multiply(headLocal);
    j.head.pos.copy(headPos);
    j.jaw = c.jaw;

    // ---------------------------------------------------------------- wings
    const shoulderBase = torso.pos[Math.max(0, torso.pos.length - 2)];
    for (let s = 0; s < 2; s++) {
      const side = s === 0 ? 1 : -1;
      const w = j.wings[s];
      this._poseWing(w, side, c, t, shoulderBase, neckBaseQ);
    }

    // ---------------------------------------------------------------- legs
    this._poseLegs(c, t, j);

    return j;
  }

  _poseSpine(c, t) {
    const j = this.j;
    const T_N = this.TAIL_N, TO_N = this.TORSO_N, NE_N = this.NECK_N;

    // ---------------------------------------------------------------- root
    // pelvis sits at the local origin; the torso chain runs forward
    const spineQ = frameQuat(0, 0, 0, _spineQ);

    // ---------------------------------------------------------------- torso
    const torsoLinks = this._torsoLinks;
    const torsoLinkLen = BODY.TORSO_LEN * (this.fine ? 1 : 1.45);
    for (let i = 0; i < TO_N; i++) {
      const u = i / (TO_N - 1);
      // gentle arch + breathing + a slow travelling flex
      const base = lerp(1.5, -1.0, u) * DEG;
      const arch = c.torsoArch * lerp(-0.55, 0.85, u) * 0.55;
      const breathe = Math.sin(t * 0.9 - u * 2.2) * 0.006 * (1 - c.flapAmp * 0.6);
      const L = torsoLinks[i];
      L.len = torsoLinkLen;
      L.x = base + arch + breathe;
      L.y = c.torsoYaw * lerp(0.3, 1.0, u) * 0.28;
      L.z = 0;
    }
    const torso = walkChain(_zeroV, spineQ, torsoLinks, this._torsoBuf);

    // ---------------------------------------------------------------- neck
    const neckBase = torso.pos[torso.pos.length - 1];
    const neckBaseQ = _neckBaseQ.copy(torso.quat[torso.quat.length - 1]);
    const neckLinks = this._neckLinks;
    // The reference's neck is the animal's signature: it leaves the shoulders at
    // a steep angle, carries up over a high arch, then turns forward and drops
    // the muzzle. Cumulative pitch runs 30 -> 68 -> 8 degrees.
    // Flatter than it was (30, 24, 12, 2, -8 ...): a neck that leaves the
    // shoulders at 30 degrees spends its whole length going *up* instead of
    // forward, so the head ended up perched over the chest. The painting's
    // neck reaches forward about a head's length before it turns down.
    // The arc has to come back *down* as far as it goes up. Measured on the
    // painting, the head is carried level with the chest, not above it: the
    // neck leaves the shoulders, peaks over the nape and then drops the muzzle
    // forward. [15,12,9,5,0,-5,-9,-12] only ever levelled off, so its cumulative
    // pitch averaged 30 degrees and parked the skull 0.69 of a torso above the
    // chest — which is why the head overlapped the shoulders and the animal
    // read as neckless from every side. Cumulative here runs 14 -> 28 -> -34.
    const neckLinkLen = BODY.NECK_LEN * (this.fine ? 1 : 1.35);
    let neckPitch = 0;
    for (let i = 0; i < NE_N; i++) {
      const u = i / (NE_N - 1);
      const rest = lerp(_restArc[Math.round(u * 7)], _straightArc[Math.round(u * 7)], c.neckExtend) * DEG;
      const arch = c.neckArch * Math.sin(Math.PI * u) * 20 * DEG;
      // per-link share of the total neck displacement (the chain accumulates,
      // so these are deliberately small)
      const pitch = c.neckPitch * lerp(0.6, 1.5, u) * 0.34;
      const yaw = c.neckYaw * lerp(0.35, 1.35, u) * 0.13 + Math.sin(t * 0.7 + u * 2.0) * 0.012 * (1 - c.alertness);
      const roll = c.neckRoll * Math.sin(Math.PI * u) * 0.15;
      const L = neckLinks[i];
      L.len = neckLinkLen;
      L.x = rest + arch + pitch;
      L.y = yaw;
      L.z = roll;
      neckPitch += L.x;
    }
    const neck = walkChain(neckBase, neckBaseQ, neckLinks, this._neckBuf);
    this.neckPitchSum = neckPitch;

    // ---------------------------------------------------------------- tail
    const tailLinks = this._tailLinks;
    const tailLinkLen = BODY.TAIL_LEN * (this.fine ? 1 : 1.4);
    for (let i = 0; i < T_N; i++) {
      const u = i / (T_N - 1);
      const idx = Math.round(u * 11);
      const base = _tailRest[idx] * DEG;
      const curve = c.tailCurve * Math.sin(Math.PI * u * 0.95) * 20 * DEG;
      const lash = Math.sin(t * 1.35 - u * 3.4) * 0.026 * (0.4 + c.tailLash);
      const pitch = c.tailPitch * lerp(0.4, 1.2, u) * 0.30;
      const yaw = (c.tailYaw * lerp(0.3, 1.6, u)) * 0.10 + lash + Math.sin(t * 0.55 - u * 2.0) * 0.030;
      const L = tailLinks[i];
      L.len = tailLinkLen;
      L.x = base + curve + pitch;
      L.y = yaw;
      L.z = c.tailRoll * lerp(0.2, 1.0, u) * 0.12;
    }
    // tail hangs off the pelvis pointing backwards: rotate the chain 180 degrees
    const tail = walkChain(_zeroV, TAIL_ROOT_Q, tailLinks, this._tailBuf);

    // ---------------------------------------------------------------- assemble body path
    // order: tail tip -> pelvis -> chest -> neck -> head base
    let k = 0;
    for (let i = tail.pos.length - 1; i >= 0; i--) j.body[k++].copy(tail.pos[i]);
    for (let i = 1; i < torso.pos.length; i++) j.body[k++].copy(torso.pos[i]);
    for (let i = 1; i < neck.pos.length; i++) j.body[k++].copy(neck.pos[i]);

    // frames along the assembled spine drive the dorsal blades and let the
    // wings find their attachment points on the flank
    const bf = framesAlong(j.body, UP, this._bodyFrames);
    for (let i = 0; i < this.rings; i++) {
      j.bodyUp[i].copy(bf[i].up);
      j.bodySide[i].copy(bf[i].side);
      j.bodyTangent[i].copy(bf[i].tangent);
    }

    return { torso, neck, neckPitch, neckBaseQ };
  }

  _poseWing(w, side, c, t, shoulderBase, bodyQ) {
    const amp = clamp(c.flapAmp, 0, 1.25);
    const p = c.flapPhase + (side > 0 ? 0 : c.flapOffset);
    const sin = Math.sin(p), cos = Math.cos(p);

    // ---- base frame: rotate the chain so +Z points out along the wing
    const q = _wingBaseQ.copy(bodyQ).multiply(frameQuat(0, side * Math.PI / 2, 0, _wingRotQ));

    const spread = c.wingSpread;
    const asym = 1 + c.wingAsym * side * 0.07;

    const elev = 0.015 + c.wingDihedral * (1 - 0.55 * amp) + amp * 0.72 * cos + c.wingLift;
    const sweep = c.wingSweep + amp * (-0.16 * sin) + c.wingFold * 0.55;
    // feathering: the leading edge bites down through the power stroke
    const twist = -amp * 0.34 * sin + c.wingTwist;

    const links = this._wingLinks;
    const climb = Math.max(0, -sin);   // the wing is travelling up
    const bend = c.wingFold * 0.9;

    const WS = 1.52;
    // shoulder -> elbow
    links[0].len = 1.42 * WS * spread * asym;
    links[0].x = elev;
    links[0].y = side * (sweep + bend * 0.55);
    links[0].z = side * twist;
    // elbow -> wrist
    const el = 0.30 + 0.44 * climb * amp + bend * 0.7;
    links[1].len = 1.10 * WS * spread;
    links[1].x = -0.015 + el * 0.16;
    links[1].y = side * (0.24 * spread - 0.18 * amp + c.wingFold * 0.5);
    links[1].z = side * (twist * 0.5 - 0.1 * amp);
    const armRoot = _armRoot.copy(shoulderBase).add(_v1.set(side * 0.34, 0.16, 0.10));
    const arm = walkChain(armRoot, q, links, this._linkBuf);
    w.shoulder.copy(arm.pos[0]);
    w.elbow.copy(arm.pos[1]);
    w.wrist.copy(arm.pos[2]);
    // Full fold is an articulated Z along the flank, not a miniature open
    // fan. The same bones/membranes blend continuously through touchdown.
    const folded = smoothstep(0.70, 0.96, c.wingFold);
    w.elbow.lerp(_v1.set(side * 0.90, -0.05, -0.75).applyQuaternion(bodyQ).add(shoulderBase), folded);
    w.wrist.lerp(_v1.set(side * 0.60, -0.20, 0.18).applyQuaternion(bodyQ).add(shoulderBase), folded);

    // ------------------------------------------------------------ the hand
    const j = this.j;
    const hipRing = Math.max(0, this.TAIL_N - 5);
    const hipAttach = _hipAttach.copy(j.body[hipRing])
      .addScaledVector(j.bodySide[hipRing], side * 0.235)
      .addScaledVector(j.bodyUp[hipRing], -0.03);
    const ribs = w.ribPoints;
    const spans = ribs[0].length;
    const wristQ = arm.quat[2];
    const prof = this.prof;
    const flankPath = this._flankPath;
    const writeFlankAt = (ri, dst) => dst.copy(j.body[ri])
      .addScaledVector(j.bodySide[ri], side * (prof ? prof.radii[ri] : 0.3) * 0.96)
      .addScaledVector(j.bodyUp[ri], -(prof ? prof.radiiY[ri] : 0.3) * 0.30);
    const shoulderRing = this.rings - this.NECK_N - 1;
    writeFlankAt(shoulderRing, flankPath[0]);
    writeFlankAt(shoulderRing - 4, flankPath[1]);
    writeFlankAt(shoulderRing - 8, flankPath[2]);
    const hipFlankPt = writeFlankAt(hipRing, flankPath[3]);
    // One material domain on each side of the wrist→hip hinge.
    const axis = w.hingeAxis.subVectors(hipFlankPt, w.wrist).normalize();
    const normal = w.hingeNormal.set(side, 0, 0).applyQuaternion(bodyQ);
    normal.addScaledVector(axis, -normal.dot(axis)).normalize();
    w.hingeTangent.crossVectors(axis, normal);
    let low = -Infinity, high = Infinity;
    for (let fi = -1; fi < 3; fi++) {
      const p = fi < 0 ? w.shoulder : flankPath[fi];
      const x = (p.x - w.wrist.x) * normal.x + (p.y - w.wrist.y) * normal.y + (p.z - w.wrist.z) * normal.z;
      const y = (p.x - w.wrist.x) * w.hingeTangent.x + (p.y - w.wrist.y) * w.hingeTangent.y + (p.z - w.wrist.z) * w.hingeTangent.z;
      if (y > 0) high = Math.min(high, -x / y);
      else if (y < 0) low = Math.max(low, -x / y);
    }
    normal.addScaledVector(w.hingeTangent, clamp(0, low, high)).normalize();
    w.hingeTangent.crossVectors(axis, normal);
    const keepSide = (p, sign) => {
      const d = (p.x - w.wrist.x) * normal.x + (p.y - w.wrist.y) * normal.y + (p.z - w.wrist.z) * normal.z;
      // Rounded contact (2cm at the plane), not a time/staging threshold.
      const safe = (d + sign * Math.hypot(d, 0.04)) * 0.5;
      p.addScaledVector(normal, safe - d);
    };
    keepSide(w.elbow, -1);

    const hipPt = _hipPt.copy(hipAttach).addScaledVector(_v2.set(side * 0.30, -0.16, -0.16).normalize(), 0.06);
    const spanDir = _spanDir.subVectors(w.wrist, w.shoulder).normalize();
    const chordDir = _chordDir.subVectors(hipPt, w.wrist);
    // Near full fold the wrist passes the hip, so its geometric chord reverses.
    // Anchor the folded hand aft instead of allowing a cross-spine fan.
    chordDir.normalize().lerp(_foldTargetDir.set(side * 0.12, -0.28, -0.95).normalize(),
      smoothstep(0.35, 0.85, c.wingFold));
    chordDir.addScaledVector(spanDir, -chordDir.dot(spanDir));
    if (chordDir.lengthSq() < 1e-8) chordDir.set(0, 0, -1);
    chordDir.normalize();
    const chordLen = clamp(_v3.subVectors(hipPt, w.wrist).dot(chordDir), 0.75, 3.2);
    const handLen = 2.05 * WS * spread;

    const bow = _bow.copy(chordDir).multiplyScalar(0.055);
    for (let f = 0; f < 5; f++) {
      const [sf, cf] = _TIPS[f];
      // folding sweeps the hand back against the body instead of out
      const sl = handLen * sf * (1 - 0.40 * c.wingFold);
      const cl = chordLen * cf * (1 + 0.28 * c.wingFold) + amp * 0.030 * Math.max(0, cos);
      const rise = (0.20 * sf + 0.10 * Math.max(0, -sin) * amp) * sl;
      const tip = _tip.copy(w.wrist)
        .addScaledVector(spanDir, sl)
        .addScaledVector(chordDir, cl)
        .addScaledVector(UP, rise);
      // Stack the hand below the folded forearm sheet, not inside its plane.
      tip.lerp(_v3.set(side * (0.55 + f * 0.045), -0.44 - f * 0.035, -2.4 + f * 0.14)
        .applyQuaternion(bodyQ).add(shoulderBase), folded);
      keepSide(tip, 1);
      w.fingers[f][0].copy(w.wrist);
      w.fingers[f][1].copy(w.wrist).lerp(tip, 0.36).addScaledVector(chordDir, 0.055).add(bow);
      w.fingers[f][2].copy(w.wrist).lerp(tip, 0.72).addScaledVector(chordDir, 0.030);
      w.fingers[f][3].copy(tip);
      keepSide(w.fingers[f][1], 1);
      keepSide(w.fingers[f][2], 1);
    }

    // wrist claw (the little thumb hook the reference shows at the wing bend)
    w.claw.pos.copy(w.wrist).addScaledVector(_v1.subVectors(w.wrist, w.elbow).normalize(), 0.02);
    w.claw.quat.copy(wristQ);

    // ------------------------------------------------------------ membrane ribs
    // Ribs 0..4 follow the five digits from the wrist; rib 5 returns to the
    // hip. The separate arm sheet meets that wrist→hip body attachment.
    for (let f = 0; f < 5; f++) {
      resample(w.fingers[f], spans, ribs[f]);
    }
    this._bodyRibIn[0].copy(w.wrist);
    this._bodyRibIn[1].copy(hipFlankPt);
    resample(this._bodyRibIn, spans, ribs[5]);

    // ---- arm / body sheet (the plagiopatagium)
    this._armLeadIn[0].copy(w.shoulder);
    this._armLeadIn[1].copy(w.elbow);
    this._armLeadIn[2].copy(w.wrist);
    resample(this._armLeadIn, spans, w.armRibs[0]);
    resample(flankPath, spans, w.armRibs[1]);

    // Per-vertex lag: how far behind the bones this patch of sheet trails.
    if (!w.lagFrac) {
      const cols = BODY.MEM_COLS;
      const totalCols = (BODY.MEM_RIBS - 1) * cols + 1;
      const lf = new Float32Array(totalCols * spans);
      for (let cc = 0; cc < totalCols; cc++) {
        const ribF = cc / (totalCols - 1);
        const tcol = (cc % cols) / cols;
        const shape = 0.85 + 0.15 * Math.sin(Math.PI * tcol);
        for (let kk = 0; kk < spans; kk++) {
          const v = kk / (spans - 1);
          const tipFade = 1 - smoothstep(0.76, 1.0, v);
          const loose = ribF * shape * tipFade;
          lf[cc * spans + kk] = 0.11 + 0.46 * loose;
        }
      }
      w.lagFrac = lf;
    }
  }

  _poseLegs(c, t, j) {
    const F = this.fine ? 1 : 1.3;
    const links = this._legLinks;
    for (let i = 0; i < 4; i++) {
      const a = LEG_ANCHORS[i];
      const leg = j.legs[i];
      const tuck = a.front ? c.frontLegTuck : c.hindLegTuck;
      const sway = Math.sin(t * (a.front ? 1.1 : 0.85) + i * 1.7) * (0.05 + 0.03 * (1 - tuck));
      const reach = a.front ? c.frontLegReach : 0;

      const l0 = a.front ? 0.30 : 0.48;
      const l1 = a.front ? 0.27 : 0.44;
      const l2 = a.front ? 0.18 : 0.25;

      const DOWN = -Math.PI / 2;
      const swing = (a.front ? 0.10 : 0.20) + reach * 0.70 + sway * 0.35;
      const thigh = DOWN + lerp(swing, swing + 0.34, tuck);
      const knee = lerp(0.62, 2.35, tuck) + reach * 0.30 + sway * 0.9;
      const ankle = lerp(0.40, -0.95, tuck) - reach * 0.55 - sway * 0.7;

      links[0].len = l0 * F;
      links[0].x = thigh;
      links[0].y = a.side * sway * 0.25;
      links[0].z = a.side * (0.16 + 0.10 * tuck);
      links[1].len = l1 * F;
      links[1].x = knee;
      links[1].y = a.side * sway * 0.2;
      links[1].z = 0;
      links[2].len = l2 * F;
      links[2].x = ankle;
      links[2].y = 0;
      links[2].z = 0;

      _legRoot.copy(a.pos).add(_v1.set(0, -0.06, 0));
      const chain = walkChain(_legRoot, IDENT_Q, links, this._legBuf);
      for (let k = 0; k < 4; k++) leg.joints[k].copy(chain.pos[Math.min(k, chain.pos.length - 1)]);
      const footQ = chain.quat[chain.quat.length - 1];
      for (let k = 0; k < 3; k++) {
        leg.claws[k].pos.copy(leg.joints[3]);
        leg.claws[k].quat.copy(footQ);
      }
    }
  }
}
