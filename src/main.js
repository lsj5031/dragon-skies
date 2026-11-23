import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PAL } from './palette.js';
import { createSky } from './world/sky.js';
import { createCloudLayer } from './world/clouds.js';
import { createOcean } from './world/ocean.js';
import { createRocks, createSurf } from './world/rocks.js';
import { createMap } from './world/map.js';
import { createLandmarks } from './world/landmarks.js';
import { createCollision } from './world/collision.js';
import { createSubjectCamera } from './world/subject-camera.js';
import { createEggs } from './world/eggs.js';
import { createHud } from './ui/hud.js';
import { createActions } from './dragon/actions.js';
import { REGIONS, PLACES } from './world/places.js';
import { createInput } from './dragon/input.js';
import { createTour } from './tour.js';
import { createAudio } from './audio.js';
import { createDragonDisplay } from './dragon/display.js';
import { pickLook } from './look.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const params = new URLSearchParams(location.search);
// One table owns the sun, sky, fog, lights and post chain; ?look=prev,
// ?look=0, ?sun= and ?fx= override it for an A/B capture (src/look.js).
const LOOK = pickLook(Object.fromEntries(params));
const QUALITY = params.get('q') ?? 'high';
const SUN_DIR = new THREE.Vector3(...LOOK.sun.dir).normalize();

const canvas = document.getElementById('scene');
// Rejected coverage remains opt-in. Isolate its canvas-compositing boundary,
// not the authored mask or shading. Context attributes require a fresh page.
const opaqueCoverageContext = import.meta.env.DEV &&
  params.get('jacarandaLOD') === 'author-material' && params.get('jacarandaAA') === 'coverage' &&
  params.get('jacarandaComposite') === 'opaque-context';
const trialContext = opaqueCoverageContext ? canvas.getContext('webgl2', {
  alpha: false, antialias: true, powerPreference: 'high-performance', stencil: false,
}) : null;
const renderer = new THREE.WebGLRenderer({
  canvas,
  ...(trialContext ? { context: trialContext } : {}),
  antialias: true,
  powerPreference: 'high-performance',
  alpha: false,
  stencil: false,
});
// The drawing buffer, not the CSS window, is the cost: 1600x900 at DPR 2 is
// 5.8 MP and holds 60; 2560x1440 at DPR 2 is 14.7 MP and ran 36 fps. Cap the
// buffer and let the ratio fall on a large window, never below 1.
const MAX_BUFFER_PIXELS = QUALITY === 'low' ? 1_440_000 : 5_800_000;
const bufferDpr = () => Math.min(devicePixelRatio, 2,
  Math.max(1, Math.sqrt(MAX_BUFFER_PIXELS / Math.max(1, innerWidth * innerHeight))));
let PIXEL_RATIO = bufferDpr();
// A 120 Hz display mixed 8.3 and 16.6 ms callbacks at 5.8 MP (75 fps average,
// 157/240 frames at 60), which reads as judder. On a heavy buffer, draw every
// N refresh ticks so the cadence is a consistent 60; N follows the observed
// tick below.
let paced60 = innerWidth * innerHeight * PIXEL_RATIO * PIXEL_RATIO > 3_000_000;
renderer.setPixelRatio(PIXEL_RATIO);
renderer.setSize(innerWidth, innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
// ACES at 1.12 put the sea, sand and hide at the top of the shoulder, where a
// 10% change moves 0 px > 24 and every ground pass drowns. 1.12 -> 0.80 moved
// 812,592 px at shot 04 and the frames read deeper on all three cameras.
renderer.toneMappingExposure = LOOK.exposure;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setClearColor(new THREE.Color(PAL.sky.mid));
// The scene's draw calls are then summed across all composer passes, so the
// bench keeps reporting the whole frame rather than the last fullscreen quad.
renderer.info.autoReset = false;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(new THREE.Color(PAL.sky.horizon), LOOK.fog.near, LOOK.fog.far);

const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.5, 12000);
camera.position.set(0, 26, -44);
scene.add(camera);

// ---- grade: one linear-light pass before ACES. Shaped as vignette plus a
// split of cool shadows against warm highlights, so the frame reads as one
// image instead of a set of evenly-lit flat surfaces.
const gradePass = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uVignette: { value: LOOK.grade.vignette },
    uSplit: { value: LOOK.grade.split }, uGamma: { value: LOOK.grade.gamma },
    uGlow: { value: LOOK.glow.strength }, uGlowThreshold: { value: LOOK.glow.threshold },
    uGlowRadius: { value: LOOK.glow.radius }, uRes: { value: new THREE.Vector2(1, 1) } },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uVignette, uSplit, uGamma, uGlow, uGlowThreshold, uGlowRadius;
    uniform vec2 uRes;
    varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      // Scene-referred glow. The pass runs on the half-float HDR buffer, so
      // the sun, glints and cloud rims are still above 1.0 here; a ring in the
      // display pass only sees clipped 1.0 pixels, which is why pass 162's
      // halation was inert. The loop is skipped entirely at strength 0.
      if (uGlow > 0.0) {
        vec3 glow = vec3(0.0);
        float wsum = 0.0;
        for (int i = 0; i < 12; i++) {
          float a = float(i) * 2.39996323;
          float r = mix(0.35, 1.0, fract(float(i) * 0.6180339)) * uGlowRadius;
          vec3 s = texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * r / uRes).rgb;
          float sl = dot(s, vec3(0.2126, 0.7152, 0.0722));
          float k = smoothstep(uGlowThreshold, uGlowThreshold * 1.45, sl);
          glow += s * k;
          wsum += k;
        }
        glow /= max(wsum, 1.0);
        c += glow * vec3(1.04, 0.985, 0.93) * uGlow;
      }
      // Mid-tone contrast in linear light, before ACES. 1.0 is the accepted look.
      c = pow(max(c, vec3(0.0)), vec3(1.0 / max(uGamma, 0.1)));
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      vec3 split = mix(vec3(0.970, 0.995, 1.030), vec3(1.020, 1.000, 0.975),
        smoothstep(0.02, 0.60, l));
      c *= mix(vec3(1.0), split, uSplit);
      float d = length((vUv - 0.5) * vec2(1.0, 1.15));
      c *= 1.0 - uVignette * smoothstep(0.34, 0.86, d);
      gl_FragColor = vec4(c, 1.0);
    }
  `,
});
// A composer target is not the default framebuffer, so the renderer's own
// MSAA does not apply. Keep 4x MSAA on the half-float buffer or every
// silhouette in the frame regresses to stair-steps.
// MSAA cost is samples x pixels. At DPR 2 the 4x target is 3200x1800x4 = 23M
// samples and the frame turns GPU-bound (~24 ms); 2x at retina density is the
// same edge quality as 4x at 1x, and keeps the retinas at 60 fps.
const gradeTarget = new THREE.WebGLRenderTarget(innerWidth, innerHeight,
  { type: THREE.HalfFloatType, samples: PIXEL_RATIO > 1.15 ? 2 : 4 });
const composer = new EffectComposer(renderer, gradeTarget);
composer.setSize(innerWidth, innerHeight);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(gradePass);
composer.addPass(new OutputPass());
// Pass 130: colour separation after the tone map. A channel multiply before
// ACES compresses to a few levels (pass 129); this pass runs on display values,
// so cool shadows and warm light can actually separate. Shipped at 1.8; 0 is inert.
// Display-space finish: split-tone, a warm halation around highlights (film
// bleed, not a bloom pass), and optional grain. Halation samples the framed
// image on a golden-angle ring, so it needs no extra target and no second
// scene render; the loop is skipped entirely when the term is 0.
const lookPass = new ShaderPass({
  uniforms: {
    tDiffuse: { value: null }, uLookSplit: { value: LOOK.post.split },
    uContrast: { value: LOOK.post.contrast }, uSat: { value: LOOK.post.sat },
    uClarity: { value: LOOK.post.clarity },
    uGrain: { value: LOOK.post.grain }, uHalation: { value: LOOK.post.halation },
    uHaloThreshold: { value: LOOK.post.haloThreshold }, uHaloWarm: { value: LOOK.post.haloWarm },
    uHaloRadius: { value: LOOK.post.haloRadius }, uRes: { value: new THREE.Vector2(1, 1) },
    uSeed: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uLookSplit, uContrast, uSat, uClarity, uGrain, uHalation, uHaloThreshold, uHaloWarm, uHaloRadius, uSeed;
    uniform vec2 uRes;
    varying vec2 vUv;

    float hash(vec2 p) {
      p = fract(p * vec2(443.897, 441.423));
      p += dot(p, p + 19.19);
      return fract(p.x * p.y);
    }

    void main() {
      vec2 uv = vUv;
      vec3 c = texture2D(tDiffuse, uv).rgb;
      // Clarity: a 1-device-pixel unsharp mask. The painterly materials are
      // soft by design, so this restores edge definition on the membrane,
      // scales, foam and cloud lobes without moving composition. 0 is inert.
      if (uClarity != 0.0) {
        vec2 px = 1.0 / uRes;
        vec3 blur = texture2D(tDiffuse, uv + vec2(px.x, 0.0)).rgb
                  + texture2D(tDiffuse, uv + vec2(-px.x, 0.0)).rgb
                  + texture2D(tDiffuse, uv + vec2(0.0, px.y)).rgb
                  + texture2D(tDiffuse, uv + vec2(0.0, -px.y)).rgb;
        c += (c - blur * 0.25) * uClarity;
      }
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      vec3 split = mix(vec3(0.90, 0.97, 1.10), vec3(1.08, 1.00, 0.94),
        smoothstep(0.06, 0.86, l));
      c *= mix(vec3(1.0), split, uLookSplit);

      // Power curve in display space (the wok table's lookPower): it keeps
      // white at white and moves the mid-tones, where an S-curve on this pale
      // frame dies in the shoulder. 0 is inert.
      if (uContrast != 0.0) c = pow(max(c, vec3(0.0)), vec3(1.0 + uContrast));
      if (uSat != 1.0) {
        float sl2 = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(sl2), c, uSat);
      }

      // Halation: only already-bright pixels contribute, and the ring is
      // weighted by their brightness so the glow fades instead of tiling.
      if (uHalation > 0.0) {
        vec3 halo = vec3(0.0);
        float wsum = 0.0;
        for (int i = 0; i < 12; i++) {
          float a = float(i) * 2.39996323;
          float r = mix(0.35, 1.0, fract(float(i) * 0.6180339)) * uHaloRadius;
          vec3 s = texture2D(tDiffuse, uv + vec2(cos(a), sin(a)) * r / uRes).rgb;
          float sl = dot(s, vec3(0.2126, 0.7152, 0.0722));
          float k = smoothstep(uHaloThreshold, uHaloThreshold + 0.35, sl);
          halo += s * k;
          wsum += k;
        }
        halo /= max(wsum, 1.0);
        vec3 tint = mix(vec3(1.0), vec3(1.06, 0.98, 0.90), uHaloWarm);
        c += halo * tint * uHalation;
      }

      if (uGrain > 0.0) c += (hash(gl_FragCoord.xy + uSeed) - 0.5) * uGrain;
      gl_FragColor = vec4(c, 1.0);
    }
  `,
});
composer.addPass(lookPass);
window.__look = lookPass;
// The finish works in device pixels: grain is per physical pixel and the halo
// ring is authored in CSS px, so both follow the drawing buffer and DPR.
const syncLookSize = () => {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  lookPass.uniforms.uRes.value.set(size.x, size.y);
  lookPass.uniforms.uHaloRadius.value = LOOK.post.haloRadius * renderer.getPixelRatio();
  gradePass.uniforms.uRes.value.set(size.x, size.y);
  gradePass.uniforms.uGlowRadius.value = LOOK.glow.radius * renderer.getPixelRatio();
};
syncLookSize();
// One place to change the finish from the console during a pass, in the same
// spirit as ?fx=: the ladder runs on one compiled program, no reload.
window.__lookSet = (over = {}) => {
  const u = lookPass.uniforms;
  const map = { lookSplit: u.uLookSplit, contrast: u.uContrast, sat: u.uSat, clarity: u.uClarity, grain: u.uGrain, halation: u.uHalation,
    haloThreshold: u.uHaloThreshold, haloWarm: u.uHaloWarm, haloRadius: u.uHaloRadius };
  for (const [k, v] of Object.entries(over)) {
    if (Number.isFinite(+v) && map[k]) map[k].value = +v;
    if (Number.isFinite(+v) && gradePass.uniforms['u' + k[0].toUpperCase() + k.slice(1)]) {
      gradePass.uniforms['u' + k[0].toUpperCase() + k.slice(1)].value = +v;
    }
  }
  return { look: Object.fromEntries(Object.entries(u).filter(([k]) => k !== 'tDiffuse')
    .map(([k, x]) => [k, x.value?.isVector2 ? x.value.toArray() : x.value])),
    grade: Object.fromEntries(Object.entries(gradePass.uniforms).filter(([k]) => k !== 'tDiffuse')
      .map(([k, x]) => [k, x.value])) };
};

// ---------------------------------------------------------------- lighting
const sun = new THREE.DirectionalLight(new THREE.Color(LOOK.sun.color), LOOK.sun.intensity);
sun.position.copy(SUN_DIR).multiplyScalar(400);
// Ground the hero: one tight cascade that follows the animal, not the origin.
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
// The animal flies ~100 m up; a box centred on it puts the ground nearly
// a full half-width off the light axis. Cover the air column and the floor.
sun.shadow.camera.left = -170;
sun.shadow.camera.right = 170;
sun.shadow.camera.top = 170;
sun.shadow.camera.bottom = -170;
sun.shadow.camera.near = 20;
sun.shadow.camera.far = 900;
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.06;
// Changing the ortho bounds does not rebuild the projection; without this the
// camera stays at three's default ±5 m box and the shadow map draws nothing.
sun.shadow.camera.updateProjectionMatrix();
scene.add(sun);
scene.add(sun.target);

// The sea's green is easy to overdo: at full strength the ground colour paints
// every pale surface (belly, jaw, membrane) a mint that fights the rust hide.
const hemi = new THREE.HemisphereLight(new THREE.Color(LOOK.hemi.sky), new THREE.Color(LOOK.hemi.ground), LOOK.hemi.intensity);
scene.add(hemi);

// a cool bounce from the sea, keeps the belly from going muddy
const bounce = new THREE.DirectionalLight(new THREE.Color(LOOK.bounce.color), LOOK.bounce.intensity);
bounce.position.set(0.2, -1, 0.3).multiplyScalar(300);
scene.add(bounce);

// warm rim from the opposite side so the shadowed flank still glows
const rim = new THREE.DirectionalLight(new THREE.Color(LOOK.rim.color), LOOK.rim.intensity);
rim.position.set(0.9, 0.25, -0.5).multiplyScalar(300);
scene.add(rim);

// ---------------------------------------------------------------- world
const sky = createSky({ sunDir: SUN_DIR });
// Each authored puff draws a second lobe now; keep the billboard budget near
// the pre-lobe density instead of doubling the cloud cover along with it.
const cloudCount = QUALITY === 'low' ? 42 : 60;
const clouds = createCloudLayer({ count: cloudCount, sunDir: SUN_DIR, seed: 12 });
const ocean = createOcean({ sunDir: SUN_DIR, segments: QUALITY === 'low' ? 300 : 460 });
ocean.setCloudShadows(clouds.shadows);
const map = createMap({ quality: QUALITY });
const marks = createLandmarks({ heightAt: map.heightAt, quality: QUALITY });
const rocks = createRocks({ seed: 4, avoid: (x, z) => map.heightAt(x, z) > 0 });
const surf = createSurf({ rocks: rocks.mesh });
scene.add(sky.mesh, sky.mist, clouds.mesh, ocean.mesh, rocks.mesh, surf.mesh, map.group, marks.group);
// Terrain and vegetation ground each other; the sea stays unshadowed.
map.group.traverse(o => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = true; } });
// Keep the forest colour and silhouette, but drop its shadow casters. At the
// shipped cameras the canopy hides most of its own floor shadow: same-frame
// A/Bs of the understorey/tufts and the two canopy layers moved 389 and 1,569
// px >24 in 1.44M, while those casters cost ~5.5 ms of shadow-pass time at
// retina density. Terrain, rocks, landmarks and the dragon still cast.
const shadowlessLayers = new Set(['forest', 'broadleaf', 'understorey', 'meadow-tufts']);
map.group.traverse(o => {
  if (o.isMesh && (shadowlessLayers.has(o.name) || o.name.endsWith('-chunk')
    || o.name.endsWith('-chunk-far')))
    o.castShadow = false;
});
// the solid world the height field does not know: landmark batches and rock
// spires. Foliage (trees), surf, ocean, clouds, eggs and beams stay passable.
const collision = createCollision({ sources: [marks.group, rocks.mesh], terrain: map.terrain });

// ---------------------------------------------------------------- camera rig
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true;
orbit.dampingFactor = 0.06;
orbit.minDistance = 6;
orbit.maxDistance = 400;
orbit.enabled = false;

const Y_AXIS = new THREE.Vector3(0, 1, 0);
const subjectCamera = params.get('subjectCamera') === 'posed' ? createSubjectCamera({
  camera, sources: [map.group, marks.group, rocks.mesh],
}) : null;
if (subjectCamera) addEventListener('pagehide', () => subjectCamera.dispose(), { once: true });
const camRig = {
  mode: params.get('cam') ?? 'cinematic',
  pos: new THREE.Vector3(0, 26, -44),
  look: new THREE.Vector3(),
  vel: new THREE.Vector3(),
  lookVel: new THREE.Vector3(),
  focus: null,
  t: 0,
};

// The rig runs once per fixed step and used to allocate
// a couple of dozen vectors, a quaternion and a Box3 per call, plus eight
// corner vectors and up to a hundred temporaries in the framing retreat loop.
// One shared scratch set for the whole rig; nothing is read after the call.
const CAM_Q = new THREE.Quaternion();
const CAM_OFFSET = new THREE.Vector3();
const CAM_DESIRED = new THREE.Vector3();
const CAM_ACC = new THREE.Vector3();
const CAM_AHEAD = new THREE.Vector3();
const CAM_ACC2 = new THREE.Vector3();
const CAM_PREVIOUS = new THREE.Vector3();
const CAM_CENTER = new THREE.Vector3();
const CAM_START = new THREE.Vector3();
const CAM_HORIZONTAL = new THREE.Vector3();
const CAM_TMP = new THREE.Vector3();
const CAM_ELEVATION = new THREE.Vector3();
const CAM_RETREAT = new THREE.Vector3();
const CAM_CORNER = new THREE.Vector3();
const CAM_BOUNDS = new THREE.Box3();
const CAM_CORNERS = Array.from({ length: 8 }, () => new THREE.Vector3());
const CAM_FALLBACK_FOCUS = new THREE.Vector3(0, 30, 0);
const CAM_SHADOW_FOCUS = new THREE.Vector3();
const HEAD_Q = new THREE.Quaternion();
const HEAD_POS = new THREE.Vector3();
const HEAD_FWD = new THREE.Vector3();
const HEAD_RIGHT = new THREE.Vector3();
const HEAD_AIM = new THREE.Vector3();
const HEAD_DESIRED = new THREE.Vector3();
const HEAD_TMP = new THREE.Vector3();

/** put the cinematic rig straight behind the dragon, no spring travel */
function snapCamera() {
  if (!dragon) return;
  subjectCamera?.reset();
  const st = dragon.state, f = dragon.instance?.flight;
  // Travel has already committed the new pose, but `state` can still be the
  // previous display frame for a beat. Snap the lens from the live flight
  // heading/position so a fast arrival cannot put the camera behind the wrong
  // shoulder and hide the landmark.
  const position = f?.position ?? st.position;
  const heading = f?.heading ?? st.heading ?? 0;
  const q = new THREE.Quaternion().setFromAxisAngle(Y_AXIS, heading);
  const back = 9.0 + (f?.speed ?? st.speed ?? 0) * 0.28;
  const framing = import.meta.env.DEV && camRig.framing39;
  camRig.pos.copy(position).add((framing ? new THREE.Vector3(-9, 4.5, -14) :
    new THREE.Vector3(-3.9, 1.7, -back)).applyQuaternion(q));
  camRig.look.copy(position);
  camRig.focus = position.clone();
  camRig.vel.set(0, 0, 0);
  camRig.lookVel.set(0, 0, 0);
  camRig.mode = 'cinematic';
  updateCamera(1 / 60, dragon);
  // updateCamera waits for the first display commit; the boot/travel snap must
  // not leave the lens at the default camera while that copy catches up.
  camera.position.copy(camRig.pos);
  camera.up.set(0, 1, 0);
  camera.lookAt(camRig.look);
}

function updateCamera(dt, dragon) {
  const cam = camRig;
  cam.t += dt;

  if (cam.mode === 'manual') { subjectCamera?.reset(); return; }
  if (dragon && !dragon.instance._displayState) return;

  if (cam.mode === 'head') {
    subjectCamera?.reset();
    // Close-up on the skull while the animal flies. The rig is locked to the
    // head's own transform, so a banking turn swings the camera with it, and
    // sits in the front hemisphere where the neck and wings can't clip it.
    // The cinematic 35-degree lens was too tight here: the near wing filled the
    // edge of the frame and the head read as a crop. A slightly wider lens and
    // a little more stand-off keep the skull large without the wing cutting in.
    camera.fov += (42 - camera.fov) * (1 - Math.exp(-6 * dt));
    camera.updateProjectionMatrix();
    const group = dragon?.group, head = group?.getObjectByName('head');
    if (!head) return;
    orbit.enabled = false;
    group.updateMatrixWorld(true);
    const gq = head.getWorldQuaternion(HEAD_Q);
    const hp = head.getWorldPosition(HEAD_POS);
    const fwd = HEAD_FWD.set(0, 0, 1).applyQuaternion(gq);
    const right = HEAD_RIGHT.set(1, 0, 0).applyQuaternion(gq);
    // aim at the middle of the skull, not the joint, or the neck takes the frame
    const aim = HEAD_AIM.copy(hp).addScaledVector(fwd, 0.45).add(HEAD_TMP.set(0, 0.12, 0));
    const sweep = Math.sin(cam.t * 0.5);
    const desired = HEAD_DESIRED.copy(hp)
      .addScaledVector(fwd, 4.4)
      .addScaledVector(right, sweep * 1.4)
      .add(HEAD_TMP.set(0, 1.2 + Math.cos(cam.t * 0.31) * 0.12, 0));
    // Rigid, not sprung: a close rig that lags a 17 m/s animal by even a
    // tenth of a second ends up behind its own subject. The head is already
    // stabilised by the rig, so following it exactly is smooth enough.
    cam.pos.copy(desired);
    if (cam.look.distanceTo(aim) > 6) cam.look.copy(aim);
    cam.look.lerp(aim, 1 - Math.pow(1e-9, dt));
    camera.position.copy(cam.pos);
    collision.clipCamera(aim, camera.position);
    cam.pos.copy(camera.position);
    camera.up.set(0, 1, 0);
    camera.lookAt(cam.look);
    camera.rotateZ(Math.sin(cam.t * 0.17) * 0.012);
    return;
  }

  if (cam.mode === 'orbit') {
    subjectCamera?.reset();
    orbit.enabled = true;
    if (dragon) orbit.target.lerp(dragon.state.position, 1 - Math.pow(0.02, dt));
    orbit.update();
    collision.clipCamera(orbit.target, camera.position);
    return;
  }
  orbit.enabled = false;

  // cinematic: hang off the dragon's shoulder, let it drift for a filmed feel.
  // The rig follows heading only, never pitch or roll, so the horizon stays put
  // however hard the animal manoeuvres.
  const focus = dragon ? dragon.state.position : CAM_FALLBACK_FOCUS;
  const framing = import.meta.env.DEV && cam.framing39;
  const previous = CAM_PREVIOUS.copy(cam.pos);
  // Spring only the composition, not the animal's world-space travel. Otherwise
  // terrain recovery or touchdown can leave both lens and aim behind the rig.
  if (cam.focus) {
    const travel = CAM_TMP.copy(focus).sub(cam.focus);
    cam.pos.add(travel);
    cam.look.add(travel);
  }
  if (!cam.focus) cam.focus = focus.clone();
  else cam.focus.copy(focus);
  const q = CAM_Q;
  if (dragon) q.setFromAxisAngle(Y_AXIS, dragon.state.heading ?? 0);
  else q.identity();
  const speed = dragon ? dragon.state.speed : 18;
  const fov = framing ? 46 : 35 + THREE.MathUtils.clamp(speed - 16, -3, 8) * 0.25;
  camera.fov += (fov - camera.fov) * (1 - Math.exp(-2.5 * dt));
  camera.updateProjectionMatrix();

  const drift = Math.sin(cam.t * 0.11) * 0.5 + Math.sin(cam.t * 0.043 + 2.0) * 0.5;
  const high = Math.sin(cam.t * 0.077 + 1.1) * 0.5 + 0.5;

  // far enough back that a 13 m wingspan fits the frame — at the old distance
  // a spread wing simply left the picture and read as a ribbon
  const offset = framing ? CAM_OFFSET.set(-9, 4.5, -14) : CAM_OFFSET.set(
    -3.9 + drift * 2.2,
    0.9 + high * 1.3,
    -Math.max(9.0 + speed * 0.28, dragon?.state.landing ? 21 : 0)
  );
  offset.applyQuaternion(q);
  const desired = CAM_DESIRED.copy(focus).add(offset);

  // critically damped spring so the camera never snaps
  const k = 3.4, damp = 2 * Math.sqrt(k);
  const acc = CAM_ACC.copy(desired).sub(cam.pos).multiplyScalar(k).addScaledVector(cam.vel, -damp);
  cam.vel.addScaledVector(acc, dt);
  cam.pos.addScaledVector(cam.vel, dt);
  const camFloor = Math.max(6, map.heightAt(cam.pos.x, cam.pos.z) + 3.2);
  if (cam.pos.y < camFloor) { cam.pos.y = camFloor; cam.vel.y = Math.max(0, cam.vel.y); }

  const pitchBias = Math.min(0, (dragon?.state.pitch ?? 0) + 0.18) * 2.2;
  const ahead = CAM_AHEAD.copy(focus).add(CAM_TMP.set(
    (dragon?.state.roll ?? 0) * 1.4, 1.6 + pitchBias, 2.4).applyQuaternion(q));
  const acc2 = CAM_ACC2.copy(ahead).sub(cam.look).multiplyScalar(9).addScaledVector(cam.lookVel, -6);
  cam.lookVel.addScaledVector(acc2, dt);
  cam.look.addScaledVector(cam.lookVel, dt);
  // The current posed meshes, not the root or a nominal wingspan, own framing.
  // Display commit already measured exactly this world box for the pose it put
  // on screen, so read that instead of walking every posed vertex again; before
  // the first commit, or for a hierarchy it cannot certify, measure directly.
  const bounds = !dragon ? null
    : (dragonDisplay?.posedBounds() ?? CAM_BOUNDS.setFromObject(dragon.group, true));
  const center = bounds ? bounds.getCenter(CAM_CENTER) : focus;
  if (framing) {
    // Keep the animal off the travel corridor without a time-varying orbit.
    const composition = CAM_TMP.copy(center).add(CAM_OFFSET.set(1.5, 0, 2.5).applyQuaternion(q));
    cam.look.sub(composition).clampLength(0, 0.45).add(composition);
  } else cam.look.sub(center).clampLength(0, 0.45).add(center);

  camera.position.copy(cam.pos);
  // a roar rattles the rig
  const sh = actions?.state.shake ?? 0;
  if (sh > 0.001) {
    camera.position.x += (Math.sin(cam.t * 71.3) + Math.sin(cam.t * 43.1)) * 0.26 * sh;
    camera.position.y += Math.sin(cam.t * 57.7) * 0.2 * sh;
    camera.position.z += Math.cos(cam.t * 63.9) * 0.24 * sh;
  }
  camera.up.set(0, 1, 0);
  collision.clipCamera(focus, camera.position);
  cam.pos.copy(camera.position);
  camera.lookAt(cam.look);
  // A whisper of camera roll so banks feel physical. Same sign as the body's
  // own roll about the forward axis (see FlightController._snapshot), so the
  // camera leans with the wing rather than against it.
  const roll = dragon ? -dragon.state.roll * 0.08 : 0;
  camera.rotateZ(roll + Math.sin(cam.t * 0.19) * 0.012);
  if (bounds && !bounds.isEmpty()) {
    if (subjectCamera) subjectCamera.update({ group: dragon.group, bounds, target: cam.look, dt,
      roll: roll + Math.sin(cam.t * .19) * .012 });
    else {
    const corners = CAM_CORNERS;
    let cornerCount = 0;
    for (const x of [bounds.min.x, bounds.max.x])
      for (const y of [bounds.min.y, bounds.max.y])
        for (const z of [bounds.min.z, bounds.max.z]) corners[cornerCount++].set(x, y, z);
    const start = CAM_START.copy(camera.position);
    const horizontal = CAM_HORIZONTAL.copy(start).sub(center); horizontal.y = 0;
    if (horizontal.lengthSq() < 0.001) horizontal.set(0, 0, -1);
    const tanY = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * 0.88;
    const tanX = tanY * camera.aspect;
    // If a hillside clips away the distance needed to frame the animal, raise
    // the viewing direction instead of accepting a lens inside its wings.
    for (const elevation of (framing ? [null] : [null, 0.5, 1, 2, 4, 16])) {
      camera.position.copy(elevation === null ? start :
        CAM_ELEVATION.copy(center).add(horizontal).addScaledVector(Y_AXIS, horizontal.length() * elevation));
      camera.lookAt(cam.look);
      camera.rotateZ(roll + Math.sin(cam.t * 0.19) * 0.012);
      camera.updateMatrixWorld(true);
      let retreat = 0;
      for (const corner of corners) {
        const p = CAM_CORNER.copy(corner).applyMatrix4(camera.matrixWorldInverse);
        retreat = Math.max(retreat, Math.abs(p.x) / tanX + p.z,
          Math.abs(p.y) / tanY + p.z, p.z + camera.near + 0.8);
      }
      camera.position.add(CAM_RETREAT.set(0, 0, retreat).applyQuaternion(camera.quaternion));
      collision.clipCamera(focus, camera.position);
      camera.updateMatrixWorld(true);
      if (corners.every(corner => {
        const p = CAM_CORNER.copy(corner).project(camera);
        return Math.abs(p.x) <= 0.9 && Math.abs(p.y) <= 0.9 && p.z > -1 && p.z < 1;
      })) break;
    }
    if (framing) {
      // Rendered banners/rails can occlude a lens even when they are not
      // registered as body solids. Keep the same side of those surfaces too.
      const architecture = map.group.getObjectByName('courtyard35-sponza');
      const clipSightline = origin => {
        const delta = camera.position.clone().sub(origin), distance = delta.length();
        if (!architecture || distance < 0.001) return;
        const hit = new THREE.Raycaster(origin, delta.normalize(), 0.001, distance + 0.8)
          .intersectObject(architecture, true)[0];
        if (hit) camera.position.copy(origin).addScaledVector(delta, Math.max(0, hit.distance - 0.8));
      };
      clipSightline(focus);
      // A clear subject ray is not a clear path between consecutive lenses.
      // Constrain that path too; never jump over a wall to satisfy framing.
      collision.clipCamera(previous, camera.position);
      clipSightline(previous);
      const lensTravel = previous.distanceTo(camera.position);
      if (lensTravel > 60 * dt)
        camera.position.lerpVectors(previous, camera.position, 60 * dt / lensTravel);
      camera.lookAt(cam.look);
      camera.rotateZ(roll + Math.sin(cam.t * 0.19) * 0.012);
    }
    }
    cam.pos.copy(camera.position);
  }
}

// ---------------------------------------------------------------- simulation
let simTime = 0;
const FIXED = 1 / 60;
// Four steps covers 66.7 ms. The live loop clamps a frame to 50 ms, so it needs
// at most three; the fourth remains headroom for direct probes. Excess time is
// dropped instead of being carried into the next frame, so it cannot compound.
const MAX_STEPS = 4;
let acc = 0;
let dragon = null;
let dragonDisplay = null;
let actions = null;
let hud = null;
let eggs = null;

let input = null;
let tour = null;
let dragonAssetTrial = null;
const audio = createAudio({ button: document.getElementById('audio-state') });

function step(dt) {
  const probe = import.meta.env.DEV ? window.__stepStages : null;
  const t0 = probe ? performance.now() : 0;
  simTime += dt;
  input?.update(dt);
  // The tour writes flight intent for this frame, or hands the keyboard layer
  // back mid-step if the player has taken over.
  tour?.update(dt);
  const t1 = probe ? performance.now() : 0;
  ocean.update(dt, camera);
  clouds.update(dt);
  surf.update(dt);
  map.update(dt, camera);
  marks.update(dt);
  const t2 = probe ? performance.now() : 0;
  let displayStart = 0, postStart = 0;
  if (dragon) {
    // Keep the shadow frustum on the animal, not on the world origin. Bias the
    // focus downward so the ground under the wings is inside the box; moving
    // light and target together preserves the sun angle.
    const shadowFocus = CAM_SHADOW_FOCUS.copy(dragon.state.position).addScaledVector(Y_AXIS, -40);
    sun.target.position.copy(shadowFocus);
    sun.position.copy(shadowFocus).addScaledVector(SUN_DIR, 400);
    sun.target.updateMatrixWorld();
    displayStart = probe ? performance.now() : 0;
    const displayed = dragonDisplay.step(dt);
    if (probe) probe.display += performance.now() - displayStart;
    if (displayed) actions?.update(dt, simTime);
    postStart = probe ? performance.now() : 0;
    audio.update(dragon.instance.flight, dragon.instance.controls,
      map.heightAt(dragon.state.position.x, dragon.state.position.z));
    eggs?.update(dt);
    hud?.checkDiscovery(dragon.state.position, eggs?.collected ?? 0);
    hud?.update(dt, dragon.state.position, dragon.state.heading);
    if (probe) probe.post += performance.now() - postStart;
  } else {
    hud?.update(dt, null, 0);
  }
  const t5 = probe ? performance.now() : 0;
  updateCamera(dt, dragon);
  if (probe) {
    probe.input += t1 - t0;
    probe.world += t2 - t1;
    probe.other += (displayStart || postStart || t5) - t2;
    probe.camera += performance.now() - t5;
  }
}

function render() {
  dragonAssetTrial?.update(simTime);
  dragon?.updateDetail(camera);
  if (dragon?.instance._displayLocked && !coastShadows?.update(camera)) map.updateShadow?.(dragon);
  sky.update(0, camera);
  renderer.info.reset();
  lookPass.uniforms.uSeed.value = simTime * 24;
  composer.render();
}

let coastShadows = null;
let paused = false;

function advance(realDt) {
  // The atlas is a paused chart: do not accumulate a time debt while it is open
  if (paused || hud?.atlasOpen) return 0;
  // Cap before stepping so time debt beyond the budget cannot survive into the
  // next frame and create a catch-up burst.
  acc = Math.min(acc + realDt, FIXED * MAX_STEPS);
  let n = 0;
  while (acc >= FIXED && n < MAX_STEPS) { step(FIXED); acc -= FIXED; n++; }
  return n;
}

// ---------------------------------------------------------------- loop
// Dev-only `?perf=1`: rolling stage means as DOM text. The on-screen fps
// counter alone cannot say whether a slow frame is simulation, posing,
// certification or drawing, and the smoke-test browser can read text but not
// a console. Production folds the branch away with import.meta.env.DEV.
function createPerfReadout() {
  const el = document.createElement('div');
  el.id = 'perf';
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:6;pointer-events:none;' +
    'user-select:none;padding:7px 10px;border-radius:7px;background:#2e263ad9;color:#fff8ec;' +
    'font:10px/1.55 ui-monospace,Menlo,monospace;white-space:pre;';
  document.body.append(el);
  const STEP = ['input', 'world', 'display', 'post', 'other', 'camera'];
  const DISPLAY = ['begin', 'update', 'flight', 'pose', 'certify', 'terrain', 'clear', 'protect', 'commit'];
  const WINDOW = 30;
  let n = 0, intervalSum = 0, frameSum = 0, stepsSum = 0;
  const stepSum = Object.fromEntries(STEP.map(k => [k, 0]));
  const displaySum = Object.fromEntries(DISPLAY.map(k => [k, 0]));
  const mean = v => (v / n).toFixed(1);
  return {
    sample(intervalMs, frameMs, steps, stepStages, displayStages) {
      intervalSum += intervalMs; frameSum += frameMs; stepsSum += steps;
      for (const k of STEP) stepSum[k] += stepStages?.[k] ?? 0;
      for (const k of DISPLAY) displaySum[k] += displayStages?.[k] ?? 0;
      if (++n < WINDOW) return;
      // One block of means per 30 drawn frames; a rolling average would hide
      // the stall that this readout exists to find.
      el.textContent =
        `${mean(frameSum)} ms cpu · ${Math.round(1000 * n / Math.max(1, intervalSum))} fps · ` +
        `${(stepsSum / n).toFixed(1)} steps\n` +
        `step ${STEP.map(k => `${k} ${mean(stepSum[k])}`).join('  ')}\n` +
        `disp ${DISPLAY.map(k => `${k} ${mean(displaySum[k])}`).join('  ')}`;
      n = intervalSum = frameSum = stepsSum = 0;
      for (const k of STEP) stepSum[k] = 0;
      for (const k of DISPLAY) displaySum[k] = 0;
    },
  };
}
const perfOverlay = import.meta.env.DEV && params.get('perf') === '1' ? createPerfReadout() : null;
let last = performance.now();
let lastDraw = 0;
// Display tick, distinct from drawn frames: on a paced 120 Hz display rAF
// still ticks at 8.3 ms while the loop draws every 16.7.
let lastRaf = 0;
const drawTimes = [];
let fpsT = 0, fpsN = 0;
const fpsEl = document.getElementById('fps');
const modeEl = document.getElementById('mode');
const syncModeLabel = () => {
  if (modeEl) modeEl.textContent = hud?.atlasOpen ? 'atlas' : (tour?.active ? tour.label : camRig.mode);
};

function frame(now) {
  requestAnimationFrame(frame);
  // Ticks per draw nearest 60 Hz, from this display's own tick: 2 on 120 Hz,
  // 4 on 240, 1 on 90. The old fixed 15 ms gate also skipped a 90 Hz display's
  // 11.1 ms tick, pinning it at 45 fps; 144 Hz now lands on 72 rather than 48.
  // A duplicate or stalled tick (0 or >50 ms) falls back to drawing.
  const tick = lastRaf ? now - lastRaf : 0;
  lastRaf = now;
  const pace = paced60 && tick > 0 && tick < 50
    ? Math.max(1, Math.floor((1000 / 60) / tick + 0.05)) : 1;
  if (pace > 1 && now - lastDraw < tick * (pace - 0.5)) return;
  lastDraw = now;
  if (import.meta.env.DEV) {
    drawTimes.push(now);
    if (drawTimes.length > 1024) drawTimes.shift();
  }
  audio.setPaused(paused || !!hud?.atlasOpen);
  // The real interval, before the simulation clamp. A counter fed the clamped
  // dt can never read below 20 fps, which is how a 20 fps plateau looked like
  // a stable number. Only the readout changes; simulation keeps the clamp.
  const interval = now - last;
  last = now;
  const dt = Math.min(0.05, interval / 1000);
  // Dev-only frame probe: enough to tell a simulation stall from a render or
  // upload stall without changing the measured loop. `?perf=1` needs the same
  // stage objects without the console-only frame log.
  const frameLog = import.meta.env.DEV ? window.__frameLog : null;
  const probing = !!(frameLog || perfOverlay);
  if (probing) {
    window.__stepStages = { input: 0, world: 0, display: 0, post: 0, other: 0, camera: 0 };
    window.__displayStages = { begin: 0, update: 0, flight: 0, pose: 0, certify: 0, terrain: 0, clear: 0, protect: 0, commit: 0 };
  }
  const frameStart = probing ? performance.now() : 0;
  const steps = advance(dt);
  const stepEnd = probing ? performance.now() : 0;
  render();
  const frameEnd = probing ? performance.now() : 0;
  if (frameLog) {
    frameLog.push({
      t: Math.round(frameEnd * 10) / 10,
      dt: Math.round(dt * 10000) / 10000,
      step: Math.round((stepEnd - frameStart) * 100) / 100,
      draw: Math.round((frameEnd - stepEnd) * 100) / 100,
      stages: window.__stepStages ? { ...window.__stepStages } : null,
      displayStages: window.__displayStages ? { ...window.__displayStages } : null,
      pos: dragon?.state.position.toArray().map((v) => Math.round(v * 10) / 10) ?? null,
      speed: dragon?.state.speed ?? null,
      index: tour?.state.index ?? null,
      tourActive: !!tour?.active,
      calls: renderer.info.render.calls,
      tris: renderer.info.render.triangles,
      programs: renderer.info.programs?.length ?? 0,
      textures: renderer.info.memory.textures,
      geometries: renderer.info.memory.geometries,
      heap: performance.memory?.usedJSHeapSize ?? null,
    });
    if (frameLog.length > 30000) frameLog.shift();
  }
  perfOverlay?.sample(interval, frameEnd - frameStart, steps,
    window.__stepStages, window.__displayStages);

  fpsT += interval / 1000; fpsN++;
  if (fpsT > 0.5) {
    fpsEl.textContent = `${Math.round(fpsN / fpsT)} fps`;
    syncModeLabel();
    fpsT = 0; fpsN = 0;
  }
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  // A window that grows must not grow the buffer past the budget: maximizing
  // a 1280x720 window to 2560x1440 would otherwise quadruple the fill.
  const next = bufferDpr();
  if (next !== PIXEL_RATIO) {
    PIXEL_RATIO = next;
    renderer.setPixelRatio(next);
    // EffectComposer captures the renderer's ratio once, at construction. Left
    // alone, every post target keeps the old ratio after a resize that changes
    // the capped DPR, so the finish pass and the MSAA buffer sample a buffer
    // that no longer matches the drawing buffer.
    composer.setPixelRatio(next);
  }
  paced60 = innerWidth * innerHeight * PIXEL_RATIO * PIXEL_RATIO > 3_000_000;
  renderer.setSize(innerWidth, innerHeight, false);
  composer.setSize(innerWidth, innerHeight);
  syncLookSize();
});

addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (e.repeat) return;
  if (k === 'm') { hud?.toggleAtlas(); syncModeLabel(); return; }
  if (k === 'escape') {
    if (hud?.atlasOpen) hud.setAtlas(false);
    else if (tour?.active) tour.stop('Free flight');
    syncModeLabel();
    return;
  }
  if (hud?.atlasOpen) return;
  if (e.target?.closest?.('input, select, textarea') ||
    ((k === ' ' || k === 'enter') && e.target?.closest?.('button'))) return;
  if (k === 'c') { camRig.mode = camRig.mode === 'cinematic' ? 'orbit' : 'cinematic'; syncModeLabel(); }
  if (k === 'h') { camRig.mode = camRig.mode === 'head' ? 'cinematic' : 'head'; syncModeLabel(); }
  if (k === 't') {
    if (tour?.active) tour.stop('Free flight');
    else if (tour?.start(params.get('slice') === 'coastal' ? 'coastal' : 'landmarks')) { camRig.mode = 'cinematic'; snapCamera(); }
    syncModeLabel();
  }
  if (k === 'v') {
    if (tour?.active && tour.state.coastal) tour.stop('Free flight');
    else {
      if (tour?.active) tour.stop();
      if (tour?.start('coastal')) { camRig.mode = 'cinematic'; snapCamera(); }
    }
    syncModeLabel();
  }
  if (k === 'n' && dragon) dragon.newMood();
  if (k === 'f') actions?.press('fire');
  if (k === 'r') actions?.press('roar');
  if (k === 'e') { tour?.stop(); syncModeLabel(); actions?.press('land'); }
  if (k === 'g') {
    if (!actions?.state.carrying && eggs?.grab(dragon.state.position)) {
      hud?.checkDiscovery(dragon.state.position, eggs.collected);
      hud?.update(1 / 15, dragon.state.position, dragon.state.heading);
    } else actions?.press('grab');
  }
});
addEventListener('keyup', (e) => {
  if (e.key.toLowerCase() === 'f') actions?.release('fire');
});

// ---------------------------------------------------------------- fast travel
// Landmarks and rocks are static, but every spawn attempt and arrival used to
// transform all ~27k of their vertices again. Bucket world-space vertices once,
// then scan only the cells that can intersect the query square. The per-vertex
// exact test keeps the result identical to the full walk, including the edge.
const SOLID_GRID = 16;
let solidVertexGrid = null;

function buildSolidVertexGrid() {
  const vertices = [];
  const cells = new Map();
  const point = new THREE.Vector3();
  const visit = (root) => {
    if (!root?.traverse) return;
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      if (!o.isMesh || !o.geometry?.attributes?.position) return;
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        point.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
        const index = vertices.length / 3;
        vertices.push(point.x, point.y, point.z);
        const key = `${Math.floor(point.x / SOLID_GRID)},${Math.floor(point.z / SOLID_GRID)}`;
        let cell = cells.get(key);
        if (!cell) cells.set(key, cell = []);
        cell.push(index);
      }
    });
  };
  visit(marks?.group);
  visit(rocks?.mesh);
  return { vertices, cells };
}

/** Highest landmark or rock within `radius` of (x,z), not just terrain. */
function solidTopNear(x, z, radius = 40) {
  solidVertexGrid ??= buildSolidVertexGrid();
  const { vertices, cells } = solidVertexGrid;
  let top = -Infinity;
  const x0 = Math.floor((x - radius) / SOLID_GRID);
  const x1 = Math.floor((x + radius) / SOLID_GRID);
  const z0 = Math.floor((z - radius) / SOLID_GRID);
  const z1 = Math.floor((z + radius) / SOLID_GRID);
  for (let gx = x0; gx <= x1; gx++) {
    for (let gz = z0; gz <= z1; gz++) {
      const cell = cells.get(`${gx},${gz}`);
      if (!cell) continue;
      for (const i of cell) {
        const vx = vertices[i * 3], vz = vertices[i * 3 + 2];
        if (Math.abs(vx - x) <= radius && Math.abs(vz - z) <= radius) {
          const vy = vertices[i * 3 + 1];
          if (vy > top) top = vy;
        }
      }
    }
  }
  return Number.isFinite(top) ? top : -Infinity;
}

/** Arrive near a canonical landmark, not on a 150m fly-in. */
function travelTo(place) {
  // `_displayLocked` is the normal steady state after the fixed-layout display
  // copies bootstrap, not a reason to disable travel; the next display step
  // certifies the arrived pose. The old guard made every destination fail once
  // the first frame had committed.
  place = PLACES.find(p => p.id === (typeof place === 'string' ? place : place?.id));
  if (!dragon || !place) return null;
  const f = dragon.instance.flight;
  const heading = Number.isFinite(f.heading) ? f.heading : Math.PI;
  let arrival = null;
  // The glacier citadel owns a 160 m shelf. A centre arrival cleared the
  // tallest spire by 62 m, which left the palace far below and behind the
  // chase lens. Arrive 80 m short on the current heading, facing the palace;
  // the arrival still sits above every solid, but the destination has scale.
  if (place.id === 'glacier') {
    const x = place.x - Math.sin(heading) * 80;
    const z = place.z - Math.cos(heading) * 80;
    const clear = !PLACES.some(p => p !== place &&
      Math.hypot(x - p.x, z - p.z) < p.r + 8);
    if (clear) arrival = { x, z };
  }
  // Delta and Mud Den overlap. Find a nearby point belonging only to the
  // requested footprint, including the first second of neutral flight.
  if (!arrival) for (const radius of [0, 20, 40, 60]) {
    for (let i = 0; i < (radius ? 16 : 1); i++) {
      const angle = i * Math.PI / 8;
      const x = place.x + Math.sin(angle) * radius, z = place.z + Math.cos(angle) * radius;
      let clear = radius < place.r - 10;
      for (let j = 0; j <= 20 && clear; j += 2) {
        const px = x + Math.sin(heading) * j, pz = z + Math.cos(heading) * j;
        clear = !PLACES.some(p => p !== place && Math.hypot(px - p.x, pz - p.z) < p.r + 8);
      }
      if (clear) { arrival = { x, z }; break; }
    }
    if (arrival) break;
  }
  if (!arrival) return null;
  const { x, z } = arrival;
  let high = 2;
  for (let dx = -60; dx <= 60; dx += 5) {
    for (let dz = -60; dz <= 60; dz += 5) high = Math.max(high, map.heightAt(x + dx, z + dz));
  }
  // Clear solids directly under the arrival on every destination. For the
  // glacier, only inspect the touchdown footprint: the old 40 m probe caught
  // the palace crown from the nearby approach and forced the dragon level with
  // the spires, so the chase lens looked straight over the destination.
  const probe = place.id === 'glacier' ? 15 : 40;
  high = Math.max(high, solidTopNear(x, z, probe));
  const glacierTop = place.id === 'glacier' ? solidTopNear(place.x, place.z, 80) : -Infinity;
  // Arrive below the crown but well clear of the mountain ledge. At 80 m short
  // the footprint is already outside the palace, so the old crown+18 floor only
  // put the camera above the iced spires and hid the landmark beneath it.
  const arrivalY = place.id === 'glacier'
    ? Math.max(high + 28, glacierTop - 25)
    : high + 62;
  tour?.stop();
  input?.reset({ holdCourse: true });
  actions?.reset();
  f.arrive(new THREE.Vector3(x, arrivalY, z), heading);
  collision.beginStep(f);
  collision.resolve(f, 0);
  f._snapshot();
  dragon.instance.repose(0);
  collision.lastEnvelope = collision.protectObject(dragon.instance.group, f);
  // The display's cached previous pose belongs to the old side of the world;
  // commit the arrival directly so the render and camera do not stay behind.
  dragonDisplay?.sync();
  actions?.update(0, simTime);
  // Travel may discover the destination, but never grabs an egg. Announce the
  // destination after the discovery check even when it is already known; the
  // old region toast otherwise stayed on screen and labelled the glacier as
  // the place the player just left.
  hud?.checkDiscovery(f.position, eggs?.collected ?? 0);
  hud?.toast(place.name);
  hud?.update(1 / 15, f.position, heading);
  hud?.setAtlas(false);
  acc = 0;
  snapCamera();
  render();
  return dragon.state.position.toArray();
}

// ---------------------------------------------------------------- boot
/**
 * A fresh open-water start each load: a random point on a ring outside the
 * island, facing inward so the coast is always in the opening frame. Reject
 * land, sea stacks and landmarks so neither the animal nor the chase lens
 * starts inside a rock. The old southern point is the fallback.
 */
function spawnPose() {
  for (let attempt = 0; attempt < 24; attempt++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 700 + Math.random() * 140;
    const x = Math.sin(angle) * radius;
    const z = Math.cos(angle) * radius;
    if (map.heightAt(x, z) > 1) continue;
    if (solidTopNear(x, z, 80) > -Infinity) continue;
    return {
      start: new THREE.Vector3(x, 100 + Math.random() * 30, z),
      heading: Math.atan2(-x, -z) + (Math.random() - 0.5) * 0.5,
    };
  }
  return { start: new THREE.Vector3(60, 145, 820), heading: Math.PI };
}

if (params.get('dragon') !== '0') {
  const { createDragon } = await import('./dragon/dragon.js');
  const headParam = params.get('head');
  const headGlb = headParam
    ? (headParam === 'glb' || headParam === '1' || headParam === 'true' ? '/dragon-head.glb' : headParam)
    : null;
  dragon = createDragon({
    scene,
    sunDir: SUN_DIR,
    quality: QUALITY,
    count: QUALITY === 'low' ? 1 : 3,
    ground: map.heightAt,
    collision,
    ...spawnPose(),
    headGlb,
  });
  // Eyes, teeth, tongue and claws still light and self-shadow, but they do not
  // cast into the shared shadow map. On the hero those 31 casters cost 31
  // shadow draws and 16,880 tris; the frame difference is at most 6/255 at
  // head range and 0 px >8. Display clones copy these flags.
  const microShadowless = /eye|pupil|lid|glint|tooth|teeth|claw|nostril|tongue|mouth|commissure/i;
  dragon.group.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = !microShadowless.test(o.name);
    o.receiveShadow = true;
  });
  dragonDisplay = createDragonDisplay({dragon,scene,collision,
    sources:[marks.group,rocks.mesh,map.terrain.userData.solidAssets?.group],terrain:map.terrain});
  eggs = createEggs({ heightAt: map.heightAt });
  scene.add(eggs.group);
  hud = createHud({ map, regions: REGIONS, places: PLACES, eggs, onTravel: travelTo,
    onAtlasOpen: () => { input?.reset(); actions?.release('fire'); } });
  actions = createActions({
    dragon, scene, camera, ground: map.heightAt,
    onToast: (t) => hud.toast(t),
  });

  const pitchKeysEl = document.getElementById('pitch-keys');
  const syncPitchHint = (inv) => {
    if (pitchKeysEl) {
      pitchKeysEl.innerHTML = inv
        ? '<span class="k">W</span> climb <span class="k">S</span> dive'
        : '<span class="k">W</span> dive <span class="k">S</span> climb';
    }
  };
  const initialInvert = params.get('invert') === '1' || params.get('invert') === 'true';
  syncPitchHint(initialInvert);

  input = createInput({
    enabled: () => !hud?.atlasOpen,
    invertPitch: initialInvert,
    onInvert: (inv) => {
      syncPitchHint(inv);
      hud?.toast(inv ? 'Pitch: W climb / S dive' : 'Pitch: W dive / S climb', { immediate: true });
    },
    onBurst: () => dragon?.flapBurst(),
    onMood: () => dragon?.newMood(),
  });
  dragon.instance.flight.input = input.state;
  tour = createTour({
    dragon,
    map,
    places: PLACES,
    playerInput: input.state,
    actions,
    onToast: (t, opts) => hud.toast(t, opts),
  });
  if (headGlb) await dragon.instance.headReady;
}

if (import.meta.env.DEV && params.get('shadows') === 'trial') {
  const { createCoastShadows } = await import('./rendering/coast-shadows.js');
  // The scan loader compacts forest instances once. Partition only after that
  // owner has settled, including its bounded procedural fallback.
  await map.coast?.ready;
  coastShadows = createCoastShadows({ renderer, scene, camera, sun, sunDir: SUN_DIR, map });
  import.meta.hot?.dispose(() => coastShadows.dispose());
}
if (import.meta.env.DEV && params.get('wingAsset') === 'cethiel' && dragon) {
  const { createAuthoredWingTrial } = await import('./assettrial/authoredwing50.js');
  dragonAssetTrial = createAuthoredWingTrial({ scene, dragon: dragon.instance, renderer });
  window.__authoredWing50 = dragonAssetTrial;
  import.meta.hot?.dispose(() => dragonAssetTrial.dispose());
}
else if (import.meta.env.DEV && params.get('dragonAsset') === 'cethiel' && dragon) {
  const { createDragonAssetTrial } = await import('./assettrial/dragon32.js');
  dragonAssetTrial = createDragonAssetTrial({ scene, original: dragon.instance.group, renderer });
  window.__dragonAssetTrial = dragonAssetTrial;
  import.meta.hot?.dispose(() => dragonAssetTrial.dispose());
}
else if (import.meta.env.DEV && dragon &&
    (params.get('dragonAsset') === 'attenuation' || params.get('creatureAsset') === 'mosquito')) {
  const { createSculptureTrial } = await import('./assettrial/dragon33.js');
  dragonAssetTrial = createSculptureTrial({ scene, original: dragon.instance.group, renderer,
    mosquito: params.get('creatureAsset') === 'mosquito' });
  window.__dragonAssetTrial = dragonAssetTrial;
  import.meta.hot?.dispose(() => dragonAssetTrial.dispose());
}
renderer.compile(scene, camera);
step(FIXED);
// the rig springs from wherever it was left; start it already behind the dragon
snapCamera();
if (params.get('slice') === 'coastal') tour?.start('coastal');
syncModeLabel();
render();
document.getElementById('loading')?.classList.add('gone');

// ---------------------------------------------------------------- test hooks
// Production builds exclude scene mutation and benchmark globals. Local tools use Vite dev.
if (import.meta.env.DEV) {
  window.__dragon = dragon;
window.__ready = true;
window.__three = { scene, camera, renderer, dragon, camRig, THREE };
window.__grade = gradePass;
window.__lookCfg = LOOK;
window.__coastShadows = coastShadows;
window.__world = { map, marks, eggs, hud, actions, places: PLACES, regions: REGIONS, ocean, rocks, tour, input, audio, collision };
window.__advanceFrame = dt => { advance(dt); render(); return simTime; };
Object.defineProperty(window, '__audio', {
  get: () => ({ ...audio.status, dispose: () => audio.dispose() }),
});
window.__travel = travelTo;
window.__teleport = (x, y, z, heading) => {
  if (!dragon) return null;
  const f = dragon.instance.flight;
  f.position.set(x, y, z);
  if (heading !== undefined) f.heading = heading;
  f.speed = Math.max(f.speed, 16);
  f.perched = false;
  f.landing = null;
  collision.beginStep(f);
  dragon.update(FIXED);
  collision.lastEnvelope = collision.protectObject(dragon.instance.group, f);
  // A teleport has no continuous sweep. Commit the display at the new pose
  // before the next ordinary step, or the presentation gate will union the
  // old and new mesh bounds and spend a frame certifying the whole world.
  dragonDisplay?.sync();
  actions?.update(FIXED, simTime);
  snapCamera();
  render();
  return dragon.state.position.toArray();
};
window.__action = (name, down = true) => {
  if (!actions) return null;
  if (down) actions.press(name); else actions.release(name);
  return { fired: actions.state.firing, carrying: actions.state.carrying, shake: actions.state.shake };
};
window.__ground = (x, z) => map.heightAt(x, z);
window.__setTime = (t) => {
  const target = Math.max(0, t);
  let guard = 0;
  while (simTime < target && guard < 400000) { step(FIXED); guard++; }
  render();
  return simTime;
};
window.__cam = (pos, look) => {
  paused = true;
  camRig.mode = 'manual';
  if (pos) camera.position.set(pos[0], pos[1], pos[2]);
  if (look) camera.lookAt(look[0], look[1], look[2]);
  render();
};
/** park the camera at a fixed angle relative to the dragon for inspection */
window.__view = (which = 'side', dist = 16, fov, upright = false) => {
  if (dragon && !dragon.instance._displayState) return null;
  const st = dragon ? dragon.state : { position: new THREE.Vector3(), quaternion: new THREE.Quaternion() };
  const offs = {
    side: new THREE.Vector3(dist, dist * 0.16, 0),
    side2: new THREE.Vector3(-dist, dist * 0.16, 0),
    front: new THREE.Vector3(0, dist * 0.18, dist),
    back: new THREE.Vector3(0, dist * 0.18, -dist),
    top: new THREE.Vector3(0.01, dist, 0.01),
    three: new THREE.Vector3(dist * 0.72, dist * 0.42, dist * 0.72),
    threeBack: new THREE.Vector3(-dist * 0.6, dist * 0.35, -dist * 0.75),
    hero: new THREE.Vector3(dist * 0.30, dist * 0.24, -dist * 0.86),
    hero2: new THREE.Vector3(-dist * 0.42, dist * 0.26, -dist * 0.80),
    head: new THREE.Vector3(dist * 0.5, dist * 0.1, dist * 0.85),
    wing: new THREE.Vector3(dist * 0.35, dist * 0.3, -dist * 0.8),
    // the painting's own camera: behind and above the near wing, looking up at
    // the belly and the underside of the throat
    lowBack: new THREE.Vector3(-dist * 0.60, -dist * 0.26, -dist * 0.74),
    low3: new THREE.Vector3(dist * 0.58, -dist * 0.30, dist * 0.70),
    // the painting's own camera: off the dragon's left shoulder, a little
    // below the wing plane, so the body reads broadside and the head comes
    // toward the viewer
    paint: new THREE.Vector3(-dist * 0.66, -dist * 0.14, dist * 0.74),
    // the painting's actual camera: high, behind and off the animal's left
    // shoulder, looking down over the back so both wings read as sheets and the
    // head comes toward the viewer
    ref: new THREE.Vector3(-dist * 0.60, dist * 0.50, -dist * 0.62),
  };
  // 'face' frames the head rather than the chest; 'head-<view>' frames the head
  // from any of the standard angles, in the dragon's own frame
  const headViews = { face: 'front', fhSide: 'side', fhTop: 'top', fh3: 'three' };
  // 'wingTop' / 'wingSide' frame the near wing on its own, so its planform can
  // be inspected without the body filling the shot
  const wingViews = { wingTop: 'top', wingSide: 'side' };
  const frameHead = which === 'face' || which in headViews;
  const frameWing = which in wingViews;
  let focus = st.position;
  let rel = null;
  if (frameHead && dragon) {
    focus = dragon.group.getObjectByName('head').getWorldPosition(new THREE.Vector3());
    rel = headViews[which] ?? 'front';
  } else if (frameWing && dragon) {
    const wing = new THREE.Box3().setFromObject(dragon.group.getObjectByName('membrane0'), true);
    wing.expandByObject(dragon.group.getObjectByName('membraneArm0'), true);
    focus = wing.getCenter(new THREE.Vector3());
    rel = wingViews[which];
  }
  if (frameHead || frameWing) {
    const o2 = (offs[rel] ?? offs.front).clone();
    // the head is small on screen: bias the frame a little ahead of the hinge
    if (frameHead) o2.add(new THREE.Vector3(0, 0, 0.35 * Math.sign(o2.z || 1)));
    o2.applyQuaternion(st.quaternion);
    paused = true;
    camRig.mode = 'manual';
    camera.position.copy(focus).add(o2);
    camera.up.set(0, 1, 0);
    camera.lookAt(focus);
    if (fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    render();
    return { cam: camera.position.toArray(), pos: focus.toArray() };
  }
  // upright: ignore the dragon's bank so a shot compares shapes rather than
  // showing whatever turn the simulation happened to be in
  const o = (offs[which] ?? offs.side).applyQuaternion(upright ? IDENT : st.quaternion);
  paused = true;
  camRig.mode = 'manual';
  camera.position.copy(st.position).add(o);
  camera.up.set(0, 1, 0);
  camera.lookAt(st.position);
  if (fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  render();
  return { cam: camera.position.toArray(), pos: st.position.toArray(), roll: st.roll, pitch: st.pitch };
};
window.__pause = (on = true) => { paused = on; };
window.__resume = () => { paused = false; camRig.mode = 'cinematic'; };
/** force specific pose controls (used to inspect wing shapes across the stroke) */
const IDENT = new THREE.Quaternion();
window.__pose = (over = {}) => {
  if (!dragon) return null;
  paused = true;
  const inst = dragon.instance;
  Object.assign(inst.controls, over);
  // settle the membrane's one-pole lag so the shot shows the real shape
  for (let i = 0; i < 90; i++) inst.repose(1 / 60);
  render();
  return { flapAmp: inst.controls.flapAmp, flapPhase: inst.controls.flapPhase };
};
window.__log = (seconds = 20, step = 0.25) => {
  const out = [];
  const t0 = simTime;
  const n = Math.round(seconds / step);
  for (let i = 0; i < n; i++) {
    window.__setTime(simTime + step);
    const s = dragon?.state;
    const c = dragon?.instance?.controls;
    if (!s || !c) break;
    out.push({
      t: +(simTime - t0).toFixed(2),
      alt: +s.position.y.toFixed(1),
      spd: +s.speed.toFixed(1),
      mode: s.mode,
      roll: +s.roll.toFixed(3),
      pitch: +s.pitch.toFixed(3),
      amp: +c.flapAmp.toFixed(3),
      phase: +c.flapPhase.toFixed(2),
      jaw: +c.jaw.toFixed(2),
      spread: +c.wingSpread.toFixed(2),
      sweep: +c.wingSweep.toFixed(2),
    });
  }
  return out;
};

window.__bench = (frames = 180, sync = false) => {
  const gl = renderer.getContext();
  const t0 = performance.now();
  for (let i = 0; i < frames; i++) {
    step(FIXED); render();
    if (sync) gl.finish();
  }
  const ms = (performance.now() - t0) / frames;
  let msSync = ms;
  if (!sync) {
    const syncFrames = Math.max(12, Math.min(60, frames));
    const ts0 = performance.now();
    for (let i = 0; i < syncFrames; i++) {
      step(FIXED); render();
      gl.finish();
    }
    msSync = (performance.now() - ts0) / syncFrames;
  }
  return {
    msPerFrame: +ms.toFixed(2),
    msPerFrameSync: +msSync.toFixed(2),
    measurement: sync ? 'forced-sync diagnostic' : 'CPU + GL submission',
    frames,
    draws: renderer.info.render.calls,
    tris: renderer.info.render.triangles,
  };
};
window.__benchCpu = (frames = 1200) => {
  const start = performance.now();
  for (let i = 0; i < frames; i++) step(FIXED);
  return { msPerStep: (performance.now() - start) / frames, frames };
};
/** Samples the running frame loop, not a synchronous submission loop. */
/** Rendered frames, not display ticks: after the 60 cap, rAF runs at 120 while
 * the loop deliberately draws every other tick. */
window.__drawRaf = (frames = 180) => new Promise(resolve => {
  drawTimes.length = 0;
  const tick = () => {
    if (drawTimes.length < frames + 1) { requestAnimationFrame(tick); return; }
    const times = drawTimes.slice(0, frames + 1);
    const intervals = times.slice(1).map((t, i) => t - times[i]);
    const sorted = intervals.slice().sort((a, b) => a - b);
    const percentile = p => sorted[Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)];
    resolve({ frames, intervals, meanMs: intervals.reduce((a, b) => a + b, 0) / intervals.length,
      medianMs: percentile(0.5), p95Ms: percentile(0.95), p99Ms: percentile(0.99),
      maxMs: sorted.at(-1), over25Ms: intervals.filter(ms => ms > 25).length });
  };
  tick();
});

window.__benchRaf = (frames = 180) => new Promise(resolve => {
  const intervals = [];
  let prev = null, background = document.hidden;
  const visibility = () => { background ||= document.hidden; };
  document.addEventListener('visibilitychange', visibility);
  function sample(now) {
    if (prev !== null) intervals.push(now - prev);
    prev = now;
    if (intervals.length < frames) { requestAnimationFrame(sample); return; }
    document.removeEventListener('visibilitychange', visibility);
    const sorted = intervals.slice().sort((a, b) => a - b);
    const percentile = p => sorted[Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)];
    resolve({ frames, background, intervals, meanMs: intervals.reduce((a, b) => a + b, 0) / frames,
      medianMs: percentile(0.5), p95Ms: percentile(0.95), p99Ms: percentile(0.99),
      maxMs: sorted.at(-1), over25Ms: intervals.filter(ms => ms > 25).length });
  }
  requestAnimationFrame(sample);
});

window.__key = (key, downState = true) => {
  const ev = new KeyboardEvent(downState ? 'keydown' : 'keyup', { key, bubbles: true });
  window.dispatchEvent(ev);
  return { ...input?.state };
};

window.__paceState = () => ({ paced60, lastDraw, lastRaf,
  drawTimes: drawTimes.slice(-128) });
window.__stats = () => ({
  calls: renderer.info.render.calls,
  tris: renderer.info.render.triangles,
  programs: renderer.info.programs?.length ?? 0,
  gl: renderer.getContext().getParameter(renderer.getContext().VERSION),
  renderer: (() => {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown';
  })(),
});
}

requestAnimationFrame((t) => { last = t; frame(t); });
