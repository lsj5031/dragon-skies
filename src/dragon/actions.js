import * as THREE from 'three';
import { damp, mulberry } from './util.js';

/**
 * Things the dragon can *do*, as opposed to how it flies.
 *
 * Fire is a particle plume plus a hot cone and a point light, anchored to the
 * head joint every frame. Roar is a set of expanding rings and a camera shake.
 * Landing is delegated to the flight model (it owns the physics), and carrying
 * is a mesh attached under the chest.
 */

const FIRE_N = 150;

export function createActions({ dragon, scene, camera, ground, onToast = null }) {
  // `dragon` is the scene wrapper; the rig and flight model live on the instance
  const d = dragon.instance ?? dragon;
  const rng = mulberry(77);
  const group = new THREE.Group();
  group.name = 'dragon-actions';
  scene.add(group);

  const C = (h) => new THREE.Color(h);
  const _v = new THREE.Vector3();
  const _fwd = new THREE.Vector3();
  const _q = new THREE.Quaternion();

  // ---------------------------------------------------------------- mouth
  function mouth(out, forward) {
    d.group.updateMatrixWorld(true);
    d.headGroup.localToWorld(out.set(0, -0.03, 0.94));
    forward.set(0, 0, 1).applyQuaternion(d.headGroup.getWorldQuaternion(_q)).normalize();
    return out;
  }

  // ---------------------------------------------------------------- fire
  const firePos = new Float32Array(FIRE_N * 3);
  const fireVel = new Float32Array(FIRE_N * 3);
  const fireLife = new Float32Array(FIRE_N);
  const fireAge = new Float32Array(FIRE_N);
  const fireGeo = new THREE.BufferGeometry();
  fireGeo.setAttribute('position', new THREE.BufferAttribute(firePos, 3));
  fireGeo.setAttribute('aLife', new THREE.BufferAttribute(fireLife, 1));
  fireGeo.setAttribute('aVelocity', new THREE.BufferAttribute(fireVel, 3));
  const fireMat = new THREE.ShaderMaterial({
    uniforms: { uSize: { value: 0.82 }, uScale: { value: 900 } },
    vertexShader: /* glsl */ `
      attribute float aLife;
      attribute vec3 aVelocity;
      varying float vLife;
      varying vec2 vDirection;
      uniform float uSize;
      uniform float uScale;
      void main() {
        vLife = aLife;
        vec2 direction = (modelViewMatrix * vec4(aVelocity, 0.0)).xy;
        vDirection = length(direction) > 0.001 ? normalize(vec2(direction.x, -direction.y)) : vec2(0.0, 1.0);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = uSize * (0.08 + clamp(aLife / 0.58, 0.0, 1.0)) * uScale / max(1.0, -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying float vLife;
      varying vec2 vDirection;
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        d = vec2(dot(d, vec2(-vDirection.y, vDirection.x)) * 1.7, dot(d, vDirection));
        float r = length(d) + sin(d.x * 31.0 + vLife * 14.0) * sin(d.y * 23.0 - vLife * 9.0) * 0.035;
        if (r > 0.5) discard;
        float a = 1.0 - smoothstep(0.06, 0.5, r);
        float heat = clamp(vLife / 0.58, 0.0, 1.0);
        float core = heat * heat * (1.0 - 0.7 * smoothstep(0.0, 0.4, r));
        vec3 hot = mix(vec3(0.95, 0.12, 0.02), vec3(1.0, 0.80, 0.30), core);
        gl_FragColor = vec4(hot, a * heat * (0.20 + heat * 0.65) * smoothstep(0.0, 0.25, vLife));
      }`,
    transparent: true, blending: THREE.NormalBlending, depthWrite: false,
  });
  const firePoints = new THREE.Points(fireGeo, fireMat);
  firePoints.name = 'fire';
  firePoints.frustumCulled = false;
  group.add(firePoints);

  // the hot core of the jet, so the plume reads as a stream not a shower
  const fireLight = new THREE.PointLight(C('#ff8a3a'), 0, 90, 1.7);
  group.add(fireLight);
  let fireT = 0;
  let firing = false;
  let fireLevel = 0;

  // ---------------------------------------------------------------- roar
  const rings = [];
  const ringGeo = new THREE.RingGeometry(0.945, 1.0, 64, 2);
  const ringColors = [];
  for (let row = 0; row < 3; row++) {
    const color = C(row === 1 ? '#efb967' : '#71452a');
    for (let i = 0; i <= 64; i++) ringColors.push(color.r, color.g, color.b);
  }
  ringGeo.setAttribute('color', new THREE.Float32BufferAttribute(ringColors, 3));
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({
      vertexColors: true, transparent: true, opacity: 0,
      blending: THREE.NormalBlending, depthWrite: false, side: THREE.DoubleSide,
    }));
    m.visible = false;
    m.frustumCulled = false;
    rings.push(m);
    group.add(m);
  }
  let roarT = -1;
  let shake = 0;

  // ---------------------------------------------------------------- carry
  const grabbables = [];
  const rockMat = new THREE.MeshStandardMaterial({
    color: C('#a9a294'), roughness: 0.95, metalness: 0.0, flatShading: true,
  });
  const rockGeo = new THREE.IcosahedronGeometry(1, 0);
  // boulders are things a dragon can plausibly pick up, not house-sized
  const GRAB_SCALE = 0.62;
  const spots = [
    [-300, 200], [-250, 120], [140, 470], [250, 420], [360, 260],
    [470, 120], [560, 40], [-420, -180], [-520, -260], [-60, 120],
    [40, 330], [610, 90],
  ];
  for (const [x, z] of spots) {
    const y = ground(x, z);
    if (y < 1) continue;
    const r = 1.1 + rng() * 1.1;
    const m = new THREE.Mesh(rockGeo, rockMat);
    m.position.set(x, y + r * GRAB_SCALE * 0.55, z);
    m.scale.set(r * GRAB_SCALE, r * GRAB_SCALE * (0.7 + rng() * 0.4), r * GRAB_SCALE * (0.85 + rng() * 0.3));
    m.rotation.set(rng() * 3, rng() * 3, rng() * 3);
    m.name = 'boulder';
    m.userData.grabbable = true;
    m.userData.radius = r * GRAB_SCALE;
    m.frustumCulled = false;
    group.add(m);
    grabbables.push({ mesh: m, held: false, falling: 0, vy: 0 });
  }

  let carried = null;

  function grab() {
    if (carried) {
      // drop: hand it back to the world and let it fall
      scene.attach(carried.mesh);
      carried.vy = -2;
      carried.falling = 1;
      carried.held = false;
      if (onToast) onToast('Dropped the boulder');
      carried = null;
      return;
    }
    let best = null, bestD = 19 * 19;
    for (const g of grabbables) {
      if (g.held || g.falling) continue;
      const dist2 = g.mesh.position.distanceToSquared(d.flight.position);
      if (dist2 < bestD) { best = g; bestD = dist2; }
    }
    if (!best) {
      if (onToast) onToast('No boulder nearby — eggs collect automatically on close flyovers');
      return;
    }
    carried = best;
    best.held = true;
    d.group.attach(best.mesh);
    best.mesh.position.set(0, -1.2, 0.45);
    best.mesh.quaternion.identity();
    if (onToast) onToast('Carrying a boulder — G to drop');
  }

  // ---------------------------------------------------------------- land
  function land() {
    const flight = d.flight;
    if (flight.perched) {
      flight.takeOff();
      if (onToast) onToast('Up!');
      return;
    }
    if (flight.landing) {
      flight.cancelLanding();
      if (onToast) onToast('Landing aborted');
      return;
    }
    const res = flight.requestLand();
    if (res === 'water' && onToast) onToast('No land below — find a shore');
    else if (res === 'landing' && onToast) onToast('Landing…');
  }

  const state = {
    get carrying() { return !!carried; },
    get firing() { return firing; },
    get shake() { return shake; },
    grabbables,
    mouth: (out, fwd) => mouth(out, fwd),
  };

  function press(action) {
    if (action === 'fire') firing = true;
    else if (action === 'roar') {
      if (roarT < 0) { roarT = 0; shake = 1; }
    } else if (action === 'land') land();
    else if (action === 'grab') grab();
  }
  function release(action) {
    if (action === 'fire') firing = false;
  }

  function spawnFire(origin, fwd, n) {
    for (let k = 0; k < n; k++) {
      let i = -1;
      for (let j = 0; j < FIRE_N; j++) {
        if (fireLife[j] <= 0) { i = j; break; }
      }
      if (i < 0) return;
      const spread = 0.10;
      firePos[i * 3] = origin.x + (rng() - 0.5) * 0.3;
      firePos[i * 3 + 1] = origin.y + (rng() - 0.5) * 0.3;
      firePos[i * 3 + 2] = origin.z + (rng() - 0.5) * 0.3;
      const sp = 26 + rng() * 14;
      fireVel[i * 3] = (fwd.x + (rng() - 0.5) * spread) * sp;
      fireVel[i * 3 + 1] = (fwd.y + (rng() - 0.4) * spread) * sp + 1.8;
      fireVel[i * 3 + 2] = (fwd.z + (rng() - 0.5) * spread) * sp;
      fireLife[i] = 0.38 + rng() * 0.20;
      fireAge[i] = 0;
    }
  }

  function update(dt, t) {
    const flight = d.flight;
    const origin = mouth(_v, _fwd);
    const fwd = _fwd;
    fireMat.uniforms.uScale.value = innerHeight / (2 * Math.tan((camera.fov * Math.PI) / 360));

    // ---- fire
    fireLevel = damp(fireLevel, firing ? 1 : 0, firing ? 12 : 5, dt);
    if (firing && fireLevel > 0.25) {
      fireT += dt;
      spawnFire(origin, fwd, 3);
      fireLight.position.copy(origin).addScaledVector(fwd, 1.2);
      fireLight.intensity = (12 + Math.sin(t * 37) * 2 + Math.sin(t * 19) * 1.5) * fireLevel;
    } else {
      fireLight.intensity = damp(fireLight.intensity, 0, 14, dt);
    }
    flight.fire = fireLevel;

    for (let i = 0; i < FIRE_N; i++) {
      if (fireLife[i] <= 0) continue;
      fireAge[i] += dt;
      fireLife[i] -= dt * 1.9;
      const k = i * 3;
      fireVel[k + 1] += 5.5 * dt;            // fire rises
      // A jet must outrun its moving emitter. The old per-step 0.94 drag
      // stopped the particles almost at the lips and piled them into a blob.
      const drag = Math.exp(-1.8 * dt);
      fireVel[k] *= drag;
      fireVel[k + 2] *= drag;
      firePos[k] += fireVel[k] * dt;
      firePos[k + 1] += fireVel[k + 1] * dt;
      firePos[k + 2] += fireVel[k + 2] * dt;
    }
    fireGeo.attributes.position.needsUpdate = true;
    fireGeo.attributes.aLife.needsUpdate = true;
    fireGeo.attributes.aVelocity.needsUpdate = true;

    // ---- roar
    if (roarT >= 0) {
      roarT += dt;
      for (let i = 0; i < rings.length; i++) {
        const age = roarT - i * 0.10;
        const r = rings[i];
        if (age < 0 || age > 0.75) { r.visible = false; continue; }
        r.visible = true;
        r.position.copy(origin).addScaledVector(fwd, 0.6 + age * 13);
        r.quaternion.copy(d.headGroup.getWorldQuaternion(_q));
        r.scale.setScalar(1 + age * 9);
        r.material.opacity = 0.55 * Math.pow(1 - age / 0.75, 0.9);
      }
      flight.roaring = true;
      if (roarT > 1.0) { roarT = -1; flight.roaring = false; }
    }
    shake = Math.max(0, shake - dt * 1.6);

    // ---- carried boulder
    if (carried) {
      carried.mesh.position.set(0, -1.22, 0.45);
      carried.mesh.quaternion.copy(d.group.quaternion).invert();
      carried.mesh.rotateY(t * 0.4);
    }
    for (const g of grabbables) {
      if (!g.falling) continue;
      g.vy -= 9.8 * dt * 2;
      g.mesh.position.y += g.vy * dt;
      const gy = ground(g.mesh.position.x, g.mesh.position.z);
      if (g.mesh.position.y <= gy + g.mesh.userData.radius * 0.6) {
        g.mesh.position.y = gy + g.mesh.userData.radius * 0.6;
        g.falling = 0;
        g.vy = 0;
      }
    }
  }

  return {
    group,
    state,
    press,
    release,
    /** Leave transient effects behind when directly travelling, not the rock. */
    reset() {
      firing = false;
      fireLevel = 0;
      fireT = 0;
      fireLife.fill(0);
      fireGeo.attributes.aLife.needsUpdate = true;
      fireLight.intensity = 0;
      roarT = -1;
      shake = 0;
      for (const ring of rings) ring.visible = false;
      d.flight.fire = 0;
      d.flight.roaring = false;
    },
    update,
    get carried() { return carried; },
  };
}
