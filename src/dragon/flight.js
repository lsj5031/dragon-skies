import * as THREE from 'three';
import { clamp, lerp, smoothstep, damp, dampAngle, wave, wave01, wander } from './util.js';

/**
 * Flight behaviour.
 *
 * The dragon is never on rails. A slow wander generator decides what it roughly
 * wants to do (climb, glide, swoop the water, bank a turn), a coordinated-turn
 * model converts that into bank, pitch and turn rate, and a wing-beat generator
 * translates altitude error into strokes. Every channel is spring smoothed, so
 * the animal drifts from one intent to the next instead of switching.
 */

export const MODE = {
  SOAR: 'soar',
  CLIMB: 'climb',
  GLIDE: 'glide',
  SWOOP: 'swoop',
  CRUISE: 'cruise',
  PERCH: 'perched',
};

const _e = new THREE.Euler();

export function createControls(overrides = {}) {
  return Object.assign({
    // root
    yaw: 0, pitch: 0, roll: 0,
    // neck / head
    neckArch: 0.15, neckExtend: 0.2, neckPitch: 0, neckYaw: 0, neckRoll: 0,
    headPitch: 0, headYaw: 0, headRoll: 0, jaw: 0.12,
    torsoArch: 0, torsoYaw: 0,
    // tail
    tailCurve: 0.2, tailYaw: 0, tailPitch: 0, tailRoll: 0, tailLash: 0.2,
    // legs
    // the folded, claws-forward carriage of the painting's flight pose
    frontLegTuck: 0.80, hindLegTuck: 0.62, frontLegReach: 0,
    // wings
    flapPhase: 0, flapAmp: 0.12, flapOffset: 0, wingSpread: 1, wingSweep: 0,
    wingDihedral: 0.16, wingLift: 0, wingTwist: 0, wingFold: 0, wingAsym: 0,
    // meta
    alertness: 0.3,
  }, overrides);
}

/**
 * Manual-flight thrust trim. Cruise equilibrium scales as cbrt(thrust), so
 * 4.5 vs 3.0 raises the player's level cruise ~14% (14.3 -> 16.3 m/s) and
 * sprint ~15% (19.1 -> 21.9), while autopilot and the 34 m/s cap stay put.
 */
const PLAYER_THRUST = 4.5;

export class FlightController {
  constructor({
    seed = 1,
    start = new THREE.Vector3(0, 46, 0),
    heading = 0,
    scale = 1,
    behaviour = 'wander',   // 'wander' | 'circle'
    circleRadius = 260,
    circleCenter = new THREE.Vector3(),
    speed = 21,
    ground = null,          // (x,z) -> terrain height, for clearance and perching
    collision = null,       // solid-world resolver (src/world/collision.js)
  } = {}) {
    this.ground = ground;
    this.collision = collision;
    this.seed = seed;
    this.behaviour = behaviour;
    this.circleRadius = circleRadius;
    this.circleCenter = circleCenter.clone();
    this.scale = scale;

    this.position = start.clone();
    this.heading = heading;              // yaw, radians
    this.pitch = 0;                      // nose-up positive
    this.roll = 0;
    this.speed = speed;
    this.verticalSpeed = 0;
    this.turnRate = 0;
    this.quaternion = new THREE.Quaternion();

    this.targetAlt = start.y;
    this.mode = MODE.SOAR;
    this.modeT = 0;
    this.nextModeIn = 3 + wander(seed * 5.1, seed) * 6;
    this.flapPhase = wave01(seed, seed + 3) * Math.PI * 2;
    this.burst = 0;
    this.t = seed * 13.7;

    this.maxBank = 0.46;
    this.maxPitch = 0.42;
    this.maxTurn = 0.26;
    /** live player intent, injected by the input layer */
    this.input = { turn: 0, pitch: 0, sprint: false, manual: false };
    this.manualBlend = 0;
    /** action layer hooks: how hard the dragon is breathing fire / roaring */
    this.fire = 0;
    this.roaring = false;
    this.perched = false;
    this.perchY = 0;
    this.landing = null;
    this.arrivalRevision = 0;
    // Bounded opt-in: finite nearby supports and their actual triangle normal.
    this.finiteSupportLanding = false;
    this.controls = createControls();
    this._target = createControls();
    this.wingScale = 3.4 * scale;   // metres of half-span, used for beat frequency
  }

  /** A direct arrival starts a neutral flight, not the old bank/perch/pose. */
  arrive(position, heading) {
    this.arrivalRevision++;
    this.position.copy(position);
    this.heading = heading;
    this.speed = 16;
    this.pitch = this.roll = this.verticalSpeed = this.turnRate = this.burst = 0;
    this.perched = false;
    this.landing = null;
    this.mode = MODE.CRUISE;
    this.modeT = 0;
    this.nextModeIn = 10;
    this.targetAlt = position.y;
    this.manualBlend = 1;
    this.manualClimb = 0;
    this.fire = 0;
    this.roaring = false;
    Object.assign(this.controls, createControls({ flapPhase: this.flapPhase }));
    Object.assign(this._target, this.controls);
    return this._snapshot();
  }

  /** ask the animal for a few powerful beats (keyboard Space) */
  flapBurst(duration = 2.4) {
    this.burst = Math.max(this.burst, duration);
    if (this.mode !== MODE.SWOOP) this.mode = MODE.CLIMB;
  }

  /** re-roll the wander phases so the animal takes a different mood (keyboard N) */
  reseed(seed = this.seed + 3.1) {
    this.seed = seed;
    this.nextModeIn = 0.2;
    this.mode = MODE.SOAR;
    this.turnRate *= 0.4;
    this.targetAlt = this.position.y;
  }

  /** let the ground/water decide: yank up if we are skimming */
  _floor() {
    if (!this.ground) return 11;
    const heightAt = (x, z) => {
      if (!this.collision?.flightClearanceHeight) return this._groundAt(x, z);
      const height = this.collision.flightClearanceHeight(this, x, z);
      return Number.isFinite(height) ? height : this.ground(x, z);
    };
    const here = heightAt(this.position.x, this.position.z);
    const ahead = heightAt(
      this.position.x + Math.sin(this.heading) * 36,
      this.position.z + Math.cos(this.heading) * 36
    );
    return Math.max(5, here + 9, ahead + 8);
  }

  _groundAt(x, z) {
    const support = this.collision?.contactHeight?.(x, z, this.position.y);
    if (Number.isFinite(support)) return support;
    return this.ground ? this.ground(x, z) : -40;
  }

  /** land on the first patch of ground ahead, or take off if already perched */
  requestLand() {
    if (this.perched) return 'takeoff';
    if (this.landing) { this.landing = null; return 'cancelled'; }
    const here = this._groundAt(this.position.x, this.position.z);
    if (here < 1.2) return 'water';

    // look ahead in a fan for the flattest patch: landing on a 45-degree scree
    // slope leaves the dragon standing in the hillside
    let best = null;
    const distances = this.finiteSupportLanding ? [0, 4, 8, 12, 24, 36, 48, 60, 72, 84, 96] :
      [24, 36, 48, 60, 72, 84, 96];
    for (const d of distances) {
      for (let a = -0.8; a <= 0.81; a += 0.2) {
        const ang = this.heading + a;
        const x = this.position.x + Math.sin(ang) * d;
        const z = this.position.z + Math.cos(ang) * d;
        const g = this._groundAt(x, z);
        if (g < 1.5) continue;
        let steep = 0;
        for (const [dx, dz] of [[7, 0], [-7, 0], [0, 7], [0, -7]]) {
          steep = Math.max(steep, Math.abs(this._groundAt(x + dx, z + dz) - g));
        }
        const cost = steep * 2 + Math.abs(a) * 6 + (d - 24) * 0.10;
        if (!best || cost < best.cost) best = { x, z, g, cost };
      }
    }
    if (!best) return 'water';
    this.landing = { x: best.x, z: best.z, y: best.g, t: 0 };
    this.mode = MODE.GLIDE;
    return 'landing';
  }

  cancelLanding() {
    this.landing = null;
    if (!this.perched) this.mode = MODE.CLIMB;
  }

  takeOff() {
    this.perched = false;
    this.landing = null;
    this.mode = MODE.CLIMB;
    this.burst = 3.0;
    this.speed = Math.max(this.speed, 13);
    this.flapPhase = 0;
    this.nextModeIn = 5;
  }

  perch() {
    this.perched = true;
    this.landing = null;
    this.mode = MODE.PERCH;
    // stand on the highest ground under the body so a slope does not swallow the feet
    let top = this._groundAt(this.position.x, this.position.z);
    for (const [dx, dz] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) {
      top = Math.max(top, this._groundAt(this.position.x + dx, this.position.z + dz));
    }
    this.perchY = top;
    // Keep the approach continuous; only upward ground recovery is immediate.
    // The perched update settles height and pitch alongside the folding rig.
    this.roll = 0;
    this.speed = 0;
    this.verticalSpeed = 0;
    this.turnRate = 0;
  }

  /** shared tail of every state path */
  _snapshot() {
    // The sign of the roll is not cosmetic. The rig faces +Z, so its left wing
    // runs along local +X and a positive rotation *about that same +Z* lifts the
    // left wing: `+roll` is a right bank. But `roll` here is driven by the turn
    // rate, and a positive heading rate is a left turn (forward is
    // (sin h, cos h)). Building the quaternion with +roll therefore banked the
    // animal away from every turn — it skidded left while leaning right, which
    // is what made the controls read as unpredictable. Negative roll about the
    // forward axis drops the +X wing into a left bank, matching the turn.
    _e.set(-this.pitch, this.heading, -this.roll, 'YXZ');
    this.quaternion.setFromEuler(_e);
    const c = this.controls;
    writeRootControls(c, this);
    this.state = {
      position: this.position,
      quaternion: this.quaternion,
      speed: this.speed,
      roll: this.roll,
      pitch: this.pitch,
      heading: this.heading,
      mode: this.mode,
      flapPhase: c.flapPhase,
      flapAmp: c.flapAmp,
      altitude: this.position.y,
      perched: this.perched,
    };
    return this.state;
  }

  _ease(dt, lambda = 6) {
    const c = this.controls, g = this._target;
    for (const k of [
      'neckArch', 'neckExtend', 'neckPitch', 'neckYaw', 'neckRoll',
      'headPitch', 'headYaw', 'headRoll', 'jaw', 'torsoArch', 'torsoYaw',
      'tailCurve', 'tailYaw', 'tailPitch', 'tailRoll', 'tailLash',
      'frontLegTuck', 'hindLegTuck', 'frontLegReach',
      'wingSpread', 'wingSweep', 'wingDihedral', 'wingLift', 'wingTwist', 'wingFold',
    ]) c[k] = damp(c[k], g[k], lambda, dt);
  }

  /** wings cupped, legs reaching for the ground */
  _landingUpdate(dt) {
    this.t += dt;
    const L = this.landing;
    const c = this.controls, g = this._target;
    L.t += dt;

    const dx = L.x - this.position.x, dz = L.z - this.position.z;
    const dist = Math.hypot(dx, dz);
    if (!(this.finiteSupportLanding && dist < 4))
      this.heading = dampAngle(this.heading, Math.atan2(dx, dz), 1.5, dt);
    this.speed = damp(this.speed, clamp(dist * 0.45, 7, 15), 1.2, dt);

    const groundY = this._groundAt(this.position.x, this.position.z);
    const targetY = Math.max(groundY, L.y) + Math.max(2.0, this.collision?.radius ?? 0) + 0.002;
    this.pitch = damp(this.pitch, clamp((targetY - this.position.y) * 0.09, -0.78, 0.3), 2.4, dt);
    this.roll = damp(this.roll, 0, 2.2, dt);
    if (dist < 18) this.speed = damp(this.speed, 5.5, 1.8, dt);
    const finalDescent = this.finiteSupportLanding && dist < 4;
    if (finalDescent) this.speed = damp(this.speed, 0, 8, dt);

    const cp = Math.cos(this.pitch);
    this.position.x += Math.sin(this.heading) * cp * this.speed * dt;
    this.position.z += Math.cos(this.heading) * cp * this.speed * dt;
    this.position.y += Math.sin(this.pitch) * this.speed * dt;
    if (finalDescent) this.position.y = damp(this.position.y, targetY, 1.8, dt);
    // a building in the approach path is solid too
    if (this.collision) this.collision.resolve(this, dt);

    g.flapAmp = 0.16 + 0.10 * Math.sin(this.t * 7);
    g.flapOffset = 0;
    g.wingSpread = 0.82; g.wingFold = 0.2; g.wingDihedral = 0.30; g.wingSweep = 0.16;
    g.frontLegTuck = 0.02; g.hindLegTuck = 0.18; g.frontLegReach = 0.55;
    g.neckExtend = 0.5; g.neckArch = 0.12; g.neckPitch = 0.05;
    g.headPitch = 0.04; g.headYaw = 0; g.headRoll = 0;
    g.jaw = 0.2 + this.fire * 0.75;
    g.torsoArch = 0.05; g.torsoYaw = 0;
    g.tailCurve = 0.42; g.tailYaw = 0; g.tailPitch = 0.05; g.tailRoll = 0; g.tailLash = 0.2;
    this._ease(dt, 5);
    c.flapAmp = damp(c.flapAmp, 0.2, 3, dt);
    c.flapPhase = (c.flapPhase + dt * 2.2) % (Math.PI * 2);

    if (dist < 16 && this.position.y - groundY < 4.8) this.perch();
    else if (L.t > 20) { this.landing = null; this.mode = MODE.CLIMB; }
    return this._snapshot();
  }

  _perchedUpdate(dt) {
    this.t += dt;
    const t = this.t;
    const c = this.controls, g = this._target;
    g.flapAmp = 0.02;
    g.flapOffset = 0;
    g.wingSpread = 0.34; g.wingFold = 0.97; g.wingSweep = 0.44;
    g.wingDihedral = -0.06; g.wingLift = 0; g.wingTwist = 0; g.wingAsym = 0;
    g.frontLegTuck = 0.02; g.hindLegTuck = 0.02; g.frontLegReach = 0.5;
    g.neckExtend = 0.32; g.neckArch = 0.62; g.neckPitch = 0.16; g.neckYaw = 0; g.neckRoll = 0;
    g.headPitch = -0.4 + Math.sin(t * 0.37) * 0.06;
    g.headYaw = Math.sin(t * 0.26) * 0.5;
    g.headRoll = 0;
    g.jaw = 0.09 + 0.05 * (0.5 + 0.5 * Math.sin(t * 1.4)) + this.fire * 0.8;
    g.torsoArch = 0.07; g.torsoYaw = 0;
    // Cancel the airborne rest arc while standing; retain a low, live S-curve.
    g.tailCurve = -0.20; g.tailYaw = Math.sin(t * 0.33) * 0.24;
    g.tailPitch = -0.48; g.tailRoll = 0; g.tailLash = 0.12;
    this._ease(dt, 4.5);
    c.flapAmp = damp(c.flapAmp, 0.02, 4, dt);
    c.alertness = damp(c.alertness, 0.3, 2, dt);

    const surface = this.collision ? (x, z) => this._groundAt(x, z) : null;
    let pitch = 0.02, roll = 0;
    if (surface) {
      const x = this.position.x, z = this.position.z;
      const sx = Math.sin(this.heading), sz = Math.cos(this.heading);
      const fore = surface(x + sx, z + sz), aft = surface(x - sx, z - sz);
      const left = surface(x + sz, z - sx), right = surface(x - sz, z + sx);
      if ([fore, aft, left, right].every(Number.isFinite)) {
        pitch += Math.atan2(fore - aft, 2);
        roll = -Math.atan2(left - right, 2);
      }
    }
    if (this.finiteSupportLanding) {
      this.collision?.alignExactLimbSupport?.(this);
      const support = this.collision?.contactSurface?.(this.position.x, this.position.z, this.position.y);
      if (support) {
        const n = support.normal, sx = Math.sin(this.heading), sz = Math.cos(this.heading);
        pitch = Math.atan2(-(n.x * sx + n.z * sz), n.y);
        roll = Math.atan2(n.x * sz - n.z * sx, n.y);
      }
    }
    this.pitch = damp(this.pitch, pitch, 4.5, dt);
    this.roll = damp(this.roll, roll, 4.5, dt);
    this.speed = 0;
    this.verticalSpeed = 0;
    // The posed rig owns support height. A fixed root floor cannot account for
    // different fore/hind reach, the chest pivot, or rendered terrain slopes.
    return this._snapshot();
  }

  /**
   * Own airborne control/target history. Steering and environment integration
   * stay outside this unit: evaluate requires their post-dynamics context.
   */
  captureControlEvaluation() {
    if (this.perched || this.landing)
      throw new TypeError('Control replay requires airborne flight without landing');
    const controls = { ...this.controls }, target = { ...this._target };
    const owned = { t: this.t, seed: this.seed, behaviour: this.behaviour,
      burst: this.burst, flapPhase: this.flapPhase, fire: this.fire,
      input: { sprint: this.input.sprint } };
    return Object.freeze({
      metadata: Object.freeze({ stage: 'airborne posture targets and smoothing',
        time: owned.t, rootDynamics: false, meshHistory: false }),
      evaluate(dt, context) {
        const numeric = ['manualBlend', 'roll', 'pitch', 'turnRate', 'heading', 'altErr'];
        if (!Number.isFinite(dt) || dt < 0)
          throw new TypeError('Control replay dt must be finite and nonnegative');
        if (!context || typeof context !== 'object' || Array.isArray(context) ||
          Object.keys(context).some(key => !['mode', ...numeric].includes(key)) ||
          !numeric.every(key => Number.isFinite(context[key])) ||
          ![MODE.SOAR, MODE.CLIMB, MODE.GLIDE, MODE.SWOOP, MODE.CRUISE].includes(context.mode))
          throw new TypeError('Control replay requires complete finite post-dynamics context');
        const frame = { ...owned, ...context, t: owned.t + dt,
          burst: owned.burst > 0 ? owned.burst - dt : owned.burst };
        const c = { ...controls }, g = { ...target };
        writeAirborneControls(frame, c, g, dt, context.altErr);
        writeRootControls(c, frame);
        return { controls: c, target: g, time: frame.t };
      },
    });
  }
  /**
   * Replay one airborne step from owned flight state. The caller supplies the
   * environment for each evaluation; collision maps and mesh histories are not
   * captured. In particular, this does not replay accepted-pose/support trials.
   */
  captureAirborneEvaluation() {
    if (this.perched || this.landing || this.finiteSupportLanding)
      throw new TypeError('Airborne replay excludes landing, perched and finite-support trials');
    const owned = copyAirborneFlight(this);
    return Object.freeze({
      metadata: Object.freeze({ rootDynamics: true, controls: true,
        environment: 'explicit per evaluation', collisionHistory: false, meshHistory: false }),
      evaluate(dt, environment) {
        if (!Number.isFinite(dt) || dt < 0)
          throw new TypeError('Airborne replay dt must be finite and nonnegative');
        if (!environment || typeof environment !== 'object' || Array.isArray(environment) ||
          Object.keys(environment).some(key => !['ground', 'collision'].includes(key)) ||
          !Object.hasOwn(environment, 'ground') || !Object.hasOwn(environment, 'collision') ||
          (environment.ground !== null && typeof environment.ground !== 'function') ||
          (environment.collision !== null && (typeof environment.collision !== 'object' ||
            typeof environment.collision.resolve !== 'function')))
          throw new TypeError('Airborne replay requires explicit ground and collision providers, or null');
        const flight = copyAirborneFlight(owned);
        flight.ground = environment.ground;
        flight.collision = environment.collision;
        flight.collision?.beginStep?.(flight);
        if (flight.perched || flight.landing || flight.finiteSupportLanding)
          throw new TypeError('Airborne replay environment changed the supported flight state');
        flight.update(dt);
        if (flight.perched || flight.landing || flight.finiteSupportLanding)
          throw new TypeError('Airborne replay environment changed the supported flight state');
        return flight;
      },
    });
  }
  update(dt) {
    if (this.perched) return this._perchedUpdate(dt);
    if (this.landing) return this._landingUpdate(dt);
    this.t += dt;
    const t = this.t, s = this.seed;
    const c = this.controls;
    const g = this._target;

    // ------------------------------------------------------------ intent
    this.modeT += dt;
    this.nextModeIn -= dt;
    if (this.burst > 0) this.burst -= dt;

    // ---- player intent takes over the steering when keys are held
    // Neutral course hold after release, then an exponential handoff:
    // after 0.6s of decay, exp(-4.2 * 0.6) = 0.0805.
    const inGrace = !this.input.manual && (this.input.held ?? Infinity) < 1.6;
    const man = this.input.manual || inGrace;
    this.manualBlend = damp(this.manualBlend, man ? 1 : 0, man ? 3.2 : 4.2, dt);
    this.manualFlight = this.manualBlend > 0.02;
    const finiteBlocked = this.collision?.finiteFlightBlocked?.(this, dt);

    if (this.behaviour === 'circle') {
      // distant dragons just wheel around, wings mostly locked
      this.mode = MODE.SOAR;
      const ang = Math.atan2(this.position.x - this.circleCenter.x, this.position.z - this.circleCenter.z);
      const want = ang + 0.9;
      const err = ((want - this.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      this.turnRate = damp(this.turnRate, clamp(err * 0.9, -0.35, 0.35), 1.4, dt);
      this.targetAlt = this.circleCenter.y + Math.sin(t * 0.13 + s) * 26;
    } else {
      if (!man && this.nextModeIn <= 0 && this.mode !== MODE.SWOOP) {
        this._pickMode();
        this.nextModeIn = 4.5 + wander(t * 0.31, s + 5) * 7;
        this.modeT = 0;
      }
      // swoops end on their own
      if (this.mode === MODE.SWOOP && (this.modeT > 6.5 || this.position.y < this._floor() + 5)) {
        this.mode = MODE.CLIMB;
        this.modeT = 0;
        this.nextModeIn = 5;
      }
      // while the player is flying, the keys pick the posture the same way the
      // autopilot's moods do — the wing shaping code is shared
      if (man) {
        const p = this.input.pitch;
        this.mode = p > 0.4 ? MODE.CLIMB : p < -0.4 ? MODE.SWOOP : this.input.sprint ? MODE.GLIDE : MODE.CRUISE;
        this.nextModeIn = 2.5;
      }
      // A finite-support safety climb owns the actual flight mode as well as
      // pitch. Do not fly ascent with dive thrust, posture and altitude target.
      if (finiteBlocked || (this.pitch > 0 && this.collision?.usesFiniteFlightClearance?.(this)))
        this.mode = MODE.CLIMB;

      // the wander: a slow sine-driven steering intent plus a home attraction
      const home = this.position.clone().setY(0);
      const homeDist = home.length();
      const homePull = smoothstep(420, 900, homeDist) * 1.0;
      // steering intent: one slow handedness term, one wander term, plus a pull
      // back toward the middle of the world when we drift too far out
      const wanderTurn =
        Math.sin(t * 0.037 + s) * 0.20 +
        (wander(t * 0.23, s + 1.3) - 0.5) * 0.52 +
        homePull * (((Math.atan2(-home.x, -home.z) - this.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      const wantTurn = inGrace ? 0 : lerp(wanderTurn, this.input.turn * this.maxTurn, this.manualBlend);
      this.turnRate = damp(this.turnRate, clamp(wantTurn, -this.maxTurn, this.maxTurn), inGrace ? 5 : man ? 2.1 : 0.42, dt);
      this.targetAlt = this._altitudeTarget(t);
    }

    // the player's pitch axis drives the climb intent directly
    const holdTurn = this.manualBlend > 0.02 && Math.abs(this.input.turn) > 0.1 && Math.abs(this.input.pitch) < 0.05 && !this.input.sprint;
    if (this.manualBlend > 0.02) {
      const wanted = this.input.pitch * 1.15 + (this.input.sprint ? -0.5 : holdTurn ? 0.18 : 0);
      this.manualClimb = lerp(this.manualClimb ?? 0, wanted, 1 - Math.exp(-(holdTurn ? 5.0 : 3.2) * dt));
    } else {
      this.manualClimb = null;
    }

    // ------------------------------------------------------------ altitude / mode shaping
    const alt = this.position.y;
    let climb;
    switch (this.mode) {
      case MODE.CLIMB: climb = 1.0; break;
      case MODE.GLIDE: climb = -0.72; break;
      case MODE.SWOOP: climb = -1.6; break;
      case MODE.CRUISE: climb = 0.06; break;
      default: climb = 0.22; break;
    }
    const altErr = clamp((this.targetAlt - alt) * 0.045, -1.2, 1.2);
    let wantClimb = climb + altErr * 1.25;
    if (this.manualClimb !== null && this.manualClimb !== undefined) {
      wantClimb = this.manualClimb;
    }

    // hard floor: never kiss the water unless we mean to
    if (alt < this._floor() + 8 || finiteBlocked)
      wantClimb = Math.max(wantClimb, 1.25);
    if (this.position.x * this.position.x + this.position.z * this.position.z > 1500 * 1500) wantClimb = Math.max(wantClimb, 0.5);

    // ------------------------------------------------------------ coordinated turn
    const bankTarget = clamp(this.turnRate * 1.55 + (inGrace ? 0 : wave(t * 0.19, s + 8) * 0.05), -this.maxBank, this.maxBank);
    this.roll = damp(this.roll, bankTarget, inGrace ? 4.5 : 1.15, dt);

    // yaw rate from the bank (a real coordinated turn) plus a little rudder
    const yawRate = clamp((9.81 * Math.tan(clamp(this.roll, -1.2, 1.2))) / Math.max(9, this.speed), -0.34, 0.34);
    this.heading += yawRate * dt + this.turnRate * 0.10 * dt;

    // pitch from desired climb and the bank (bank bleeds lift -> drop the nose)
    const pitchTarget = clamp(wantClimb * 0.36 - Math.abs(this.roll) * 0.16 * lerp(1, 0.45, this.manualBlend), -0.62, 0.5);
    const pitchRate = holdTurn && this.pitch < pitchTarget ? 4.5 : 1.5;
    this.pitch = damp(this.pitch, pitchTarget, pitchRate, dt);

    // wing-beat adds a small pitch oscillation and a lift pulse, like a real bird
    const beat = Math.cos(this.flapPhase);

    // ------------------------------------------------------------ speed
    // a player tuck is not the same as a low flap amplitude: folded wings keep
    // their glide thrust and shed a lot of form drag, otherwise `Shift` would
    // slow the animal down by starving the very thrust that makes it fast
    const tuck = this.manualBlend > 0.02 && this.input.sprint ? 1 : 0;
    const drag = 0.00075 * this.speed * this.speed * 14
      * (this.manualBlend > 0.5 && this.mode === MODE.SWOOP ? 0.82 : 1)
      * lerp(1, 0.62, tuck);
    const thrust = (this.mode === MODE.SWOOP ? 3.5 : 12.5)
      * lerp(lerp(0.55, 1.0, clamp(c.flapAmp * 1.4, 0, 1)), 0.9, tuck)
      * (tuck ? 1.35 : 1)
      // At level cruise thrust balances 0.0105 * v^3. The base thrust sustains
      // ~9.9 m/s on autopilot; the manual trim (PLAYER_THRUST) is what the
      // player feels, and 4.5 puts that equilibrium at ~16.3 m/s.
      * lerp(1, PLAYER_THRUST, this.manualBlend);
    const gravity = 9.81 * Math.sin(this.pitch) * 0.55;
    this.speed += (thrust / Math.max(6, this.speed) - drag / Math.max(6, this.speed) * this.speed - gravity) * dt * 3.2;
    this.speed = clamp(this.speed, 8.5, 34);

    // ------------------------------------------------------------ integrate position
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    this.verticalSpeed = this.speed * sp + Math.sin(this.flapPhase) * c.flapAmp * 1.7;
    const fwd = new THREE.Vector3(Math.sin(this.heading) * cp, sp, Math.cos(this.heading) * cp);
    this.position.addScaledVector(fwd, this.speed * dt);
    // each beat lifts and drops the body a little — a bob, not a pogo
    this.position.y += Math.sin(this.flapPhase) * c.flapAmp * 1.7 * dt;

    // terrain is not a suggestion: if a ridge rose under us, ride over it
    const gh = this._groundAt(this.position.x, this.position.z);
    if (!this.collision?.handlesTerrain?.(this) && this.position.y < gh + 5.5) {
      this.position.y = gh + 5.5;
      this.pitch = Math.max(this.pitch, 0.16);
      this.verticalSpeed = Math.max(0, this.verticalSpeed);
    }
    // buildings and rock spires are not in the height field: keep the body
    // out of the solid world and slide along it (src/world/collision.js)
    if (this.collision) this.collision.resolve(this, dt);

    writeAirborneControls(this, c, g, dt, altErr);

    return this._snapshot();
  }

  _altitudeTarget(t) {
    // Altitudes are above the ground, not above sea level: the spine reaches
    // 200 m, and an absolute 42 m target would put the animal inside it.
    const base = Math.max(0, this._groundAt(this.position.x, this.position.z));
    if (this.mode === MODE.SWOOP) return this._floor() + 3;
    if (this.mode === MODE.GLIDE) return base + 26 + wave(t * 0.06, this.seed + 2) * 10;
    if (this.mode === MODE.CLIMB) return base + 78 + wave(t * 0.05, this.seed + 3) * 12;
    return base + 42 + wave(t * 0.043, this.seed + 1) * 26;
  }

  _pickMode() {
    const r = wander(this.t * 0.19, this.seed + 11);
    const alt = this.position.y;
    if (r > 0.70 && alt > 34 && this.mode !== MODE.SWOOP) this.mode = MODE.SWOOP;
    else if (r > 0.58) this.mode = MODE.GLIDE;
    else if (r > 0.44) this.mode = MODE.CLIMB;
    else if (r > 0.33) this.mode = MODE.CRUISE;
    else this.mode = MODE.SOAR;
  }
}

function copyAirborneFlight(source) {
  const copy = new FlightController();
  for (const key of [
    'seed', 'behaviour', 'circleRadius', 'scale', 'heading', 'pitch', 'roll',
    'speed', 'verticalSpeed', 'turnRate', 'targetAlt', 'mode', 'modeT',
    'nextModeIn', 'flapPhase', 'burst', 't', 'maxBank', 'maxPitch', 'maxTurn',
    'manualBlend', 'manualFlight', 'manualClimb', 'fire', 'roaring',
    'perched', 'perchY', 'arrivalRevision', 'finiteSupportLanding', 'wingScale',
  ]) copy[key] = source[key];
  copy.position.copy(source.position);
  copy.quaternion.copy(source.quaternion);
  copy.circleCenter.copy(source.circleCenter);
  copy.controls = { ...source.controls };
  copy._target = { ...source._target };
  copy.input = { ...source.input };
  if (source.state) copy.state = { ...source.state,
    position: copy.position, quaternion: copy.quaternion };
  return copy;
}
function writeRootControls(c, frame) {
  c.yaw = frame.heading;
  c.pitch = frame.pitch;
  c.roll = frame.roll;
}

function writeAirborneControls(frame, c, g, dt, altErr) {
  const t = frame.t, s = frame.seed;
  // ------------------------------------------------------------ wing beat
  const wantAmp =
    frame.burst > 0 ? 1.05 :
    frame.mode === MODE.CLIMB ? 0.95 :
    frame.mode === MODE.CRUISE ? 0.42 :
    frame.mode === MODE.SWOOP ? 0.22 :
    frame.mode === MODE.GLIDE ? 0.08 :
    0.14 + 0.6 * clamp(altErr, 0, 1);
  // sprinting on the player's orders means locked wings
  const ampWanted = frame.manualBlend > 0.02 && frame.input.sprint ? 0.05 :
    wantAmp + Math.abs(frame.roll) * 0.32 * frame.manualBlend;
  const amp = damp(g.flapAmp, clamp(ampWanted, 0.04, 1.15), frame.manualBlend > 0.4 ? 2.4 : 1.1, dt);

  // heavy animal: slow beats, and the bigger the amplitude the slower
  const freq = lerp(0.30, 0.78, clamp(amp * 1.2, 0, 1)) * (frame.behaviour === 'circle' ? 0.7 : 1);
  // asymmetric stroke: quick drive down, patient recovery
  const warp = 1 + 0.55 * Math.sin(frame.flapPhase) * clamp(amp, 0, 1);
  g.flapPhase = (g.flapPhase + Math.PI * 2 * freq * warp * dt) % (Math.PI * 2);

  // ------------------------------------------------------------ posture targets
  const alert = clamp(amp * 0.4 + (frame.mode === MODE.SWOOP ? 0.9 : 0) + Math.abs(frame.turnRate) * 0.5, 0, 1);
  g.alertness = alert;

  if (frame.behaviour === 'circle') {
    g.neckExtend = 0.72; g.neckArch = -0.15;
    g.headPitch = -0.02; g.headYaw = wave(t * 0.07, s) * 0.18;
    g.jaw = 0.34;
    g.tailCurve = 0.1 + wave(t * 0.11, s + 2) * 0.2;
    g.tailLash = 0.25;
    g.tailYaw = -frame.roll * 0.35;
    g.wingSpread = 0.94;
    g.wingDihedral = 0.22 + wave(t * 0.09, s + 4) * 0.06;
    g.wingSweep = -0.05;
  } else {
    const diving = frame.mode === MODE.SWOOP;
    const climbing = frame.mode === MODE.CLIMB;

    // neck: stretched hunting posture when diving, gathered when soaring
    g.neckExtend = damp(g.neckExtend, diving ? 0.95 : climbing ? 0.35 : 0.55, 0.8, dt);
    g.neckArch = damp(g.neckArch, diving ? -0.35 : climbing ? 0.45 : 0.1 + wave(t * 0.09, s + 1) * 0.2, 0.7, dt);
    g.neckPitch = damp(g.neckPitch, diving ? -0.16 : climbing ? 0.10 : 0, 1.2, dt);
    g.neckYaw = damp(g.neckYaw, -frame.turnRate * 0.55 + wave(t * 0.17, s + 2) * 0.09, 1.0, dt);

    // head: looks where it is going, with a slow scan
    const headAim = diving ? 0.10 - frame.pitch * 0.25 : -frame.pitch * 0.35 + wave(t * 0.12, s + 3) * 0.05;
    // A pose offset belongs in the target, not a per-step accumulation:
    // subtracting 0.1 each 120Hz step spun a sustained breath through the neck.
    g.headPitch = damp(g.headPitch, headAim - frame.fire * 0.10, 1.4, dt);
    g.headYaw = damp(g.headYaw, -frame.turnRate * 0.9 + wave(t * 0.11, s + 6) * 0.22, 0.9, dt);
    g.headRoll = damp(g.headRoll, -frame.roll * 0.35, 1.1, dt);

    // jaw: wide open on the dive, idling half open the rest of the time
    g.jaw = damp(g.jaw, diving ? 0.9 : climbing ? 0.30 : 0.42 + wave01(t * 0.23, s + 9) * 0.16, 1.6, dt);
    // fire needs the mouth wide, and a touch of head-up so the jet clears the jaw
    if (frame.fire > 0.01) {
      g.jaw = Math.max(g.jaw, 0.6 + 0.4 * frame.fire);
    }

    // torso keels with the bank, arches under load
    g.torsoArch = damp(g.torsoArch, clamp(-frame.roll * 0.5, -0.5, 0.5) + (climbing ? 0.25 : diving ? -0.3 : 0), 1.0, dt);
    g.torsoYaw = damp(g.torsoYaw, frame.turnRate * 0.15, 1.0, dt);

    // tail: the rudder and counterweight
    g.tailCurve = damp(g.tailCurve, diving ? -0.45 : climbing ? 0.5 : 0.15 + wave(t * 0.1, s + 4) * 0.25, 0.7, dt);
    g.tailPitch = damp(g.tailPitch, -frame.pitch * 0.5 + (climbing ? 0.2 : 0), 1.0, dt);
    g.tailYaw = damp(g.tailYaw, -frame.turnRate * 1.5 - frame.roll * 0.25, 1.2, dt);
    g.tailLash = damp(g.tailLash, 0.2 + amp * 0.9, 1.0, dt);

    // legs: half tucked in flight, reaching forward on the swoop
    // The painting flies with the hind legs *loose* — thigh, shin and foot
    // hanging in a shallow Z under the belly, claws down — and the forelegs
    // folded tight against the chest. Damping both toward the same middle
    // tuck gave a pair of short blobs on each side and cost the animal its
    // haunches at distance.
    g.frontLegTuck = damp(g.frontLegTuck, diving ? 0.18 : 0.62, 1.0, dt);
    g.hindLegTuck = damp(g.hindLegTuck, diving ? 0.10 : 0.14, 1.0, dt);
    g.frontLegReach = damp(g.frontLegReach, diving ? 0.8 : 0, 1.2, dt);

    // wings: spread for soaring, swept and tucked when diving
    g.wingSpread = damp(g.wingSpread, diving ? 0.80 : frame.mode === MODE.GLIDE ? 0.94 : 1.0, 0.9, dt);
    g.wingSweep = damp(g.wingSweep, diving ? 0.26 : climbing ? -0.05 : 0, 0.8, dt);
    g.wingFold = damp(g.wingFold, diving ? 0.42 : 0, 0.8, dt);
    // 0.11, not 0.18: the wings now carry their own gull bend out at the
    // wrist, so a shoulder dihedral on top of it held them in a 25-degree V
    // from the chase camera — a soaring bird, not the painting's spread wing.
    g.wingDihedral = damp(g.wingDihedral, diving ? -0.05 : climbing ? 0.05 : 0.11 + wave(t * 0.08, s + 5) * 0.04, 0.6, dt);
    g.wingLift = damp(g.wingLift, clamp(altErr * -0.1, -0.12, 0.12), 0.8, dt);
    g.wingTwist = 0;
  }

  g.flapAmp = amp;
  g.flapPhase = g.flapPhase;

  // ------------------------------------------------------------ smoothing
  // everything that is not already sprung gets eased here
  for (const k of [
    'neckArch', 'neckExtend', 'neckPitch', 'neckYaw', 'neckRoll',
    'headPitch', 'headYaw', 'headRoll', 'jaw', 'torsoArch', 'torsoYaw',
    'tailCurve', 'tailYaw', 'tailPitch', 'tailRoll', 'tailLash',
    'frontLegTuck', 'hindLegTuck', 'frontLegReach',
    'wingSpread', 'wingSweep', 'wingDihedral', 'wingLift', 'wingTwist', 'wingFold',
  ]) {
    c[k] = damp(c[k], g[k], 6.0, dt);
  }
  c.alertness = damp(c.alertness, g.alertness, 3, dt);
  c.flapAmp = amp;
  c.flapPhase = g.flapPhase;
  // wings are a beat out of phase in a turn: the inside wing reaches less far
  c.flapOffset = damp(c.flapOffset, clamp(-frame.turnRate * 0.55, -0.35, 0.35), 1.2, dt);
  c.wingAsym = damp(c.wingAsym, clamp(frame.turnRate * 1.2, -1, 1), 1.0, dt);
  c.tailRoll = -frame.roll * 0.4;

}
