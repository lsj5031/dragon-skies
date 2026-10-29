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
  SIDES: 16,
  MEM_RIBS: 6,        // leading edge + 4 fingers + the rib back to the hip
  // More columns = a smooth concave margin. At 6 the outer edge was a coarse
  // zigzag between the digital tips, which read as saw teeth.
  MEM_COLS: 10,       // interpolated columns between neighbouring ribs
};

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const IDENT_Q = new THREE.Quaternion();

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
    this._tmpQ = new THREE.Quaternion();
    this._tmpQ2 = new THREE.Quaternion();
    this.neckPitchSum = 0;
  }

  /**
   * @param {object} c controls (see flight.js) — all values already smoothed
   * @param {number} t simulation time, used for the idle micro-motion
   */
  pose(c, t) {
    const j = this.j;
    const T_N = this.TAIL_N, TO_N = this.TORSO_N, NE_N = this.NECK_N;

    // ---------------------------------------------------------------- root
    // pelvis sits at the local origin; the torso chain runs forward
    const spineQ = frameQuat(0, 0, 0, new THREE.Quaternion());

    // ---------------------------------------------------------------- torso
    const torsoLinks = [];
    for (let i = 0; i < TO_N; i++) {
      const u = i / (TO_N - 1);
      // gentle arch + breathing + a slow travelling flex
      const base = lerp(1.5, -1.0, u) * DEG;
      const arch = c.torsoArch * lerp(-0.55, 0.85, u) * 0.55;
      const breathe = Math.sin(t * 0.9 - u * 2.2) * 0.006 * (1 - c.flapAmp * 0.6);
      torsoLinks.push({ len: BODY.TORSO_LEN * (this.fine ? 1 : 1.45), x: base + arch + breathe, y: c.torsoYaw * lerp(0.3, 1.0, u) * 0.28, z: 0 });
    }
    const torso = walkChain(new THREE.Vector3(0, 0, 0), spineQ, torsoLinks);

    // ---------------------------------------------------------------- neck
    const neckBase = torso.pos[torso.pos.length - 1];
    const neckBaseQ = torso.quat[torso.quat.length - 1].clone();
    const neckLinks = [];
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
    const restArc = [12, 8, 1, -8, -16, -20, -17, -7];
    const straightArc = [9, 6, 2, -3, -8, -10, -9, -5];
    for (let i = 0; i < NE_N; i++) {
      const u = i / (NE_N - 1);
      const rest = lerp(restArc[Math.round(u * 7)], straightArc[Math.round(u * 7)], c.neckExtend) * DEG;
      const arch = c.neckArch * Math.sin(Math.PI * u) * 20 * DEG;
      // per-link share of the total neck displacement (the chain accumulates,
      // so these are deliberately small)
      const pitch = c.neckPitch * lerp(0.6, 1.5, u) * 0.34;
      const yaw = c.neckYaw * lerp(0.35, 1.35, u) * 0.13 + Math.sin(t * 0.7 + u * 2.0) * 0.012 * (1 - c.alertness);
      const roll = c.neckRoll * Math.sin(Math.PI * u) * 0.15;
      neckLinks.push({ len: BODY.NECK_LEN * (this.fine ? 1 : 1.35), x: rest + arch + pitch, y: yaw, z: roll });
    }
    const neck = walkChain(neckBase, neckBaseQ, neckLinks);
    let neckPitch = 0;
    for (const l of neckLinks) neckPitch += l.x;
    this.neckPitchSum = neckPitch;

    // ---------------------------------------------------------------- tail
    const tailLinks = [];
    // A slight lift the whole way, not a droop: the painting's tail leaves the
    // rump above the line of the back and climbs from there.
    // The painting's tail is the shape that carries its silhouette: it leaves
    // the rump at a steep angle and sweeps up over the back, so the animal ends
    // in a raised whip rather than in a level extension of the spine. This arc
    // summed to 22 degrees — barely a lift — and every profile read as a lizard
    // with a long tail. Doubled, without letting the last links curl over into
    // a scorpion's hook.
    // The painting's tail is the largest shape on the animal: it leaves the
    // rump and sweeps up in a near-vertical C, curling forward over the back so
    // that the tip hangs above the shoulders. Summed, this arc turns the tail
    // through about 145 degrees; the old table summed to 50, which barely lifted
    // it off the line of the spine and read as a long lizard's tail.
    // ...and the last three links ease off: at a full 145 degrees the tip hung
    // out over the rump and, from above, lay across the near wing's membrane.
    // The painting's hook stops clear of the body.
    const tailRest = [-4.5, -1.0, 3.0, 7.0, 11.0, 14.5, 17.0, 18.5, 18.5, 16.5, 12.5, 7.0];
    for (let i = 0; i < T_N; i++) {
      const u = i / (T_N - 1);
      const idx = Math.round(u * 11);
      const base = tailRest[idx] * DEG;
      const curve = c.tailCurve * Math.sin(Math.PI * u * 0.95) * 20 * DEG;
      const lash = Math.sin(t * 1.35 - u * 3.4) * 0.026 * (0.4 + c.tailLash);
      const pitch = c.tailPitch * lerp(0.4, 1.2, u) * 0.30;
      const yaw = (c.tailYaw * lerp(0.3, 1.6, u)) * 0.10 + lash + Math.sin(t * 0.55 - u * 2.0) * 0.030;
      tailLinks.push({ len: BODY.TAIL_LEN * (this.fine ? 1 : 1.4), x: base + curve + pitch, y: yaw, z: c.tailRoll * lerp(0.2, 1.0, u) * 0.12 });
    }
    // tail hangs off the pelvis pointing backwards: rotate the chain 180 degrees
    const tailRootQ = frameQuat(0, Math.PI, 0);
    const tail = walkChain(new THREE.Vector3(0, 0, 0), tailRootQ, tailLinks);

    // ---------------------------------------------------------------- assemble body path
    // order: tail tip -> pelvis -> chest -> neck -> head base
    let k = 0;
    for (let i = tail.pos.length - 1; i >= 0; i--) j.body[k++].copy(tail.pos[i]);
    for (let i = 1; i < torso.pos.length; i++) j.body[k++].copy(torso.pos[i]);
    for (let i = 1; i < neck.pos.length; i++) j.body[k++].copy(neck.pos[i]);

    // frames along the assembled spine drive the dorsal blades and let the
    // wings find their attachment points on the flank
    const bf = framesAlong(j.body);
    for (let i = 0; i < this.rings; i++) {
      j.bodyUp[i].copy(bf[i].up);
      j.bodySide[i].copy(bf[i].side);
      j.bodyTangent[i].copy(bf[i].tangent);
    }

    // ---------------------------------------------------------------- head
    const neckEndQ = neck.quat[neck.quat.length - 1];
    const headPos = neck.pos[neck.pos.length - 1];
    // Head stabilisation: cancel most of the neck's accumulated pitch so the
    // dragon keeps its eyes on the horizon while the neck swings.
    //
    // The sign is the whole thing. A link's `x` is "pitch up", and walkChain
    // applies it as frameQuat(-x), so the neck's chain ends up rotated by
    // -Σx about X; the head's own rotation goes in unnegated. Cancelling a
    // chain pitch of -Σx therefore takes +Σx, not -Σx: with the old minus the
    // head added a second neck's worth of lift on top of the first and flew
    // with its muzzle 50 degrees above the horizon in every pose.
    const stab = neckPitch * 0.88;
    const headLocal = frameQuat(
      stab + c.headPitch,
      c.headYaw + Math.sin(t * 0.62) * 0.05 * (1 - c.alertness),
      c.headRoll + Math.sin(t * 0.9) * 0.03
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

  _poseWing(w, side, c, t, shoulderBase, bodyQ) {
    const amp = clamp(c.flapAmp, 0, 1.25);
    const p = c.flapPhase + (side > 0 ? 0 : c.flapOffset);
    const glide = clamp(1 - amp * 0.85, 0, 1);
    const sin = Math.sin(p), cos = Math.cos(p);
    // an asymmetric stroke: fast, powerful downstroke, patient recovery
    const down = clamp(-cos, 0, 1) * amp;

    // ---- base frame: rotate the chain so +Z points out along the wing
    const q = bodyQ.clone().multiply(frameQuat(0, side * Math.PI / 2, 0, new THREE.Quaternion()));

    const spread = c.wingSpread;
    const asym = 1 + c.wingAsym * side * 0.07;

    // Phase convention: p = 0 is the top of the recovery, 0..pi is the power
    // stroke, pi..2pi the recovery. Elevation swings from a raised V above the
    // back down to well below the belly line.
    // The reference's arm is nearly level — its whole rise happens in the hand.
    // A 18-degree arm tilted the membrane plane toward vertical, so from any
    // three-quarter camera the wing read as a knife edge instead of a sail.
    const elev = 0.015 + c.wingDihedral * (1 - 0.55 * amp) + amp * 0.72 * cos + c.wingLift;
    const sweep = c.wingSweep + amp * (-0.16 * sin) + c.wingFold * 0.55;
    // feathering: the leading edge bites down through the power stroke
    const twist = -amp * 0.34 * sin + c.wingTwist;

    const links = [];
    const climb = Math.max(0, -sin);   // the wing is travelling up
    const bend = c.wingFold * 0.9;

    // Wing scale: the reference's wings *dwarf* the body. Measured against the
    // painting — the far wing's shoulder-to-tip against the nose-to-rump length
    // — the half span is 1.4 body lengths, where the model was at 0.77. 1.52 is
    // +7% of span, which puts it at 0.83 without pushing the planform's aspect
    // (2.33 against the painting's 2.4) any further from the reference.
    const WS = 1.52;
    // shoulder -> elbow  (the long humerus of the reference's dark leading edge)
    // The arm carries two thirds of the way out and the hand is the short
    // outer third: the painting's wrist sits at ~70% of the half span, and
    // with a wrist at 56% the whole outer wing was one empty triangle.
    links.push({ len: 1.42 * WS * spread * asym, x: elev, y: side * (sweep + bend * 0.55), z: side * twist });
    // elbow -> wrist
    const el = 0.30 + 0.44 * climb * amp + bend * 0.7;
    // more elbow sweep than 0.26: at that angle the leading edge came out as
    // one straight line from shoulder to tip, and a straight leading edge on a
    // curved trailing one is the whole "paper dart" read
    // 0.24, not 0.38: at 0.38 the forearm trailed a third of the way back
    // before the hand even started, so from any three-quarter view the near
    // wing presented itself edge-on and the far one covered the body. The
    // painting's arm leaves the shoulder almost straight out to the side and
    // the sweep lives in the hand.
    links.push({ len: 1.10 * WS * spread, x: -0.015 + el * 0.16, y: side * (0.24 * spread - 0.18 * amp + c.wingFold * 0.5), z: side * (twist * 0.5 - 0.1 * amp) });
    const arm = walkChain(shoulderBase.clone().add(_v1.set(side * 0.34, 0.16, 0.10)), q, links, this._linkBuf);
    w.shoulder.copy(arm.pos[0]);
    w.elbow.copy(arm.pos[1]);
    w.wrist.copy(arm.pos[2]);
    // Full fold is an articulated Z along the flank, not a miniature open
    // fan. The same bones/membranes blend continuously through touchdown.
    const folded = smoothstep(0.70, 0.96, c.wingFold);
    w.elbow.lerp(_v1.set(side * 0.90, -0.05, -0.75).applyQuaternion(bodyQ).add(shoulderBase), folded);
    w.wrist.lerp(_v1.set(side * 0.60, -0.20, 0.18).applyQuaternion(bodyQ).add(shoulderBase), folded);

    // ------------------------------------------------------------ the hand
    // The reference's wing is not an arm with a sail behind it: it is a fan.
    // Four digits leave the wrist — the leading one continuing the arm, the
    // other three splitting off toward the trailing edge — and each ends in a
    // little hooked claw. That stagger is what puts the scallops in the
    // margin; a single smooth trailing curve reads as a paper dart no matter
    // how carefully it is shaped. It also fixes the topology: with the digits
    // ending *inside* the sheet there was no margin to scallop, which is why
    // the old planform came out a delta.
    const j = this.j;
    // The painting's membrane does not stop at the hip: its trailing edge runs
    // back over the first third of the tail. Attaching at the pelvis alone gave
    // a root chord of 1.2 against a 6-unit half span — a 5:1 blade, where the
    // reference is nearer 2.4:1.
    // -5 rather than -4: with the hand lengthened to the painting's proportion
    // the span outran the chord and the planform went to 2.64 against 2.4. One
    // more ring's worth of trailing edge — the painting's sheet does run back
    // over the first third of the tail — puts the aspect back. (At -6 the
    // chord overshoots to 3.3 and the aspect drops to 2.1.)
    const hipRing = Math.max(0, this.TAIL_N - 5);
    // On the *flank*, not on the spine: at 0.06 off the midline the sheet ran
    // through the body's own radius, so the hips and the last third of the
    // torso were buried under the wing.
    const hipAttach = j.body[hipRing].clone()
      .addScaledVector(j.bodySide[hipRing], side * 0.235)
      .addScaledVector(j.bodyUp[hipRing], -0.03);
    const ribs = w.ribPoints;
    const spans = ribs[0].length;
    const wristQ = arm.quat[2];
    const prof = this.prof;
    const flankAt = (ri) => j.body[ri].clone()
      .addScaledVector(j.bodySide[ri], side * (prof ? prof.radii[ri] : 0.3) * 0.96)
      .addScaledVector(j.bodyUp[ri], -(prof ? prof.radiiY[ri] : 0.3) * 0.30);
    const shoulderRing = this.rings - this.NECK_N - 1;
    const hipFlankPt = flankAt(hipRing);
    const flankPath = [flankAt(shoulderRing), flankAt(shoulderRing - 4), flankAt(shoulderRing - 8), hipFlankPt];
    // One material domain on each side of the wrist→hip hinge. Independent
    // elbow/tip target blends can otherwise exchange sides midway through
    // folding, even with perfectly flat cloth. Constrain the bones first.
    const axis = w.hingeAxis.subVectors(hipFlankPt, w.wrist).normalize();
    const normal = w.hingeNormal.set(side, 0, 0).applyQuaternion(bodyQ);
    normal.addScaledVector(axis, -normal.dot(axis)).normalize();
    w.hingeTangent.crossVectors(axis, normal);
    // Support the actual curved flank, not a radius-free torso estimate.
    // In this perpendicular basis each attachment gives x + y*tan(theta) ≤ 0.
    // Intersect those angular bounds and take the closest outward plane.
    let low = -Infinity, high = Infinity;
    for (const p of [w.shoulder, ...flankPath.slice(0, -1)]) {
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

    const hipPt = hipAttach.clone().addScaledVector(_v2.set(side * 0.30, -0.16, -0.16).normalize(), 0.06);
    const spanDir = _v1.subVectors(w.wrist, w.shoulder).normalize();
    const chordDir = _v2.subVectors(hipPt, w.wrist);
    // Near full fold the wrist passes the hip, so its geometric chord reverses.
    // Anchor the folded hand aft instead of allowing a cross-spine fan.
    chordDir.normalize().lerp(new THREE.Vector3(side * 0.12, -0.28, -0.95).normalize(),
      smoothstep(0.35, 0.85, c.wingFold));
    chordDir.addScaledVector(spanDir, -chordDir.dot(spanDir));
    if (chordDir.lengthSq() < 1e-8) chordDir.set(0, 0, -1);
    chordDir.normalize();
    const chordLen = clamp(new THREE.Vector3().subVectors(hipPt, w.wrist).dot(chordDir), 0.75, 3.2);
    // The painting's wrist sits a little past mid-span: 336 px of arm to 306
    // of hand. At two thirds the arm sheet swallowed the wing and the digit
    // fan became a corner.
    //
    // Measured in *heads* instead, the two lengths are nearly equal — arm 2.6
    // heads, hand 2.4 — where the model's hand was 1.7. A short hand on a long
    // arm is the difference between a bat's wing and a hang glider's: the fan
    // is the part that carries the silhouette.
    const handLen = 2.05 * WS * spread;

    // how far out along the span and how far back along the chord each tip sits
    // four free digits plus the leading one. The painting's sheet carries four
    // dark bones across it; with three the inner web was a bare panel.
    // Measured off the painting's fan: the hand is *swept*, not circular. The
    // tips used to sit on one radius (lengths 2.6, 2.2, 1.9, 1.7, 1.9), so the
    // margin came out as a chord of a circle — a slice of pie. In the painting
    // each digit back from the leading one reaches further back and less far
    // out, and the web between the last two is the widest on the wing.
    const TIPS = [
      [0.98, 0.15],   // leading digit: kinked back at the wrist
      [0.80, 0.38],
      [0.56, 0.60],
      [0.34, 0.79],
      [0.14, 0.95],
    ];
    const bow = _v2.clone().multiplyScalar(0.055);
    for (let f = 0; f < 5; f++) {
      const [sf, cf] = TIPS[f];
      // folding sweeps the hand back against the body instead of out
      const sl = handLen * sf * (1 - 0.40 * c.wingFold);
      const cl = chordLen * cf * (1 + 0.28 * c.wingFold) + amp * 0.030 * Math.max(0, cos);
      // the hand lifts out of the wrist, which is where the painting's wing
      // gets its upward curl — not from the arm. 0.20, not 0.14: at 0.14 the
      // leading edge ran dead straight from shoulder to tip, and a wing with no
      // gull bend over the wrist reads as a hang glider however good the
      // membrane is.
      const rise = (0.20 * sf + 0.10 * Math.max(0, -sin) * amp) * sl;
      const tip = w.wrist.clone()
        .addScaledVector(spanDir, sl)
        .addScaledVector(chordDir, cl)
        .addScaledVector(UP, rise);
      // Stack the hand below the folded forearm sheet, not inside its plane.
      tip.lerp(new THREE.Vector3(side * (0.55 + f * 0.045), -0.44 - f * 0.035, -2.4 + f * 0.14)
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
    // The arm sheet already covers shoulder→wrist. Starting the digit web
    // at the shoulder duplicated that sheet and pierced it during folding.
    const leadPts = resample(w.fingers[0], spans);
    for (let i = 0; i < spans; i++) ribs[0][i].copy(leadPts[i]);
    for (let f = 1; f < 5; f++) {
      const rs = resample([w.wrist, w.fingers[f][1], w.fingers[f][2], w.fingers[f][3]], spans);
      for (let i = 0; i < spans; i++) ribs[f][i].copy(rs[i]);
    }
    // The inner edge has to *hug* the flank. A straight line from the wrist to
    // the hip passes over the back, which draped the sheet across the shoulders
    // and hid the whole torso from behind.
    // the silhouette tables live in dragon.js and are handed over to the rig
    // so it can find the skin it is attaching to
    // One straight-ish edge from the wrist to the hip, bowed a little outward.
    // It is the *shared* edge with the arm patch; when it detoured up to the
    // flank instead, the fan's last panel and the arm patch overlapped and the
    // two surfaces met at a hard V halfway across the wing.
    // Straight, because the arm sheet's outer edge has to be this same line:
    // the seam is the boundary the two patches share.
    const bodyRib = resample([w.wrist, hipFlankPt], spans);
    for (let i = 0; i < spans; i++) ribs[5][i].copy(bodyRib[i]);

    // ---- arm / body sheet (the plagiopatagium)
    // A ruled quad between the arm and the flank: shoulder -> wrist on the
    // leading edge, shoulder-flank -> hip on the trailing one, and the wrist ->
    // hip seam closing it outboard. The old version ran the flank rib all the
    // way *back* to the wrist, so both ribs ended at the same point and the
    // patch collapsed into a twisted triangle there — which is what put the
    // hard bright wedge at the wrist in every three-quarter view.
    const armLead = resample([w.shoulder, w.elbow, w.wrist], spans);
    const armFlank = resample(flankPath, spans);
    for (let i = 0; i < spans; i++) {
      w.armRibs[0][i].copy(armLead[i]);
      w.armRibs[1][i].copy(armFlank[i]);
    }

    // Per-vertex lag: how far behind the bones this patch of sheet trails.
    // It has to be zero ON the bones and at the trailing edge — keying it to
    // distance-along-the-rib (as the first version did) let the whole tip lag,
    // which left every finger sticking out past the membrane as a bare rod.
    // The slop belongs in the free web: mid-panel, mid-chord, loose near the
    // body and stiff out at the tips.
    if (!w.lagFrac) {
      const cols = BODY.MEM_COLS;
      const totalCols = (BODY.MEM_RIBS - 1) * cols + 1;
      const lf = new Float32Array(totalCols * spans);
      for (let cc = 0; cc < totalCols; cc++) {
        const ribF = cc / (totalCols - 1);
        const tcol = (cc % cols) / cols;
        // A *small* spread around the local value: a wide one shears adjacent
        // columns apart and shreds the sheet into crumpled facets.
        // Lower = tighter to the bones (see Membrane.update).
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
    for (let i = 0; i < 4; i++) {
      const a = LEG_ANCHORS[i];
      const leg = j.legs[i];
      const tuck = a.front ? c.frontLegTuck : c.hindLegTuck;
      const sway = Math.sin(t * (a.front ? 1.1 : 0.85) + i * 1.7) * (0.05 + 0.03 * (1 - tuck));
      const reach = a.front ? c.frontLegReach : 0;

      // 1.60 of hind limb on a 1.47 torso hung a pair of stilts off a barrel:
      // the reference's folded hind leg is about two thirds of the torso's
      // length, tip of the claws to the hip.
      const l0 = a.front ? 0.30 : 0.48;
      const l1 = a.front ? 0.27 : 0.44;
      const l2 = a.front ? 0.18 : 0.25;

      // the chain starts pointing straight down (-pi/2); positive = swings forward.
      // tucking folds the knee so the shin tucks back under the belly.
      const DOWN = -Math.PI / 2;
      // the hind thigh hangs forward of the hip, as the reference's haunch
      // does; both pairs sit back a little when tucked
      const swing = (a.front ? 0.10 : 0.20) + reach * 0.70 + sway * 0.35;
      // A *hanging* hind leg is a shallow Z: the thigh drops forward, the shin
      // comes back under the belly and the foot points down. The old low-tuck
      // values (knee 1.15 back, ankle 0.55 the same way) folded it into a
      // squat, so with the new loose hind tuck the whole limb sat inside the
      // chest's own silhouette and read as an orange patch on the belly.
      const thigh = DOWN + lerp(swing, swing + 0.34, tuck);
      const knee = lerp(0.62, 2.35, tuck) + reach * 0.30 + sway * 0.9;
      const ankle = lerp(0.40, -0.95, tuck) - reach * 0.55 - sway * 0.7;

      const links = [
        { len: l0 * F, x: thigh, y: a.side * sway * 0.25, z: a.side * (0.16 + 0.10 * tuck) },
        { len: l1 * F, x: knee, y: a.side * sway * 0.2, z: 0 },
        { len: l2 * F, x: ankle, y: 0, z: 0 },
      ];
      const chain = walkChain(a.pos.clone().add(_v1.set(0, -0.06, 0)), IDENT_Q, links, null);
      for (let k = 0; k < 4; k++) leg.joints[k].copy(chain.pos[Math.min(k, chain.pos.length - 1)]);
      const footQ = chain.quat[chain.quat.length - 1];
      for (let k = 0; k < 3; k++) {
        leg.claws[k].pos.copy(leg.joints[3]);
        leg.claws[k].quat.copy(footQ);
      }
    }
  }
}
