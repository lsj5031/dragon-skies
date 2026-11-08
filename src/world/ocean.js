import * as THREE from 'three';
import { PAL, toLinearVec3 } from '../palette.js';

/**
 * Stylised ocean.
 *
 * Long swells are displaced in the vertex shader (wavelengths stay well above
 * the mesh cell size, so nothing aliases). All the fine detail — glitter, chop,
 * foam — happens per pixel in the fragment shader, faded out with distance so
 * the far water melts into the sky.
 */
export function createOcean({ size = 5200, segments = 420, sunDir, center = new THREE.Vector3() } = {}) {
  const uniforms = {
    uTime: { value: 0 },
    uDeep: { value: new THREE.Vector3(...toLinearVec3(PAL.ocean.deep)) },
    uMid: { value: new THREE.Vector3(...toLinearVec3(PAL.ocean.mid)) },
    uShallow: { value: new THREE.Vector3(...toLinearVec3(PAL.ocean.shallow)) },
    uFoam: { value: new THREE.Vector3(...toLinearVec3(PAL.ocean.foam)) },
    uGlint: { value: new THREE.Vector3(...toLinearVec3(PAL.ocean.glint)) },
    uHaze: { value: new THREE.Vector3(...toLinearVec3(PAL.sky.horizon)) },
    uSeaHaze: { value: new THREE.Vector3(...toLinearVec3(PAL.sky.sea)) },
    uSunDir: { value: sunDir.clone().normalize() },
    uWaves: { value: 1.0 },
    // 1.0 would leave the isotropic chop: at 700 m the sea then resolves into
    // round soft blobs. 2.0 stretches the field across the wind only, so the
    // surface reads as streaks (3.5 and up read as brushed silk).
    uSeaStretch: { value: 2.0 },
    // Pass 123: live handle on the crest-foam threshold input. Shipped at 2.0
    // because the swell at the look area never reaches the old 2.35 threshold.
    uCrestGain: { value: 2.0 },
    // Pass 125: gate the crest foam on the wave gradient. A crest top is the
    // flat spot where the summed swell slope vanishes, so this keeps foam on
    // individual crest lines instead of every high patch. 0 disables the gate
    // and restores the pass-123 foam exactly.
    uFoamRidge: { value: 0.015 },
    uNearFade: { value: 1.0 },
    uGround: { value: null },
    uCloudShadows: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) },
    uGroundBounds: { value: new THREE.Vector4() },
    uGroundSize: { value: 1 },
    uHasGround: { value: 0 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    fog: false,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uWaves;
      varying vec3 vWorld;
      varying vec3 vNormal;
      varying float vCrest;
      varying float vDist;
      varying vec2 vGrad;

      const int NW = 6;

      float waveSum(vec2 p, float t, float dcam, out vec2 grad) {
        vec2 dirs[NW];
        dirs[0] = normalize(vec2( 0.92,  0.38));
        dirs[1] = normalize(vec2( 0.68, -0.73));
        dirs[2] = normalize(vec2( 0.10,  1.00));
        dirs[3] = normalize(vec2(-0.66,  0.75));
        dirs[4] = normalize(vec2( 0.42,  0.90));
        dirs[5] = normalize(vec2( 0.99, -0.12));
        float lens[NW]; lens[0]=610.0; lens[1]=370.0; lens[2]=228.0; lens[3]=146.0; lens[4]=92.0; lens[5]=58.0;
        float amps[NW]; amps[0]=1.75;  amps[1]=1.25;  amps[2]=0.90;  amps[3]=0.60;  amps[4]=0.38;  amps[5]=0.22;
        float spds[NW]; spds[0]=0.62;  spds[1]=0.70;  spds[2]=0.78;  spds[3]=0.88;  spds[4]=1.00;  spds[5]=1.15;

        float h = 0.0;
        grad = vec2(0.0);
        for (int i = 0; i < NW; i++) {
          // short swells fade away with distance: keeps the horizon clean
          float fade = 1.0 - smoothstep(lens[i] * 2.0, lens[i] * 9.0, dcam);
          float k = 6.2831853 / lens[i];
          float ph = dot(p, dirs[i]) * k + t * spds[i] * k * 3.0;
          float s = sin(ph);
          float c = cos(ph);
          float sharp = s * (0.88 + 0.12 * s * s);
          float ds = c * (0.88 + 0.36 * s * s);
          float a = amps[i] * fade;
          h += a * sharp;
          grad += dirs[i] * (k * a * ds);
        }
        return h;
      }

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vec2 p = wp.xz;
        float dcam = length((viewMatrix * wp).xyz);
        vec2 grad;
        float h = waveSum(p, uTime, dcam, grad) * uWaves;

        vec3 pos = wp.xyz;
        pos.y += h;

        vWorld = pos;
        vNormal = normalize(vec3(-grad.x, 1.0, -grad.y));
        vCrest = h;
        vDist = dcam;
        vGrad = grad;
        gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec3 vWorld;
      varying vec3 vNormal;
      varying float vCrest;
      varying float vDist;
      varying vec2 vGrad;
      uniform vec3 uDeep, uMid, uShallow, uFoam, uGlint, uHaze, uSeaHaze, uSunDir;
      uniform float uTime;
      uniform float uSeaStretch;
      uniform float uCrestGain;
      uniform float uFoamRidge;
      uniform sampler2D uGround;
      uniform vec4 uCloudShadows[8];
      uniform vec4 uGroundBounds;
      uniform float uGroundSize, uHasGround;

      float hash(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1,0)), f.x),
                   mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
      }
      float fbm(vec2 p) {
        float a = 0.5, s = 0.0;
        for (int i = 0; i < 3; i++) { s += a * noise(p); p *= 2.07; a *= 0.5; }
        return s;
      }

      void main() {
        vec3 toCam = cameraPosition - vWorld;
        float dist = length(toCam);
        vec3 V = normalize(toCam);
        vec3 N = normalize(vNormal);
        float nearFade = 1.0 - smoothstep(300.0, 1500.0, dist);

        // ---- per-pixel chop: two scrolling noise layers tilt the surface
        float chop = 0.0;
        if (nearFade > 0.001) {
          vec2 uv = vWorld.xz;
          float t = uTime;
          // The dominant swell travels along (0.92, 0.38); stretch the chop
          // across that axis (and only across it) so the cells elongate into
          // wind streaks. uSeaStretch 1.0 keeps the old isotropic field.
          vec2 windDir = vec2(0.9245, 0.3818);
          vec2 chopUv = vec2(dot(uv, windDir),
            dot(uv, vec2(-windDir.y, windDir.x)) * uSeaStretch);
          float n1 = noise(chopUv * 0.32 + vec2(t * 0.30, t * 0.18)) - 0.5;
          float n2 = noise(chopUv * 0.11 - vec2(t * 0.16, t * 0.10)) - 0.5;
          // The body colour already has a slow swell; let the surface follow it
          // too, or the near sea reads as one tiled carpet of ripples.
          float s1 = noise(chopUv * 0.017 + vec2(t * 0.05, t * 0.02)) - 0.5;
          float s2 = noise(chopUv * 0.011 - vec2(t * 0.03, t * 0.04)) - 0.5;
          // Meter-scale ripples tilt water, not sub-meter white static.
          vec2 slope = vec2(n1 * 0.32 + s1 * 0.72, n2 * 0.30 + s2 * 0.62) * nearFade;
          N = normalize(N + vec3(slope.x, 0.0, slope.y));
          chop = n1 * 0.5 + n2 * 0.3 + (s1 + s2) * 0.34;
        }

        // ---- body colour: swells offshore; actual heightfield depth at shore
        float swellN = fbm(vWorld.xz * 0.0085 + vec2(uTime * 0.015, -uTime * 0.012));
        vec2 groundUv = (vWorld.xz - uGroundBounds.xy) / max(uGroundBounds.zw, vec2(1.0));
        float inMap = step(0.0, groundUv.x) * step(groundUv.x, 1.0)
          * step(0.0, groundUv.y) * step(groundUv.y, 1.0) * uHasGround;
        vec2 heightRG = texture2D(uGround, (clamp(groundUv, 0.0, 1.0)
          * (uGroundSize - 1.0) + 0.5) / uGroundSize).rg;
        float groundY = dot(heightRG, vec2(65280.0, 255.0)) / 65535.0 * 320.0 - 32.0;
        float depth = max(0.0, vWorld.y - groundY);
        float coast = (1.0 - smoothstep(1.5, 17.0, depth)) * inMap;
        float crestMod = vCrest + (swellN - 0.48) * 1.35 + chop * 0.35;
        vec3 col = mix(uDeep, uMid, smoothstep(-2.10, 0.55, crestMod));
        float shallowMix = smoothstep(0.78, 2.25, crestMod) * 0.26;
        col = mix(col, uShallow, clamp(shallowMix, 0.0, 0.72));
        // Muted green shallows and a dark wet contact, never a white skirt.
        // Modulation stays low contrast; no repeating distance/height bands.
        col = mix(col, uShallow * vec3(0.61, 0.77, 0.73), coast * 0.58);
        // Chop has shaped the highlight only; at this camera angle its slope
        // is shallow, so it needs real amplitude to register in the body colour.
        col *= 1.0 + chop * 0.55;
        // ---- swell form: a crest faces the sky while the trough behind it
        // keeps its own shade, so carry the vertex height into the body colour.
        // This is the one sea signal coherent with the geometry rather than
        // another noise layer, and it survives the palette's narrow tonal band.
        col *= 1.0 + clamp(vCrest, -3.5, 3.5) * 0.26 * nearFade;
        float contact = (1.0 - smoothstep(0.25, 2.4, depth)) * inMap;
        col *= 1.0 - contact * 0.22;
        // Fresnel at this eye height and look-down angle is a few percent, not
        // a third. At 0.34 the near sea read as one flat milk sheet and the
        // swell structure disappeared under a uniform pale veil.
        float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.2);
        col = mix(col, uSeaHaze, fres * 0.12);

        // ---- sun glitter: tight specular, broken up by the chop
        vec3 H = normalize(normalize(uSunDir) + V);
        float ndh = max(dot(N, H), 0.0);
        float spec = pow(ndh, 260.0);
        float sparkle = smoothstep(-0.10, 0.30, chop);
        col += uGlint * spec * (0.5 + 2.2 * sparkle) * (1.0 - coast * 0.72);
        col += uGlint * pow(ndh, 22.0) * 0.05;

        // ---- foam: only on real crests, thin and streaky
        float fn = fbm(vWorld.xz * 0.16 + vec2(uTime * 0.16, -uTime * 0.11));
        float crest = smoothstep(2.35, 3.6, (vCrest + fn * 1.15 - 0.5) * uCrestGain);
        crest *= smoothstep(0.25, 0.6, fn + 0.2);
        // Pass 125: keep foam only near the flat top of a crest. The summed
        // swell gradient is zero at a peak and grows through the wave face, so
        // length(vGrad) marks the crest line the same way for every swell
        // without introducing another noise field. uFoamRidge 0 is a no-op.
        float flatTop = uFoamRidge > 0.0
          ? 1.0 - smoothstep(0.0, uFoamRidge, length(vGrad))
          : 1.0;
        crest = max(crest * flatTop, 0.0);
        // White belongs to coherent elevated wave crests, not every ripple.
        col = mix(col, uFoam, crest * 0.55 * (1.0 - coast * 0.85));

        // ---- shoreline wash: at a grazing beach angle the depth band is
        // thinner than a pixel, so widen it by the screen-space derivative.
        float washW = clamp(fwidth(depth) * 2.5, 3.0, 22.0);
        // A slower field pushes the foam several metres in and out so the
        // waterline breaks into tongues instead of one clean ribbon.
        float tongue = fbm(vWorld.xz * 0.045 + vec2(2.3, -1.7));
        float reach = (tongue - 0.5) * 10.0;
        float wash = (1.0 - smoothstep(0.0, washW, depth - reach)) * inMap;
        float washBreak = smoothstep(0.18, 0.82,
          fbm(vWorld.xz * 0.55 + vec2(uTime * 0.35, -uTime * 0.22)));
        col = mix(col, uFoam, wash * (0.40 + 0.32 * washBreak)
          * (0.55 + 0.80 * tongue));

        // ---- cloud shadows: soft ellipses under the near bank. Applied
        // before the aerial mix so distance haze softens them for free.
        float shade = 0.0;
        for (int i = 0; i < 8; i++) {
          vec4 cs = uCloudShadows[i];
          if (cs.w <= 0.0) continue;
          float d = distance(vWorld.xz, cs.xy);
          shade += cs.w * (1.0 - smoothstep(cs.z * 0.35, cs.z * 1.45, d));
        }
        shade = clamp(shade, 0.0, 1.0);
        // Hold the blue back so the patch reads as sky-shadowed water rather
        // than a grey hole in the teal.
        col *= vec3(1.0 - 0.34 * shade, 1.0 - 0.27 * shade, 1.0 - 0.18 * shade);

        // ---- aerial perspective into the horizon: the sea loses contrast
        // and takes the sky's colour from mid-distance, not only at the rim.
        col = mix(col, uSeaHaze, smoothstep(450.0, 1900.0, dist) * 0.55);
        col = mix(col, uHaze, smoothstep(850.0, 2600.0, dist) * 0.95);

        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });

  const geo = new THREE.PlaneGeometry(size, size, segments, segments);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.position.copy(center);
  mesh.name = 'ocean';
  // Map and ocean are assembled independently. Bind the scene-owned ground
  // once, on first render, rather than duplicating terrain generation.
  mesh.onBeforeRender = (_renderer, scene) => {
    if (uniforms.uHasGround.value) return;
    const shore = scene.getObjectByName('terrain')?.userData.shore;
    if (!shore) return;
    uniforms.uGround.value = shore.texture;
    uniforms.uGroundBounds.value.copy(shore.bounds);
    uniforms.uGroundSize.value = shore.texture.image.width;
    uniforms.uHasGround.value = 1;
  };

  const cell = size / segments;
  let sx = null, sz = null;

  return {
    mesh,
    uniforms,
    /** keeps the wave field continuous by snapping the plane to its own grid */
    update(dt, camera) {
      uniforms.uTime.value += dt;
      const x = Math.round(camera.position.x / cell) * cell;
      const z = Math.round(camera.position.z / cell) * cell;
      if (sx === null || sx !== x || sz !== z) {
        sx = x; sz = z;
        mesh.position.set(x, 0, z);
      }
    },
    setSunDir(v) {
      uniforms.uSunDir.value.copy(v).normalize();
    },
    /** soft water shadows from the near cloud bank (up to 8 ellipses) */
    setCloudShadows(list = []) {
      for (let i = 0; i < 8; i++) {
        const s = list[i];
        const u = uniforms.uCloudShadows.value[i];
        if (s) u.set(s.x, s.z, s.r, s.strength);
        else u.set(0, 0, 1, 0);
      }
    },
  };
}
